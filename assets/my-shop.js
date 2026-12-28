/* My shop: add stock photos, prices and a welcome video, then see them inside the 3D shop.
   #/my-shop/<id>       try it out. Everything stays on this device and nothing is uploaded.
   #/my-shop?key=...    the private link of an approved business. Changes are saved and customers see them. */
window.HBIMyShop = (function () {
  const S = window.HBIStore, KEY = "hbi.myshop.v1", MAX = 16, MB = 1048576;
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

  function page(id, key) {
    return `<section class="page-head"><div class="wrap"><p class="eyebrow">Your 3D shop</p><h1 data-my-name>Your shop</h1><p class="lede" data-my-lede></p></div></section>
      <section class="wrap section"><div class="my-shop" data-my-shop data-id="${encodeURIComponent(id || "")}" data-mode="${key ? "key" : "try"}">
        <div class="card pad"><h2>Take pictures of your stock</h2><p>Add up to ${MAX}. The first three go in the window, and they all go on the wall inside.</p>
          <span class="pick"><span class="btn btn-accent">Add photos</span><input type="file" accept="image/*" multiple aria-label="Add photos" data-my-photos></span><div class="my-stock" data-my-stock></div></div>
        <div class="card pad"><h2>Say hello</h2><p>Record up to 45 seconds. You, or one of the team, will greet people as they walk in. Hold the phone upright, and only film people who are happy to be seen.</p>
          <span class="pick"><span class="btn btn-accent">Add a welcome video</span><input type="file" accept="video/*" aria-label="Add a welcome video" data-my-video></span><div class="my-video" data-my-clip hidden></div></div>
        <p class="error" data-my-error role="alert"></p>
        <p class="small muted" data-my-status role="status"></p>
        <div class="my-actions"><a class="btn btn-accent" data-my-see hidden>See it in your shop</a><a class="btn btn-ghost" data-my-claim hidden>Make it yours for free</a></div>
      </div></section>`;
  }

  /* Shrink a picture on the phone before it goes anywhere. This also strips the location that phones hide in photos. */
  async function shrink(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = url; await img.decode();
      const k = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight)), c = el("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      const b = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.82)); if (!b) throw 0; return b;
    } catch (e) { throw new Error(`We couldn't open ${file.name || "that picture"}. Try another photo.`); }
    finally { URL.revokeObjectURL(url); }
  }
  function checkVideo(file) {
    return new Promise((ok, no) => {
      if (file.size > 40 * MB) return no(new Error("That video is too big. Keep it under 45 seconds, or record it at a lower quality."));
      const v = el("video", { preload: "metadata", muted: true }), url = URL.createObjectURL(file), t = setTimeout(() => no(new Error("We couldn't open that video. Try recording it again.")), 15000);
      v.onloadedmetadata = () => { clearTimeout(t); if (isFinite(v.duration) && v.duration > 46) { URL.revokeObjectURL(url); no(new Error(`That video is ${Math.round(v.duration)} seconds. Keep it to 45 or less.`)); } else ok(url); };
      v.onerror = () => { clearTimeout(t); no(new Error("This device can't play that video. Try recording it with the camera button.")); };
      v.src = url;
    });
  }

  async function bind(main, params) {
    const box = main.querySelector("[data-my-shop]"); if (!box) return;
    const $ = (s) => main.querySelector(s), err = $("[data-my-error]"), status = $("[data-my-status]"), see = $("[data-my-see]");
    let id = decodeURIComponent(box.dataset.id), key = "", stock = [], video = "", videoId = "", busy = 0;
    const fail = (e) => { err.textContent = e.message; };
    const share = () => { S.setTrial(id, { stock: stock.map((p) => ({ src: p.src, title: p.title, price: p.price })), video }); see.hidden = !(stock.length || video); };

    if (box.dataset.mode === "key") {
      key = params.get("key") || ""; try { if (key) localStorage.setItem(KEY, key); else key = localStorage.getItem(KEY) || ""; } catch (e) { /* private mode */ }
      history.replaceState(null, "", "#/my-shop"); /* keep the private link off the screen */
      box.hidden = true; $("[data-my-lede]").textContent = "Opening your shop…";
      let r; try { r = await S.myShop(key, "open"); } catch (e) { $("[data-my-lede]").textContent = e.message; return; }
      if (!box.isConnected) return;
      id = r.claims || `${S.slugify(r.name)}-${r.ref}`; $("[data-my-name]").textContent = r.name; $("[data-my-lede]").textContent = "Add photos and a welcome video. Customers see your changes straight away."; box.hidden = false;
      for (const m of r.items) { if (m.kind === "video") { video = S.mediaUrl(m); videoId = m.id; } else stock.push({ id: m.id, src: S.mediaUrl(m), title: m.title || "", price: m.price || "" }); }
    } else {
      const t = S.trial(id); if (t) { stock = t.stock.map((p) => ({ ...p })); video = t.video; }
      const b = /^HBI-/i.test(id) ? await S.getListing(id).catch(() => null) : S.get(id); if (!box.isConnected) return;
      if (!b) { box.hidden = true; $("[data-my-lede]").textContent = "We couldn't find that business. Search for it first, then step inside."; return; }
      $("[data-my-name]").textContent = b.name; $("[data-my-lede]").textContent = "Try it out. Your pictures stay on this device, nothing is uploaded, and they disappear when you close the page.";
      const c = $("[data-my-claim]"); c.hidden = false; c.href = /^HBI-/i.test(id) ? `#/join?claim=${encodeURIComponent(id)}` : "#/join";
    }
    see.href = `#/street/${encodeURIComponent(id)}?in=1`;

    /* In a private-link shop every change is saved as it's made. */
    async function saving(text, job) { busy++; err.textContent = ""; status.textContent = text; try { await job(); status.textContent = key ? "Saved" : ""; } catch (e) { status.textContent = ""; fail(e); } busy--; }
    async function reload() { const r = await S.myShop(key, "open"); stock = []; video = videoId = ""; for (const m of r.items) { if (m.kind === "video") { video = S.mediaUrl(m); videoId = m.id; } else stock.push({ id: m.id, src: S.mediaUrl(m), title: m.title || "", price: m.price || "" }); } draw(); }

    function draw() {
      $("[data-my-stock]").replaceChildren(...stock.map((p, i) => {
        const field = (k, label, max) => { const f = el("input", { value: p[k], placeholder: label, maxLength: max }); f.setAttribute("aria-label", `${label}, photo ${i + 1}`); f.addEventListener("change", () => { p[k] = f.value.trim(); share(); if (key) saving("Saving…", () => S.myShop(key, "edit", { id: p.id, title: p.title, price: p.price })); }); return f; };
        const rm = el("button", { type: "button", textContent: "Remove" }); rm.setAttribute("aria-label", `Remove photo ${i + 1}`);
        rm.addEventListener("click", () => { if (busy) return; if (key) saving("Removing…", async () => { await S.myShop(key, "remove", { id: p.id }); await reload(); }); else { stock.splice(i, 1); draw(); } });
        return el("div", { className: "my-item" }, el("img", { src: p.src, alt: p.title || `Photo ${i + 1}` }), field("title", "Name", 60), field("price", "Price", 20), rm);
      }));
      const clip = $("[data-my-clip]"); clip.hidden = !video;
      if (video) { const rm = el("button", { type: "button", textContent: "Remove video" }); rm.addEventListener("click", () => { if (busy) return; if (key) saving("Removing…", async () => { await S.myShop(key, "remove", { id: videoId }); await reload(); }); else { video = ""; draw(); } }); clip.replaceChildren(el("video", { src: video, controls: true, playsInline: true }), rm); }
      share();
    }
    $("[data-my-photos]").addEventListener("change", (e) => {
      const files = [...e.target.files]; e.target.value = ""; if (!files.length || busy) return;
      const room = MAX - stock.length; if (room <= 0) return fail(new Error(`Your shop holds ${MAX} photos. Remove one to add another.`));
      saving(key ? "Uploading your photos…" : "Getting your photos ready…", async () => {
        let bad = files.length > room ? new Error(`Your shop holds ${MAX} photos, so we added the first ${room}.`) : null;
        for (const f of files.slice(0, room)) { try { const b = await shrink(f); if (key) await S.sendMedia(key, "photo", b); else stock.push({ src: URL.createObjectURL(b), title: "", price: "" }); } catch (x) { bad = x; } }
        if (key) await reload(); else draw(); if (bad) throw bad;
      });
    });
    $("[data-my-video]").addEventListener("change", (e) => {
      const f = e.target.files[0]; e.target.value = ""; if (!f || busy) return;
      saving(key ? "Uploading your video. This can take a minute…" : "Checking your video…", async () => { const url = await checkVideo(f); if (key) { await S.sendMedia(key, "video", f); URL.revokeObjectURL(url); await reload(); } else { video = url; draw(); } });
    });
    draw();
  }
  return { page, bind };
})();
