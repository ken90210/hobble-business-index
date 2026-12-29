/* Fill in the sign-up form from a photo of a business card.
   The reading happens on the person's own device. The photo is never uploaded or kept.
   The reader (about 5 MB) is only downloaded when somebody uses it. */
window.HBICard = (function () {
  const HERE = new URL("/assets/vendor/", document.baseURI).href;
  const script = (src, ready) => (ready() ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error("The card reader couldn't load. Check your connection and try again.")); document.head.append(s); }));
  /* Can this device use the faster reader? */
  const FAST = (() => { try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) { return false; } })();

  /* ---- 1. the picture ---- */
  async function open(file) {
    const url = URL.createObjectURL(file);
    try { const i = new Image(); i.src = url; await i.decode(); return i; } catch (e) { throw new Error("We couldn't open that picture. Try taking it again."); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
  /* Grey, evened out so shadows matter less, dark text on light, turned if needed. */
  function sheet(img, turn, size, clean, crop) {
    const k = Math.min(size / Math.max(img.naturalWidth, img.naturalHeight), 3), w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k), side = turn % 180 !== 0;
    const c = document.createElement("canvas"); c.width = side ? h : w; c.height = side ? w : h;
    if (crop) { /* straightened, and only the part with writing on it */
      const z = Math.min(size / Math.max(crop.w, crop.h), 3.2 / k), q = c.getContext("2d", { willReadFrequently: true }); c.width = Math.round(crop.w * z); c.height = Math.round(crop.h * z);
      q.imageSmoothingQuality = "high"; q.translate(c.width / 2, c.height / 2); q.rotate(-crop.a); q.scale(z, z); q.translate(-crop.cx, -crop.cy); const f = side ? [h / 2, w / 2] : [w / 2, h / 2]; q.translate(f[0], f[1]); q.rotate(turn * Math.PI / 180); q.drawImage(img, -w / 2, -h / 2, w, h); q.setTransform(1, 0, 0, 1, 0, 0);
    }
    const x = c.getContext("2d", { willReadFrequently: true }); if (!crop) { x.imageSmoothingQuality = "high"; x.translate(c.width / 2, c.height / 2); x.rotate(turn * Math.PI / 180); x.drawImage(img, -w / 2, -h / 2, w, h); }
    if (!clean) return c;
    const W = c.width, H = c.height, d = x.getImageData(0, 0, W, H), p = d.data, g = new Float32Array(W * H);
    for (let i = 0; i < g.length; i++) g[i] = p[i * 4] * .3 + p[i * 4 + 1] * .59 + p[i * 4 + 2] * .11;
    /* the background is the average of a wide area around each point */
    const S = new Float64Array((W + 1) * (H + 1)); for (let y = 0; y < H; y++) { let r = 0; for (let a = 0; a < W; a++) { r += g[y * W + a]; S[(y + 1) * (W + 1) + a + 1] = S[y * (W + 1) + a + 1] + r; } }
    const R = Math.round(Math.max(W, H) / 14);
    for (let y = 0; y < H; y++) for (let a = 0; a < W; a++) {
      const x0 = Math.max(0, a - R), x1 = Math.min(W, a + R), y0 = Math.max(0, y - R), y1 = Math.min(H, y + R), m = (S[y1 * (W + 1) + x1] - S[y0 * (W + 1) + x1] - S[y1 * (W + 1) + x0] + S[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0)), i = y * W + a;
      const v = m < 105 ? 255 - (g[i] - m) * 1.9 : 235 + (g[i] - m) * 1.9, q = Math.max(0, Math.min(255, v)); p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = q;
    }
    x.putImageData(d, 0, 0); return c;
  }

  /* ---- 2. reading it ---- */
  let worker = null, onStep = () => {};
  async function reader() {
    if (worker) return worker;
    await script(HERE + "ocr/tesseract.min.js", () => !!window.Tesseract);
    return (worker = await window.Tesseract.createWorker("eng", 1, { workerPath: HERE + "ocr/worker.min.js", corePath: HERE + (FAST ? "ocr/tesseract-core-simd-lstm.wasm.js" : "ocr/tesseract-core-lstm.wasm.js"), langPath: HERE + "ocr", workerBlobURL: false, logger: (m) => onStep(m) }));
  }
  const mid = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
  const allWords = (data) => (data.blocks || []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines)).map((l) => l.words.filter((w) => w.confidence > 25 && w.text.trim()));
  function linesOf(data) {
    const out = [];
    for (let ws of allWords(data)) {
      ws = ws.filter((w) => /[\p{L}\p{N}@]/u.test(w.text) || (/^[&|•·+\-–/]$/.test(w.text) && w.confidence > 55)); if (!ws.length) continue;
      const H = mid(ws.map((w) => w.bbox.y1 - w.bbox.y0)); let part = [];
      const flush = () => {
        /* specks and the edge of the card often read as a stray first or last character */
        const stray = (w, near) => w.text.length < 2 && !/^[a&|]$/i.test(w.text) && (w.confidence < 90) && Math.abs(near) > H * .5;
        while (part.length > 1 && stray(part[0], part[1].bbox.x0 - part[0].bbox.x1)) part.shift();
        while (part.length > 1 && stray(part[part.length - 1], part[part.length - 1].bbox.x0 - part[part.length - 2].bbox.x1)) part.pop();
        while (part.length && !/[\p{L}\p{N}@]/u.test(part[0].text)) part.shift(); while (part.length && !/[\p{L}\p{N}@]/u.test(part[part.length - 1].text)) part.pop();
        const t = part.map((w) => w.text).join(" ").trim(); if (t.replace(/[^\p{L}\p{N}]/gu, "").length > 1) out.push({ text: t, conf: part.reduce((a, w) => a + w.confidence, 0) / part.length, h: mid(part.map((w) => w.bbox.y1 - w.bbox.y0)), x: part[0].bbox.x0, x1: part[part.length - 1].bbox.x1, y: Math.min(...part.map((w) => w.bbox.y0)), y1: Math.max(...part.map((w) => w.bbox.y1)) }); part = [];
      };
      /* a wide gap means two columns that happen to line up */
      ws.forEach((w, n) => { if (n && (w.bbox.x0 - ws[n - 1].bbox.x1 > H * 1.9 || /\S@\S+\.\w/.test(ws[n - 1].text))) flush(); part.push(w); }); flush();
    }
    /* a line that was read in two halves goes back together */
    out.sort((a, b) => a.x - b.x);
    for (let i = 0; i < out.length; i++) for (let k = i + 1; k < out.length; k++) { const a = out[i], b = out[k], gap = b.x - a.x1, H = Math.max(a.h, b.h); if (gap < -H || gap > H * .9 || Math.abs(a.y + a.y1 - b.y - b.y1) / 2 > H * .5 || Math.min(a.h, b.h) < H * .5 || /@/.test(a.text)) continue; Object.assign(a, { text: a.text + (gap < H * .12 ? "" : " ") + b.text, conf: (a.conf + b.conf) / 2, h: H, x1: b.x1, y: Math.min(a.y, b.y), y1: Math.max(a.y1, b.y1) }); out.splice(k, 1); k = i; }
    return out.sort((a, b) => a.y - b.y);
  }
  /* How far the writing slopes, and where it is on the picture. */
  function layout(data, c) {
    const good = allWords(data).map((l) => l.filter((w) => w.confidence > 70 && w.text.length > 1)).filter((l) => l.length); if (!good.length) return null;
    const slopes = good.filter((l) => l.length > 1).map((l) => { const a = l[0].bbox, b = l[l.length - 1].bbox; return [Math.atan2((b.y0 + b.y1 - a.y0 - a.y1) / 2, (b.x0 + b.x1 - a.x0 - a.x1) / 2), b.x1 - a.x0]; }).sort((a, b) => a[0] - b[0]);
    let t = 0, a = 0; const total = slopes.reduce((q, z) => q + z[1], 0); for (const z of slopes) { t += z[1]; if (t >= total / 2) { a = z[0]; break; } } if (Math.abs(a) > .35) a = 0;
    const all = good.flat(), cx0 = c.width / 2, cy0 = c.height / 2, co = Math.cos(-a), si = Math.sin(-a), P = all.flatMap(({ bbox: b }) => [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]]).map(([x, y]) => [(x - cx0) * co - (y - cy0) * si, (x - cx0) * si + (y - cy0) * co]);
    const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), padX = Math.max((x1 - x0) * .14, 60), padY = Math.max((y1 - y0) * .3, 70), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    return { a, cx: mx * Math.cos(a) - my * Math.sin(a) + cx0, cy: mx * Math.sin(a) + my * Math.cos(a) + cy0, w: Math.min(x1 - x0 + padX * 2, c.width * 1.1), h: Math.min(y1 - y0 + padY * 2, c.height * 1.1) };
  }
  const worth = (ls) => ls.reduce((a, l) => a + (l.conf > 60 ? l.text.replace(/[^\p{L}\p{N}]/gu, "").length * (l.conf / 100) : 0), 0);

  async function read(file, step = () => {}) {
    step("Opening your photo…"); const img = await open(file);
    let qr = ""; try { await script(HERE + "jsqr.js", () => !!window.jsQR); const c = sheet(img, 0, 1000), d = c.getContext("2d").getImageData(0, 0, c.width, c.height), r = window.jsQR(d.data, d.width, d.height); qr = r ? r.data : ""; } catch (e) { /* a QR code is a bonus */ }
    step("Getting the card reader ready. The first time can take a few seconds…");
    onStep = (m) => { if (m.status === "recognizing text") step(`Reading your card… ${Math.round(m.progress * 100)}%`); };
    let w; try { w = await reader(); } catch (e) { worker = null; throw new Error("The card reader couldn't start on this device. You can still type your details in."); }
    let best = [], top = -1, turned = 0, where = null;
    await w.setParameters({ tessedit_pageseg_mode: "11" }); /* scattered text, any size, which is what a card is */
    const look = async (c) => (await w.recognize(c, {}, { blocks: true })).data;
    /* try it the right way up first, then turned */
    for (const turn of [0, 90, 270, 180]) { const c = sheet(img, turn, 1600, true), data = await look(c), ls = linesOf(data), v = worth(ls); if (v > top) { top = v; best = ls; turned = turn; where = layout(data, c); } if (top > 60) break; }
    /* then again, straightened and closer in */
    if (where) { step("Checking the details…"); onStep = () => {}; const c = sheet(img, turned, 1600, true, where), ls = linesOf(await look(c)); if (worth(ls) >= top * .85) best = ls; }
    return parse(best, qr);
  }

  /* ---- 3. working out what's what ---- */
  const FREE = /^(gmail|googlemail|hotmail|outlook|live|yahoo|ymail|icloud|me|mac|aol|btinternet|sky|talktalk|virginmedia|protonmail|proton|msn|mail)\./i;
  const TLD = "(?:co\\.uk|org\\.uk|me\\.uk|com|net|org|uk|london|shop|store|io|co|biz|info|eu|studio|salon|cafe|restaurant|bar|hair|beauty|fitness|art|gallery|design|world|app|photography|agency|clinic|dental|house|club|online|site|website|tech|music|kitchen|flowers|boutique|services|group|ltd|life|live|me)";
  const ROLE = /\b(director|manager|owner|founder|partner|proprietor|assistant|consultant|stylist|barber|chef|agent|engineer|technician|designer|therapist|trainer|head of|sales|executive|president|ceo|mr|mrs|miss|dr|bsc|ba|ma)\b/i;
  const TRADE = /\b(ltd|limited|llp|plc|& ?sons?|bros|salon|barbers?|hair|beauty|nails?|spa|cafe|café|coffee|restaurant|kitchen|bakery|pizz\w+|grill|bar|pub|hotel|florists?|flowers|books?|boutique|clothing|tailors?|jewell\w+|antiques|gallery|studios?|design|interiors|furniture|gym|fitness|dental|dentists?|clinic|pharmacy|opticians?|vets?|garage|motors|autos?|cars|cycles|cleaners|cleaning|laundry|plumbing|plumbers?|electrical|electricians?|builders?|building|roofing|decorat\w+|carpentry|joinery|landscap\w+|gardens?|locksmiths?|estates?|lettings|properties|accountan\w+|solicitors|law|photography|print\w*|media|events|catering|repairs|services|solutions|group|company|co)\b/i;
  const CATS = [["food", /caf[eé]|coffee|restaurant|kitchen|bakery|pizz|grill|\bpub\b|\bbar\b|catering|takeaway|kebab|deli\b|\bchef\b/i], ["health", /hair|barber|beauty|nails?\b|salon|\bspa\b|massage|\bgym\b|fitness|dental|dentist|clinic|physio|pharmacy|optician|\bvets?\b|yoga|pilates|personal train/i], ["trades", /plumb|electric|build|roof|decorat|carpent|joiner|landscap|garden|locksmith|clean|laundry|handyman|plaster|heating|window|removals|floor/i], ["automotive", /garage|motor|\bcars?\b|\bmot\b|tyres?|mechanic|vehicle|cycles?\b|valet/i], ["artists", /artist|gallery|handmade|photograph|illustrat|ceramic|pottery|\bart\b/i], ["professional", /accountan|solicitor|\blaw\b|consult|estate agent|lettings|propert|architect|insurance|mortgage|recruit|marketing|software|\bIT\b/], ["leisure", /hotel|theatre|cinema|events?\b|venue|tours?\b|\bdj\b/i], ["shops", /florist|flowers|books?\b|boutique|cloth|fashion|jewell|antique|furniture|gifts?\b|toys?\b|shop|store/i]];
  const flat = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/&/g, "and").replace(/\b(ltd|limited|llp|the)\b/g, "").replace(/[^a-z0-9]/g, "");
  const tidy = (s) => String(s).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}.)!&]+$/gu, "").replace(/\s+/g, " ").trim();
  const nice = (s) => (s === s.toUpperCase() && s.length > 4 ? s.toLowerCase().replace(/(^|[\s\-(&/.'’])(\p{L})/gu, (m, a, b) => (/['’]/.test(a) ? m : a + b.toUpperCase())).replace(/\b(Ltd|Llp|Uk|Dj|Mot)\b/g, (m) => (m === "Ltd" ? m : m.toUpperCase())) : s);
  function phone(s) {
    const m = String(s).replace(/(\d)[oO]/g, "$10").replace(/[oO](?=\d)/g, "0").match(/(?:\+\s?44|\b0044|\(?\b0)[\d\s().\-]{8,17}\d/); if (!m) return "";
    let g = m[0].replace(/\(0\)/, "").replace(/\D/g, "").replace(/^0044/, "44"); if (g.startsWith("44")) g = "0" + g.slice(2).replace(/^0/, "");
    if (!/^0[1-9]\d{8,9}$/.test(g)) return "";
    return g.startsWith("02") ? `${g.slice(0, 3)} ${g.slice(3, 7)} ${g.slice(7)}` : g.startsWith("07") ? `${g.slice(0, 5)} ${g.slice(5)}` : /^0([38]|11|1\d1)/.test(g) ? `${g.slice(0, 4)} ${g.slice(4, 7)} ${g.slice(7)}` : `${g.slice(0, 5)} ${g.slice(5)}`;
  }
  /* the last two characters of a postcode are always letters */
  const mend = (t) => t.replace(/\b([A-Z]{1,2}\d[A-Z\d]?)\s?(\d)([A-Z0-9])([A-Z0-9])\b/g, (m, a, b, c, d) => (/\d/.test(c + d) && !/[A-Z]/.test(c + d) ? m : `${a} ${b}${(c + d).replace(/5/g, "S").replace(/8/g, "B").replace(/2/g, "Z").replace(/6/g, "G").replace(/4/g, "A")}`));
  const PC = /\b([A-Z]{1,2}\d[A-Z\d]?)\s?(\d[A-Z]{2})\b/i;

  function parse(lines, qr = "") {
    const out = { name: "", person: "", email: "", phone: "", website: "", area: "", tagline: "", services: [], socials: [], category: "" }, used = new Set(), T = lines.map((l) => mend(l.text));
    T.forEach((t, i) => {
      const e = t.replace(/\s*@\s*/g, "@").replace(/\s*\.\s*(?=(co|com|uk|net|org)\b)/gi, ".").match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/); if (e) { used.add(i); if (!out.email) out.email = e[0].toLowerCase().replace(/^[._-]+/, ""); }
      const fax = /\b(fax|f)\s*[:.]/i.test(t), p = phone(t); if (p) { used.add(i); if (!fax && !out.phone) out.phone = p; }
      const s = t.replace(/[\w.+-]+\s*@\s*[\w-]+(?:\s*\.\s*[\w-]+)+/g, " "), soc = s.match(/\b(instagram|facebook|tiktok|twitter|linkedin|youtube)\.com\/[@\w./-]+/i);
      const on = s.match(/@([\w.]{3,30})\s+(?:on\s+)?(instagram|insta|facebook|tiktok)\b/i);
      if (on) { used.add(i); const k = on[2].toLowerCase()[0]; out.socials.push((k === "i" ? "instagram.com/" : k === "f" ? "facebook.com/" : "tiktok.com/@") + on[1].toLowerCase()); }
      else if (soc) { used.add(i); out.socials.push(soc[0].toLowerCase()); }
      else {
        const h = s.match(/\b(instagram|insta|ig|facebook|fb|tiktok)\b\s*[:\-]?\s*@?([\w.]{3,30})/i) , at = h && !/^com$/i.test(h[2]);
        if (at) { used.add(i); const k = h[1].toLowerCase(); out.socials.push((k[0] === "i" ? "instagram.com/" : k[0] === "f" ? "facebook.com/" : "tiktok.com/@") + h[2].toLowerCase()); }
        const w = s.replace(/\s*\.\s*/g, ".").replace(/\bwww[,\s]+/i, "www.").match(new RegExp(`(?:https?:\\/\\/)?(?:www\\.)?[a-z0-9][a-z0-9-]*(?:\\.[a-z0-9-]+)*\\.${TLD}\\b(?:\\/[\\w./-]*)?`, "i"));
        if (w && !at && /[a-z]{2}/i.test(w[0])) { used.add(i); if (!out.website) out.website = w[0].toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, ""); }
      }
    });
    /* address: the line with the postcode, and the line above if the postcode is on its own */
    T.some((t, i) => {
      const m = t.match(PC); if (!m || (used.has(i) && !/\p{L}{4,}/u.test(t.replace(PC, "")))) return false;
      const pc = `${m[1]} ${m[2]}`.toUpperCase(); let a = tidy(t.slice(0, m.index).replace(/[\w.+-]+@\S+/g, "")); used.add(i);
      const up = (j) => j >= 0 && !used.has(j) && (/\d/.test(T[j]) || /\b(road|street|st|rd|lane|avenue|ave|place|square|terrace|gardens?|way|close|mews|court|house|park|hill|green|row|walk|crescent|london)\b/i.test(T[j]));
      /* the rest of the address is usually just above, in the same column */
      const near = (j) => lines[j].x === undefined || Math.abs(lines[j].x - lines[i].x) < lines[i].h * 4 || Math.abs((lines[j].x + lines[j].x1) - (lines[i].x + lines[i].x1)) < lines[i].h * 6;
      if (a.length < 12 || !/\d/.test(a)) for (let j = i - 1; j >= Math.max(0, i - 3); j--) if (up(j) && near(j)) { a = [tidy(T[j]), a].filter(Boolean).join(", "); used.add(j); if (/\d/.test(T[j])) break; }
      out.area = [a.replace(/^(a|add|address)\s*[:.]\s*/i, ""), pc].filter(Boolean).join(", ").replace(/,\s*,/g, ",").slice(-80).replace(/^[^,]*?(?=\d)/, (x) => (x.length > 25 ? "" : x)); return true;
    });
    /* QR codes are exact, so they win */
    if (/^https?:\/\//i.test(qr)) { if (!out.website) out.website = qr.replace(/^https?:\/\//i, "").replace(/\/$/, ""); }
    else if (/BEGIN:VCARD/i.test(qr)) { const v = (k) => { const m = qr.match(new RegExp(`^${k}[^:\\n]*:(.+)$`, "im")); return m ? m[1].trim().replace(/\\,/g, ",") : ""; }; out.name = v("ORG").replace(/;+/g, " ").trim(); out.email = v("EMAIL").toLowerCase() || out.email; out.phone = phone(v("TEL")) || out.phone; out.website = v("URL").replace(/^https?:\/\//i, "") || out.website; }

    /* the business name: big, and usually echoed in the web or email address */
    const dom = (out.email && !FREE.test(out.email.split("@")[1]) ? out.email.split("@")[1] : out.website || "").replace(/^www\./, "").split(/[./]/)[0].replace(/-/g, ""), rest = lines.map((l, i) => ({ ...l, i, text: tidy(l.text) })).filter((l) => !used.has(l.i) && /\p{L}{2,}/u.test(l.text) && l.conf > 48), H = Math.max(1, ...rest.map((l) => l.h));
    const echo = (t) => { const a = flat(t); if (!dom || a.length < 3) return 0; if (a === dom) return 3; if (dom.includes(a) || a.includes(dom)) return 1 + 1.6 * Math.min(a.length, dom.length) / Math.max(a.length, dom.length); return 0; };
    const cand = [];
    rest.forEach((l, n) => {
      if (l.text.length > 60) return; const words = l.text.split(/\s+/).length;
      const score = (t, h) => 2.2 * h / H + 1.6 * echo(t) + (TRADE.test(t) ? .7 : 0) - (ROLE.test(t) && !echo(t) ? 1.6 : 0) - (/^@|\bon (instagram|facebook|tiktok)/i.test(t) ? 3 : 0) - (words > 6 ? .8 : 0) - (/[,•|·]/.test(t) ? .8 : 0);
      cand.push({ t: l.text, s: score(l.text, l.h), use: [l.i] });
      const m = rest[n + 1]; if (m && Math.abs(m.h - l.h) < .3 * l.h && m.y - l.y1 < l.h * 1.3 && (l.text + m.text).length < 50) { const t = `${l.text} ${m.text}`; if (echo(t) > Math.max(echo(l.text), echo(m.text))) cand.push({ t, s: score(t, l.h) + .2, use: [l.i, m.i] }); }
    });
    cand.sort((a, b) => b.s - a.s);
    if (!out.name && cand.length && cand[0].s > .9 && (flat(cand[0].t).length > 3 || lines.length > 2)) { out.name = nice(cand[0].t).slice(0, 80); cand[0].use.forEach((i) => used.add(i)); }
    /* services and tagline from what's left */
    for (const l of rest) {
      if (used.has(l.i) || ROLE.test(l.text) || l.conf < 62) continue;
      const parts = l.text.split(/\s*[•|·,/]\s*|\s+[-–—*+]\s+/).map(tidy).filter((x) => x.length > 2 && x.length < 40);
      if (parts.length > 2 || (parts.length === 2 && /[•|·]/.test(l.text))) { out.services.push(...parts.map(nice)); used.add(l.i); }
      else if (!out.tagline && !/^\p{Ll}/u.test(l.text) && !/^(unit|flat|floor|first floor|ground floor|\d+[a-z]?[ ,])/i.test(l.text) && l.text.split(/\s+/).length >= 3 && l.text.length > 11 && l.text.length <= 90 && !/\d{3}/.test(l.text)) { out.tagline = l.text; used.add(l.i); }
    }
    out.services = [...new Set(out.services)].slice(0, 12); out.socials = [...new Set(out.socials)];
    const all = `${out.name} ${out.tagline} ${out.services.join(" ")} ${dom}`; const c = CATS.find(([, r]) => r.test(all)) || CATS.find(([, r]) => r.test(T.join(" "))); out.category = c ? c[0] : "";
    return out;
  }

  /* ---- 4. filling in the form. Nothing already typed is changed. ---- */
  const LABEL = { name: "business name", category: "category", area: "location", tagline: "tagline", services: "services", email: "email", phone: "phone", website: "website", socials: "social links" };
  const html = () => `<div class="card-scan"><h2>Got a business card?</h2><p>Take a photo and we'll fill in the form for you.</p>
      <span class="pick"><span class="btn btn-accent">Take a photo of your card</span><input type="file" accept="image/*" data-card-file aria-label="Take or choose a photo of your business card" aria-describedby="card-private"></span>
      <p class="small muted" id="card-private">The photo is read on your device. It isn't uploaded or kept.</p><p class="card-says" data-card-says role="status"></p></div>`;
  function bind(root, f) {
    const file = root.querySelector("[data-card-file]"), says = root.querySelector("[data-card-says]"); if (!file) return; let busy = false;
    file.addEventListener("change", async () => {
      const pic = file.files[0]; file.value = ""; if (!pic || busy) return; busy = true; root.querySelector(".card-scan").classList.add("busy");
      try {
        const d = await read(pic, (t) => { if (says.isConnected) says.textContent = t; }); if (!f.isConnected) return;
        const got = [];
        for (const k of Object.keys(LABEL)) { const v = Array.isArray(d[k]) ? d[k].join(", ") : d[k], el = f.elements[k]; if (!v || !el || el.value.trim()) continue; el.value = el.maxLength > 0 ? v.slice(0, el.maxLength) : v; el.classList.add("from-card"); el.addEventListener("input", () => el.classList.remove("from-card"), { once: true }); got.push(LABEL[k]); }
        f.dispatchEvent(new Event("input"));
        const miss = ["name", "category", "area", "email"].filter((k) => !f.elements[k].value.trim()).map((k) => LABEL[k]);
        says.textContent = got.length ? `Filled in: ${got.join(", ")}. Please check each one, because cards can be misread.${miss.length ? ` Still needed: ${miss.join(", ")}.` : ""}` : "We couldn't read that card. Try again in good light with the card filling the picture, or type your details below.";
      } catch (e) { says.textContent = e.message; }
      busy = false; root.querySelector(".card-scan")?.classList.remove("busy");
    });
  }
  return { html, bind, read, parse };
})();
