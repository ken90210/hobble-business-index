/* Every business gets one shopfront, worked out from its name and type.
   The same shopfront is used on result cards, on its profile and in the 3D street,
   so a business is recognisable wherever it appears. No photos are invented. */
window.HBIFront = (function () {
  const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = (n) => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const initials = (n) => String(n).replace(/[^\p{L}\p{N}\s]/gu, "").split(/\s+/).filter((w) => w && !/^(the|and|of|at)$/i.test(w)).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "H";

  const WALLS = [
    { brick: true, c: "#b48e62" }, { brick: true, c: "#a4523e" }, { brick: true, c: "#8d4a3b" }, { brick: true, c: "#96805f" }, { brick: true, c: "#5b5560" },
    { c: "#e6dac0" }, { c: "#e58ba8" }, { c: "#8fb3c8" }, { c: "#a5c3a6" }, { c: "#e3b574" }
  ];
  const FASCIA = [["#17152f", "#ffd27a"], ["#1d4a38", "#fff3d6"], ["#751f2b", "#ffe2b0"], ["#1b3d61", "#ffffff"], ["#26252b", "#f3c56b"], ["#0d5659", "#fff3d6"], ["#54264c", "#ffdf9e"], ["#b8402a", "#fff6e4"], ["#efe5cd", "#26252b"]];
  const FONTS = ['700 100px "Bricolage Grotesque", sans-serif', '800 100px "Playfair Display", Georgia, serif', '600 100px "Oswald", "Arial Narrow", sans-serif', '700 100px "Josefin Sans", "Century Gothic", sans-serif'];

  const EXACT = { salon: "Hairdresser & Barber|Beauty Salon", boutique: "Clothes Shop|Shoe Shop|Bags & Accessories|Jeweller|Watch Shop|Department Store|Charity Shop|Tailor & Fabrics|Cosmetics & Perfume|Sports & Outdoor Shop",
    clinic: "Dentist|Doctor & Clinic|Pharmacy|Optician|Vet & Pet Care|Hearing & Mobility|Health Shop", home: "Furniture & Interiors|Antiques Shop|Interior Designer", gallery: "Art Gallery|Picture Framer|Photographer & Studio", florist: "Florist", laundry: "Dry Cleaner & Laundry",
    garage: "Garage & Car Repair|Car Showroom|Bike Shop|Petrol Station", store: "Bookshop|Gift Shop|Toy Shop|Stationery & Print|Phones & Electronics|Tobacco & Vapes|Music Shop|Variety Shop|Shop|Market", trade: "Flooring, Paint & DIY|Repairs|Trade & Craft", fitness: "Gym & Fitness|Sports Centre|Dance Studio", pub: "Nightclub",
    office: "Estate Agent|Bank|Money Exchange & Transfer|Accountant|Solicitor|Architect|Travel Agent|Coworking Space|Post Office|Funeral Director|Insurance & Finance|Employment Agency|Office|Driving School|Language & Music School|Nursery & Childcare|Cinema|Theatre|Arts Centre|Betting & Casino|Events Venue" };
  const KIND = {}; for (const k in EXACT) EXACT[k].split("|").forEach((n) => { KIND[n] = k; });
  function kindOf(b) {
    const exact = KIND[b.kind || b.type || b.subcategory]; if (exact) return exact;
    const t = `${b.kind || b.type || b.subcategory || ""} ${b.category || ""} ${(b.tags || []).join(" ")}`.toLowerCase(), n = String(b.name).toLowerCase();
    if (/pub|\bclub/.test(t)) return "pub";
    if (/hotel|b&b/.test(t)) return "hotel";
    if (/takeaway|sandwich/.test(t)) return "takeaway";
    if (/restaurant|caf|food, |food$|\bfood\b.*bar/.test(t) && !/convenience/.test(t)) return /caf|coffee|costa|starbucks|bakery|patiss|tea\b/.test(n) ? "cafe" : "restaurant";
    if (/supermarket/.test(t)) return "market";
    if (/convenience|shop|retail/.test(t)) return "grocer";
    if (/fit|health|beaut|gym/.test(t)) return "fitness";
    if (/trades|plaster|builder/.test(t)) return "trade";
    if (/hand|artist|maker/.test(t)) return "maker";
    if (/road|area|local/.test(t)) return "local";
    return "office";
  }

  /* An owner's own colours replace the ones we'd have picked. Lettering that can't be read is swapped for cream or near-black. */
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const readable = (f, ink) => contrast(f, ink) >= 3 ? ink : contrast(f, "#fff6e0") >= contrast(f, "#1d1a18") ? "#fff6e0" : "#1d1a18";
  const bricky = (h) => { const [r, g, b] = rgb(h), hi = Math.max(r, g, b), lo = Math.min(r, g, b); return hi === r && b === lo && hi - lo > 26 && hi < 205; };
  const photoOf = (b) => (b.id && window.HBIStore ? window.HBIStore.looks(b.id) : { front: "", look: "" });

  function look(b) {
    const L = guessLook(b), own = b.colours || photoOf(b).look; if (!own) return L;
    const [f, w, ink] = own.toLowerCase().split(","); return { ...L, fascia: f, wall: { brick: bricky(w), c: w }, ink: readable(f, ink) };
  }
  function guessLook(b) {
    const h = hash(b.name), r = rng(h), pick = (a) => a[Math.floor(r() * a.length)];
    const wall = WALLS[(h >>> 9) % WALLS.length], f = FASCIA[(h >>> 17) % FASCIA.length], kind = kindOf(b);
    return { h, kind, wall, fascia: f[0], ink: f[1], font: Math.floor(r() * FONTS.length), floors: r() < 0.35 ? 3 : 2, awning: kind === "pub" || kind === "office" ? 0 : Math.floor(r() * 3),
      flip: r() < 0.5, hang: r() < 0.7, chimney: r() < 0.6, lit: Math.floor(r() * 64) | 1, initials: initials(b.name) };
  }

  const cache = {};
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const once = (k, make) => cache[k] || (cache[k] = make());

  /* Greyscale brick, tinted by the wall colour. Covers 2m x 2m. */
  const brick = () => once("brick", () => {
    const c = canvas(512, 512), x = c.getContext("2d"), r = rng(7);
    x.fillStyle = "#b9b4ad"; x.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 24; j++) for (let i = -1; i < 9; i++) {
      const v = 200 + r() * 55 | 0, y = j * 512 / 24, X = i * 64 + (j % 2 ? 32 : 0);
      x.fillStyle = `rgb(${v},${v - 6},${v - 12})`; x.fillRect(X + 1.5, y + 1.5, 61, 18.4);
      x.fillStyle = "rgba(0,0,0,.13)"; x.fillRect(X + 1.5, y + 17, 61, 3);
      if (X < 0 || X + 64 > 512) { x.fillStyle = `rgb(222,216,210)`; x.fillRect((X + 512) % 512 + 1.5, y + 1.5, 61, 18.4); }
    }
    return c;
  });

  /* What you see through the window. */
  function interior(kind) {
    return once("in-" + kind, () => {
      const W = 768, H = 448, c = canvas(W, H), x = c.getContext("2d"), r = rng(hash(kind));
      const wall = { pub: "#5a2f22", restaurant: "#6b3a34", cafe: "#c99a66", takeaway: "#d9b27c", grocer: "#d8c49a", market: "#e9e2cf", hotel: "#8a6a4c", fitness: "#4b5566", trade: "#8b7a63", maker: "#d3b596", local: "#7d8f86", office: "#b5a68f", salon: "#d9b9b0", boutique: "#d8cfc4", clinic: "#cfe0e2", home: "#c9b79c", gallery: "#e9e6e0", florist: "#c7d3b8", laundry: "#c3d3df", garage: "#8b9098", store: "#d9c7a4" }[kind];
      const R = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
      const any = (a) => a[Math.floor(r() * a.length)];
      R(wall, 0, 0, W, H);
      let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(30,14,6,.5)"); g.addColorStop(.35, "rgba(255,214,140,.32)"); g.addColorStop(1, "rgba(50,24,8,.42)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
      R("#5d422c", 0, 392, W, 56); R("rgba(255,220,160,.2)", 0, 392, W, 6);
      const bottles = (X, y, w, s = 1) => { for (let i = X; i < X + w - 8 * s; i += 13 * s) { const h = (24 + r() * 16) * s; x.fillStyle = any(["#35603f", "#7a3b1c", "#c99a3a", "#274b46", "#d8cfb8", "#8b2a2a"]); x.fillRect(i, y - h, 9 * s, h); x.fillRect(i + 3 * s, y - h - 10 * s, 3 * s, 10 * s); x.fillStyle = "rgba(255,255,255,.5)"; x.fillRect(i + 1.5 * s, y - h * .8, 1.5 * s, h * .6); } };
      const packs = (X, y, w, hi = 34) => { for (let i = X; i < X + w - 10;) { const ww = 12 + r() * 20, h = hi * (.6 + r() * .4), col = any(["#c4452f", "#e8b13f", "#3f7a58", "#2e5d87", "#e9e0cc", "#8a3a66", "#d77a35", "#6ea3a8"]); R(col, i, y - h, ww, h); R("rgba(255,255,255,.65)", i + 3, y - h * .7, ww - 6, h * .28); i += ww + 2; } };
      const shelf = (X, y, w, col = "#6d4a2f") => R(col, X, y, w, 8);
      const table = (X) => { R("#efe6d6", X, 330, 120, 10); R("#d9cdb6", X + 6, 340, 108, 22); R("#3a261a", X + 56, 362, 8, 40); [X - 26, X + 122].forEach((q) => { R("#7a3b26", q, 300, 24, 62); R("#3a261a", q + 2, 362, 4, 40); R("#3a261a", q + 18, 362, 4, 40); }); R("#fff6df", X + 48, 312, 6, 18); x.fillStyle = "#fff0b8"; x.beginPath(); x.ellipse(X + 51, 306, 4, 8, 0, 0, 7); x.fill(); };
      const counter = (X, w, col, top = "#e7d6b8") => { R(col, X, 316, w, 90); R(top, X - 6, 304, w + 12, 14); for (let i = X + 14; i < X + w - 10; i += 38) R("rgba(0,0,0,.18)", i, 330, 2, 66); };
      if (kind === "pub") { R("#2e1710", 90, 70, 590, 236); [140, 205, 270].forEach((y) => { shelf(100, y, 570, "#8a5a30"); bottles(112, y, 548, y > 200 ? 1.1 : 1); }); counter(60, 650, "#43210f", "#a36a35"); [240, 300, 360, 420].forEach((q) => { R("#d9b25a", q, 262, 7, 44); R("#1d1a18", q - 3, 246, 13, 26); }); }
      else if (kind === "restaurant") { R("#4d2723", 0, 250, W, 60); shelf(70, 200, 240, "#39201a"); bottles(80, 200, 220); R("#d8a24a", 450, 90, 210, 130); R("#7b2f2a", 460, 100, 190, 110); x.fillStyle = "#e7b867"; x.beginPath(); x.arc(555, 155, 38, 0, 7); x.fill(); [80, 330, 575].forEach(table); }
      else if (kind === "cafe") { R("#2c332f", 60, 60, 220, 140); x.strokeStyle = "rgba(255,255,255,.75)"; x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(82, 85 + i * 19); x.lineTo(150 + r() * 90, 85 + i * 19); x.stroke(); } [130, 200].forEach((y) => { shelf(400, y, 300); for (let i = 412; i < 680; i += 26) { R("#fbf4e4", i, y - 18, 17, 18); } }); counter(60, 400, "#2f5a50"); R("#c9cdd0", 110, 246, 110, 58); R("#54585c", 122, 260, 86, 18); R("rgba(255,255,255,.4)", 260, 262, 180, 42); for (let i = 270; i < 425; i += 27) { x.fillStyle = any(["#c98a45", "#e0aa62", "#7b4224"]); x.beginPath(); x.ellipse(i + 10, 296, 12, 8, 0, 0, 7); x.fill(); } table(570); }
      else if (kind === "takeaway") { for (let i = 0; i < 4; i++) { const X = 60 + i * 165; R("#1f1c1a", X, 60, 154, 104); R("#fff2cf", X + 6, 66, 142, 92); R(any(["#c4452f", "#d98b32", "#3f7a58"]), X + 14, 76, 52, 70); for (let k = 0; k < 5; k++) R("#6b5a45", X + 76, 80 + k * 14, 40 + r() * 24, 5); } counter(50, 668, "#b8402a", "#f3ead6"); R("#c9cdd0", 130, 236, 160, 68); R("#ffcf7a", 142, 250, 136, 34); R("#2b2b2e", 520, 262, 60, 42); }
      else if (kind === "grocer" || kind === "market") { const m = kind === "market"; [110, 180, 250].forEach((y) => { shelf(36, y, W - 72, m ? "#dfe3e4" : "#6d4a2f"); packs(44, y, W - 90, 52); }); for (let i = 0; i < 7; i++) { const X = 40 + i * 100, col = any(["#d23f2f", "#e9a62f", "#5f9a3f", "#e87f2c", "#7d3b6c", "#d9d04a"]); R(m ? "#48603e" : "#7b5433", X, 330, 90, 56); for (let k = 0; k < 13; k++) { x.fillStyle = col; x.beginPath(); x.arc(X + 10 + (k % 7) * 12, 328 - Math.floor(k / 7) * 9, 8, 0, 7); x.fill(); x.fillStyle = "rgba(255,255,255,.35)"; x.beginPath(); x.arc(X + 8 + (k % 7) * 12, 325 - Math.floor(k / 7) * 9, 2.4, 0, 7); x.fill(); } } }
      else if (kind === "hotel") { R("#3c2a1e", 250, 80, 270, 150); for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { R("#6b4c33", 262 + i * 28, 92 + j * 33, 22, 26); R("#e3b75c", 271 + i * 28, 98 + j * 33, 4, 14); } counter(210, 350, "#54321f", "#e9e2d6"); R("#2f5a50", 610, 300, 130, 70); R("#2f5a50", 610, 262, 130, 44); R("#d9b25a", 90, 236, 6, 160); x.fillStyle = "#ffe7ae"; x.beginPath(); x.moveTo(60, 240); x.lineTo(126, 240); x.lineTo(110, 190); x.lineTo(76, 190); x.fill(); }
      else if (kind === "fitness") { R("#8ea4b8", 40, 60, 300, 230); R("rgba(255,255,255,.25)", 60, 60, 60, 230); R("#23262c", 400, 180, 320, 10); R("#23262c", 400, 270, 320, 10); [180, 270].forEach((y) => { for (let i = 412; i < 700; i += 58) { R("#15171b", i, y - 30, 12, 30); R("#15171b", i + 32, y - 30, 12, 30); R("#aeb4ba", i + 12, y - 19, 20, 7); } }); [90, 170, 250].forEach((X, i) => { x.fillStyle = ["#c4452f", "#ffb020", "#2e5d87"][i]; x.beginPath(); x.arc(X, 372, 24, 0, 7); x.fill(); x.lineWidth = 8; x.strokeStyle = "#23262c"; x.beginPath(); x.arc(X, 344, 13, Math.PI, 0); x.stroke(); }); R("#23262c", 470, 340, 200, 16); R("#c9cdd0", 380, 318, 370, 6); }
      else if (kind === "trade") { R("#c9a877", 60, 60, 390, 220); x.fillStyle = "rgba(0,0,0,.2)"; for (let i = 72; i < 445; i += 18) for (let j = 72; j < 275; j += 18) x.fillRect(i, j, 3, 3); x.lineCap = "round"; [[100, "#c4452f"], [165, "#2b2b2e"], [230, "#2e5d87"], [300, "#e8b13f"], [370, "#3f7a58"]].forEach(([X, col], i) => { R("#8f979c", X + 4, 96, 9, 80); R(col, X, 170, 17, 62); if (i % 2) R("#8f979c", X - 14, 88, 46, 18); }); [170, 260].forEach((y) => { shelf(490, y, 230); for (let i = 498; i < 700; i += 44) { R("#d7dadc", i, y - 44, 36, 44); R(any(["#c4452f", "#2e5d87", "#e8b13f", "#efe6d6"]), i, y - 32, 36, 20); } }); R("#9a6d40", 90, 316, 560, 14); R("#6d4a2f", 110, 330, 14, 74); R("#6d4a2f", 616, 330, 14, 74); }
      else if (kind === "maker") { [150, 250].forEach((y) => { shelf(60, y, 380); for (let i = 84; i < 420; i += 52) { x.fillStyle = any(["#e9dcc3", "#a9543a", "#3e6b73", "#e2a24b", "#7d5a6f"]); const h = 34 + r() * 34; x.beginPath(); x.ellipse(i, y - h * .42, 18, h * .42, 0, 0, 7); x.fill(); x.fillRect(i - 7, y - h - 6, 14, 20); } }); ["#c4652f", "#efe6d6", "#2e5d87", "#e8b13f", "#8a3a66", "#efe6d6"].forEach((col, i) => R(col, 500 + i * 34, 76, 34, 190)); counter(80, 420, "#9a6d40"); }
      else if (kind === "salon") { [70, 250, 430].forEach((X) => { R("#8a6a4c", X, 70, 130, 200); R("#dbe6ea", X + 9, 79, 112, 182); R("rgba(255,255,255,.5)", X + 18, 79, 24, 182); R("#efe6d6", X - 6, 276, 142, 10); R("#26252b", X + 34, 290, 62, 60); R("#26252b", X + 22, 340, 86, 20); R("#8f979c", X + 60, 360, 10, 40); }); [150, 210].forEach((y) => { shelf(600, y, 120, "#efe6d6"); bottles(606, y, 110, .9); }); }
      else if (kind === "boutique") { R("#8f979c", 60, 120, 420, 7); for (let i = 0; i < 17; i++) { const col = any(["#c62828", "#1b3d61", "#efe6d6", "#26252b", "#8a3a66", "#3f7a58", "#d9a24b", "#b9a7c9"]), X = 72 + i * 24; R("#4a4a4f", X + 8, 112, 2, 16); x.fillStyle = col; x.beginPath(); x.moveTo(X, 136); x.lineTo(X + 18, 136); x.lineTo(X + 22, 250 + r() * 50); x.lineTo(X - 4, 250 + r() * 50); x.fill(); } R("#c9a877", 90, 340, 260, 12); [110, 170, 230, 290].forEach((X) => R(any(["#c62828", "#efe6d6", "#1b3d61", "#d9a24b"]), X, 318, 44, 22)); [560, 650].forEach((X, i) => { x.fillStyle = ["#1b3d61", "#c62828"][i]; x.beginPath(); x.moveTo(X, 170); x.lineTo(X + 44, 170); x.lineTo(X + 34, 230); x.lineTo(X + 60, 360); x.lineTo(X - 16, 360); x.lineTo(X + 10, 230); x.fill(); x.fillStyle = "#e6d3bd"; x.beginPath(); x.ellipse(X + 22, 146, 13, 18, 0, 0, 7); x.fill(); R("#8f979c", X + 20, 360, 5, 40); }); }
      else if (kind === "clinic") { R("#ffffff", 60, 80, 300, 180); [130, 190, 250].forEach((y) => { shelf(70, y, 280, "#dfe8ea"); packs(78, y, 262, 38); }); R("#1f7a6d", 460, 100, 110, 110); R("#ffffff", 502, 116, 26, 78); R("#ffffff", 476, 142, 78, 26); counter(400, 300, "#ffffff", "#9fc7c9"); [80, 150, 220].forEach((X) => { R("#2f7f86", X, 330, 52, 34); R("#2f7f86", X, 296, 52, 36); R("#8f979c", X + 4, 364, 4, 36); R("#8f979c", X + 44, 364, 4, 36); }); }
      else if (kind === "home") { R("#7b4a2c", 60, 200, 180, 190); R("#9a6238", 70, 210, 78, 80); R("#9a6238", 152, 210, 78, 80); R("#9a6238", 70, 298, 78, 80); R("#9a6238", 152, 298, 78, 80); R("#b8863a", 300, 70, 150, 130); R("#dbe6ea", 312, 82, 126, 106); R("#2f5a50", 290, 300, 250, 70); R("#2f5a50", 290, 256, 250, 50); R("#3a261a", 300, 370, 8, 28); R("#3a261a", 522, 370, 8, 28); R("#d9b25a", 610, 180, 6, 210); x.fillStyle = "#ffe7ae"; x.beginPath(); x.moveTo(570, 190); x.lineTo(656, 190); x.lineTo(636, 130); x.lineTo(590, 130); x.fill(); }
      else if (kind === "gallery") { [[60, 90, 170, 200], [280, 110, 220, 150], [550, 80, 150, 210]].forEach(([X, y, w, h]) => { R("#26252b", X - 5, y - 5, w + 10, h + 10); R(any(["#efe6d6", "#dfe8ea"]), X, y, w, h); for (let i = 0; i < 5; i++) { x.fillStyle = any(["#c62828", "#1b3d61", "#e8b13f", "#3f7a58", "#d98aa0", "#26252b"]); x.globalAlpha = .85; x.beginPath(); x.ellipse(X + w * (.2 + r() * .6), y + h * (.2 + r() * .6), 12 + r() * w * .18, 12 + r() * h * .18, r() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; }); R("#f7f4ee", 340, 320, 90, 80); R("#b98a55", 300, 312, 170, 12); }
      else if (kind === "florist") { for (let j = 0; j < 3; j++) { shelf(40, 200 + j * 84, 690, "#7a5433"); for (let i = 0; i < 12; i++) { const X = 70 + i * 57, y = 200 + j * 84, col = any(["#e04b6a", "#f4b8c8", "#ffffff", "#ffd257", "#9a5bb0", "#ff8c42"]); R("#8f979c", X - 13, y - 26, 26, 26); for (let k = 0; k < 9; k++) { x.fillStyle = k % 3 ? col : "#4b7440"; x.beginPath(); x.arc(X + (r() - .5) * 40, y - 36 - r() * 28, 7, 0, 7); x.fill(); } } } }
      else if (kind === "laundry") { R("#8f979c", 40, 90, 690, 6); for (let i = 0; i < 26; i++) { const X = 48 + i * 26, col = any(["#ffffff", "#dfe8ea", "#1b3d61", "#26252b", "#efe6d6", "#c9d6e2"]); R(col, X, 104, 20, 120 + r() * 40); R("rgba(255,255,255,.35)", X + 3, 104, 5, 120); } [70, 190, 310].forEach((X) => { R("#f3f5f6", X, 290, 104, 110); x.fillStyle = "#54687a"; x.beginPath(); x.arc(X + 52, 350, 34, 0, 7); x.fill(); x.fillStyle = "#a9c3d6"; x.beginPath(); x.arc(X + 52, 350, 24, 0, 7); x.fill(); }); counter(460, 260, "#2e5d87", "#ffffff"); }
      else if (kind === "garage") { R("#c4452f", 40, 230, 150, 160); for (let i = 0; i < 5; i++) R("#e9e0cc", 52, 246 + i * 28, 126, 4); [240, 300, 360].forEach((X) => { x.strokeStyle = "#1d1a18"; x.lineWidth = 16; x.beginPath(); x.arc(X, 140, 34, 0, 7); x.stroke(); }); R("#2e5d87", 330, 300, 340, 60); x.fillStyle = "#2e5d87"; x.beginPath(); x.moveTo(400, 302); x.lineTo(440, 250); x.lineTo(570, 250); x.lineTo(620, 302); x.fill(); R("#bcd3e2", 448, 260, 54, 38); R("#bcd3e2", 512, 260, 58, 38); [400, 600].forEach((X) => { x.fillStyle = "#1d1a18"; x.beginPath(); x.arc(X, 362, 32, 0, 7); x.fill(); x.fillStyle = "#c9cdd0"; x.beginPath(); x.arc(X, 362, 15, 0, 7); x.fill(); }); }
      else if (kind === "store") { [120, 190, 260].forEach((y) => { shelf(40, y, 690); packs(48, y, 672, 50); }); R("#9a6d40", 120, 330, 300, 12); packs(130, 330, 270, 30); R("#6d4a2f", 140, 342, 12, 60); R("#6d4a2f", 390, 342, 12, 60); counter(500, 200, "#1b3d61"); }
      else if (kind === "local") { R("#f1ead8", 150, 64, 470, 220); x.strokeStyle = "#d7cbb0"; x.lineWidth = 10; [[160, 120, 610, 250], [240, 70, 300, 280], [420, 70, 390, 280], [150, 210, 620, 110]].forEach((l) => { x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(l[2], l[3]); x.stroke(); }); x.fillStyle = "#b8d8a8"; x.fillRect(310, 86, 70, 60); x.fillStyle = "#c8102e"; x.beginPath(); x.arc(440, 160, 13, 0, 7); x.fill(); counter(170, 430, "#1d4a38"); }
      else { [70, 330, 560].forEach((X) => { R("#6d4a2f", X, 318, 170, 10); R("#3a261a", X + 8, 328, 7, 74); R("#3a261a", X + 154, 328, 7, 74); R("#1c2230", X + 50, 250, 76, 52); R("#9cc7e6", X + 55, 255, 66, 42); R("#1c2230", X + 84, 302, 8, 16); }); shelf(90, 170, 260); packs(98, 170, 245, 44); R("#f1ead8", 440, 80, 220, 120); R("#ffb020", 460, 100, 80, 80); R("#17152f", 560, 100, 80, 8); R("#17152f", 560, 120, 60, 8); }
      [140, 384, 628].forEach((X) => { R("#1d1a18", X - 1, 0, 3, 34); x.fillStyle = "#1d1a18"; x.beginPath(); x.moveTo(X - 28, 52); x.lineTo(X + 28, 52); x.lineTo(X + 8, 32); x.lineTo(X - 8, 32); x.fill(); g = x.createRadialGradient(X, 58, 4, X, 80, 190); g.addColorStop(0, "rgba(255,238,180,.95)"); g.addColorStop(.12, "rgba(255,216,130,.45)"); g.addColorStop(1, "rgba(255,200,110,0)"); x.fillStyle = g; x.fillRect(X - 200, 0, 400, H); });
      return c;
    });
  }

  function wrap(x, text, max) {
    const words = text.split(/\s+/); if (words.length < 2) return [text];
    let best = [text], w = Infinity;
    for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(" "), b = words.slice(i).join(" "), m = Math.max(x.measureText(a).width, x.measureText(b).width); if (m < w) { w = m; best = [a, b]; } }
    return best;
  }
  /* Signwriting: one line if it fits well, two if it doesn't. */
  function sign(x, L, name, X, Y, W, H) {
    x.save(); x.fillStyle = L.fascia; x.fillRect(X, Y, W, H);
    const g = x.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, "rgba(255,255,255,.16)"); g.addColorStop(.5, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(0,0,0,.24)"); x.fillStyle = g; x.fillRect(X, Y, W, H);
    x.strokeStyle = L.ink; x.globalAlpha = .55; x.lineWidth = Math.max(1, H * .018); x.strokeRect(X + H * .09, Y + H * .1, W - H * .18, H * .8); x.globalAlpha = 1;
    let t = String(name).trim(); if (t === t.toUpperCase() && t.length > 5 && L.font < 2) t = t.toLowerCase().replace(/(^|[\s\-(&/.])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
    if (L.font > 1) t = t.toUpperCase();
    x.font = FONTS[L.font]; x.textAlign = "center"; x.textBaseline = "alphabetic";
    let lines = [t], max = W - H * .6, k = Math.min(H * .62 / 100, max / x.measureText(t).width);
    if (k * 100 < H * .4) { const two = wrap(x, t, max), k2 = Math.min(H * .39 / 100, max / Math.max(...two.map((l) => x.measureText(l).width))); if (two.length > 1 && k2 > k) { lines = two; k = k2; } }
    const px = k * 100; x.font = FONTS[L.font].replace("100px", px + "px");
    lines.forEach((l, i) => { const y = Y + H / 2 + px * .35 + (i - (lines.length - 1) / 2) * px * .98; x.fillStyle = "rgba(0,0,0,.4)"; x.fillText(l, X + W / 2 + px * .03, y + px * .045); x.fillStyle = L.ink; x.fillText(l, X + W / 2, y); });
    x.restore();
  }
  function monogram(x, L, X, Y, S) {
    x.save(); x.fillStyle = L.fascia; x.fillRect(X, Y, S, S); x.strokeStyle = L.ink; x.lineWidth = S * .035; x.strokeRect(X + S * .08, Y + S * .08, S * .84, S * .84);
    x.fillStyle = L.ink; x.textAlign = "center"; x.textBaseline = "alphabetic"; x.font = FONTS[L.font].replace("100px", S * .42 + "px"); x.fillText(L.initials, X + S / 2, Y + S * .645); x.restore();
  }

  /* A flat drawing of the shopfront. crop: true shows the ground floor only. */
  function draw(c, b, crop) {
    const L = look(b), W = c.width, H = c.height, x = c.getContext("2d"), u = crop ? H / 4.75 : Math.min(H / 7.4, W / 6.6), shopW = crop ? W / u : 6;
    const x0 = (W - shopW * u) / 2, X = (m) => x0 + m * u, Y = (m) => H - .32 * u - m * u, B = (col, a, y, w, h) => { x.fillStyle = col; x.fillRect(X(a), Y(y + h), w * u, h * u); };
    x.clearRect(0, 0, W, H); x.save();
    const top = crop ? 6 : 7;
    B(L.wall.c, 0, 0, shopW, top);
    if (L.wall.brick) { x.save(); x.globalCompositeOperation = "multiply"; const p = x.createPattern(brick(), "repeat"); p.setTransform(new DOMMatrix().translate(X(0), Y(7)).scale(2 * u / 512)); x.fillStyle = p; x.fillRect(X(0), Y(top), shopW * u, (top - 4) * u); x.restore(); }
    if (!crop) { [.75, 2.45, 4.15].forEach((wx, i) => { B("rgba(0,0,0,.25)", wx - .05, 4.8, 1.24, 1.72); B("#efe7d6", wx - .1, 4.86, 1.3, 1.7); B(L.lit >> i & 1 ? "#ffd88c" : "#434a72", wx, 4.96, 1.1, 1.5); if (L.lit >> i & 1) { B("rgba(255,250,235,.55)", wx, 4.96, .24, 1.5); B("rgba(255,250,235,.55)", wx + .86, 4.96, .24, 1.5); } B("#efe7d6", wx + .52, 4.96, .06, 1.5); B("#efe7d6", wx, 5.68, 1.1, .06); B("#e2d8c4", wx - .16, 4.74, 1.42, .12); }); B("#d8cdb8", 0, 6.85, 6, .15); }
    B(L.fascia, 0, 0, shopW, 4.05); B("rgba(0,0,0,.12)", 0, 0, shopW, 4.05);
    const dw = 1.15, dx = L.flip ? .42 : shopW - .42 - dw, wx = L.flip ? .42 + dw + .22 : .42, ww = shopW - .84 - dw - .22, img = interior(L.kind);
    const pane = (a, y, w, h, sx) => { x.drawImage(img, sx, 0, Math.min(768 - sx, 448 * w / h), 448, X(a), Y(y + h), w * u, h * u); const g = x.createLinearGradient(X(a), Y(y + h), X(a + w), Y(y)); g.addColorStop(0, "rgba(190,215,255,.34)"); g.addColorStop(.28, "rgba(190,215,255,.05)"); g.addColorStop(.3, "rgba(255,255,255,.17)"); g.addColorStop(.42, "rgba(255,255,255,.03)"); g.addColorStop(1, "rgba(20,18,43,.12)"); x.fillStyle = g; x.fillRect(X(a), Y(y + h), w * u, h * u); };
    pane(wx, .62, ww, 2.46, 0); B(L.ink, wx, .56, ww, .06); [0, 1, 2, 3].forEach((i) => B(L.fascia, wx + ww * i / 3 - .035, .6, .07, 2.5)); B(L.fascia, wx, 2.52, ww, .06);
    B("rgba(255,255,255,.1)", wx + .1, .12, ww - .2, .36);
    B("rgba(0,0,0,.35)", dx - .06, 0, dw + .12, 3.12); B(L.fascia, dx, 0, dw, 2.5); pane(dx + .16, .8, dw - .32, 1.55, 300); pane(dx, 2.58, dw, .48, 200); B(L.ink, dx + (L.flip ? dw - .13 : .06), 1, .06, .42);
    B("rgba(255,255,255,.14)", .06, 0, .22, 3.2); B("rgba(255,255,255,.14)", shopW - .28, 0, .22, 3.2);
    sign(x, L, b.name, X(0), Y(3.98), shopW * u, .78 * u);
    B("#efe7d6", -.02, 3.98, shopW + .04, .12); B("rgba(0,0,0,.3)", 0, 3.12, shopW, .08);
    const n = Math.max(3, Math.round(shopW / 2)); for (let i = 0; i < n; i++) { const lx = shopW * (i + .5) / n; B("#1d1a18", lx - .02, 4.02, .04, .3); B("#1d1a18", lx - .13, 4.0, .26, .1); const g = x.createRadialGradient(X(lx), Y(3.95), 0, X(lx), Y(3.7), u * .95); g.addColorStop(0, "rgba(255,232,170,.5)"); g.addColorStop(1, "rgba(255,220,150,0)"); x.fillStyle = g; x.fillRect(X(lx - 1), Y(4), 2 * u, u); }
    if (L.awning) { const n2 = Math.round(ww / .26); for (let i = 0; i < n2; i++) { x.fillStyle = L.awning === 1 && i % 2 ? "#fbf3e2" : L.ink === "#ffffff" || L.fascia === "#efe5cd" ? "#b8402a" : L.fascia; const a = X(wx - .08 + (ww + .16) * i / n2), w = (ww + .16) * u / n2 + .6; x.fillRect(a, Y(3.16), w, .46 * u); x.beginPath(); x.arc(a + w / 2, Y(2.7), w / 2, 0, Math.PI); x.fill(); } const g = x.createLinearGradient(0, Y(3.16), 0, Y(2.6)); g.addColorStop(0, "rgba(255,255,255,.2)"); g.addColorStop(1, "rgba(0,0,0,.28)"); x.fillStyle = g; x.fillRect(X(wx - .08), Y(3.16), (ww + .16) * u, .46 * u); }
    const pv = x.createLinearGradient(0, Y(0), 0, H); pv.addColorStop(0, "#4d4660"); pv.addColorStop(1, "#6d6478"); x.fillStyle = pv; x.fillRect(0, Y(0), W, H); x.save(); x.beginPath(); x.rect(0, Y(0), W, H); x.clip(); const gl = x.createRadialGradient(X(wx + ww / 2), Y(0), 0, X(wx + ww / 2), Y(0), ww * u * .7); gl.addColorStop(0, "rgba(255,210,130,.75)"); gl.addColorStop(1, "rgba(255,210,130,0)"); x.fillStyle = gl; x.fillRect(0, 0, W, H); x.restore();
    x.restore();
  }

  /* Work out the shop's colours from a photo. It's a first guess: the owner can put it right by tapping the photo. */
  function coloursFrom(img) {
    const W = 96, H = Math.max(24, Math.round(96 * img.height / img.width)), c = canvas(W, H), x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data, px = [], lin = (v) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, q = (t) => t > .008856 ? Math.cbrt(t) : 7.787 * t + .1379;
    for (let i = 0; i < W * H; i++) { const r = lin(d[i * 4]), g = lin(d[i * 4 + 1]), b = lin(d[i * 4 + 2]), X = q((.4124 * r + .3576 * g + .1805 * b) / .9505), Y = q(.2126 * r + .7152 * g + .0722 * b), Z = q((.0193 * r + .1192 * g + .9505 * b) / 1.089); px.push([116 * Y - 16, 500 * (X - Y), 200 * (Y - Z), (i % W) / W, Math.floor(i / W) / H, d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]); }
    const r = rng(5), dist = (a, b) => (a[0] - b[0]) ** 2 * .6 + (a[1] - b[1]) ** 2 * 1.6 + (a[2] - b[2]) ** 2 * 1.6; let K = [px[px.length >> 1]];
    while (K.length < 9) { const ds = px.map((p) => Math.min(...K.map((k) => dist(p, k)))), sum = ds.reduce((a, b) => a + b, 0); let t = r() * sum, i = 0; while (i < ds.length - 1 && (t -= ds[i]) > 0) i++; K.push(px[i]); }
    let G; for (let n = 0; n < 9; n++) { G = K.map(() => []); px.forEach((p) => { let m = 0, best = Infinity; K.forEach((k, i) => { const e = dist(p, k); if (e < best) { best = e; m = i; } }); G[m].push(p); }); K = K.map((k, i) => G[i].length ? [0, 1, 2].map((j) => G[i].reduce((s, p) => s + p[j], 0) / G[i].length) : k); }
    const hex = (g) => { const s = [5, 6, 7].map((j) => { const v = g.map((p) => p[j]).sort((a, b) => a - b); return v[v.length >> 1]; }); return "#" + s.map((v) => v.toString(16).padStart(2, "0")).join(""); };
    const all = G.map((g, i) => ({ g, k: K[i] })).filter((o) => o.g.length > px.length * .015).map((o) => {
      const [L, a, b] = o.k, C = Math.hypot(a, b), hue = (Math.atan2(b, a) * 180 / Math.PI + 360) % 360;
      const zone = (y0, y1, x0 = .06, x1 = .94) => o.g.filter((p) => p[4] >= y0 && p[4] < y1 && p[3] > x0 && p[3] < x1).length / px.length, sky = L > 60 && hue > 200 && hue < 300 || L > 88, glow = hue > 48 && hue < 100;
      return { ...o, L, C, front: zone(.25, .85) * (.12 + (Math.min(C, 60) / 34) ** 1.6) * (sky ? .1 : 1) * (glow ? .35 : 1) * (L < 7 ? .25 : L < 14 && C < 8 ? .55 : 1) * (C < 7 && L > 30 ? .4 : 1), wall: zone(0, .42) * (hue > 100 && hue < 330 && C > 12 ? .4 : 1) * (sky ? .08 : 1) * (L < 14 ? .2 : 1) };
    });
    const f = all.slice().sort((a, b) => b.front - a.front)[0], w = all.filter((o) => o !== f && dist(o.k, f.k) > 180).sort((a, b) => b.wall - a.wall)[0], fc = hex(f.g);
    return [fc, w && w.wall > .01 ? hex(w.g) : "#b48e62", contrast(fc, "#ffe2b0") >= 3 ? "#ffe2b0" : "#1d1a18"].join(",");
  }

  /* A real photo, in the same frame every shop gets: its sign above, its colours round the edge. */
  function drawPhoto(c, b, img) {
    const L = look(b), W = c.width, H = c.height, x = c.getContext("2d"), top = Math.round(H * .2), e = Math.max(4, Math.round(H * .024)), w = W - 2 * e, h = H - top - e, k = Math.max(w / img.naturalWidth, h / img.naturalHeight), sw = w / k, sh = h / k;
    x.fillStyle = L.fascia; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = "high";
    x.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) * .55, sw, sh, e, top, w, h);
    sign(x, L, b.name, 0, 0, W, top); x.fillStyle = "rgba(0,0,0,.28)"; x.fillRect(e, top, w, Math.max(2, H * .01)); x.fillStyle = L.ink; x.globalAlpha = .55; x.fillRect(0, top - Math.max(1, H * .006), W, Math.max(1, H * .006)); x.globalAlpha = 1;
  }

  /* Draw canvases marked data-front once they scroll near the screen. */
  let io;
  const waiting = new WeakMap();
  async function paint(el) {
    const f = waiting.get(el); if (!f) return; waiting.delete(el);
    const src = el.dataset.front === "crop" ? photoOf(f).front : "";
    if (src) try {
      const img = new Image(); img.crossOrigin = "anonymous"; img.src = src; await img.decode();
      const d = Math.min(2, window.devicePixelRatio || 1); el.width = Math.round((el.clientWidth || 640) * d); el.height = Math.round((el.clientHeight || 300) * d);
      drawPhoto(el, f, img); el.classList.add("drawn", "photo"); el.removeAttribute("aria-hidden"); el.setAttribute("role", "img"); el.setAttribute("aria-label", `Photo of ${f.name} from the street`); return;
    } catch (e) { /* the photo wouldn't open: show the drawing */ }
    el.width = Number(el.dataset.w) || 640; el.height = Number(el.dataset.h) || 300; draw(el, f, el.dataset.front === "crop"); el.classList.add("drawn");
  }
  const fonts = () => Promise.all(FONTS.map((f) => document.fonts.load(f.replace("100px", "40px")).catch(() => {})));
  function mount(el, b) {
    waiting.set(el, b);
    if (!io && "IntersectionObserver" in window) io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); fonts().then(() => paint(e.target)); } }), { rootMargin: "200px" });
    io ? io.observe(el) : fonts().then(() => paint(el));
  }
  return { coloursFrom, readable, look, hash, rng, brick, interior, sign, monogram, draw, mount, fonts, KINDS: ["pub", "hotel", "takeaway", "cafe", "restaurant", "market", "grocer", "fitness", "trade", "maker", "local", "office", "salon", "boutique", "clinic", "home", "gallery", "florist", "laundry", "garage", "store"] };
})();
