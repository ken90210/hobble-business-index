/* HBI front end — small hash router, no build step. */
(function () {
  const S = window.HBIStore;
  const main = document.getElementById("main");

  /* ---------- helpers ---------- */
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const initials = (name) => String(name).split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const safeUrl = (u) => {
    if (!u) return "";
    const url = /^https?:\/\//i.test(u) ? u : `https://${u}`;
    try { const p = new URL(url); return p.protocol.startsWith("http") ? p.href : ""; } catch (e) { return ""; }
  };
  const hue = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);

  function toast(msg) {
    const t = document.querySelector("[data-toast]");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function parseHash() {
    const raw = location.hash.replace(/^#/, "") || "/";
    const [path, qs] = raw.split("?");
    return { parts: path.split("/").filter(Boolean), params: new URLSearchParams(qs || "") };
  }

  /* ---------- shared pieces ---------- */
  const PATHS = {
    shops: '<path d="M4 9 5.5 4h13L20 9M4 9v11h16V9M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9M9 20v-6h6v6"/>', trades: '<path d="M14.5 6.5a4 4 0 0 1 5-1L17 8l1 2 2.5-.5a4 4 0 0 1-5.6 4L8 20.5a2 2 0 0 1-3-3l7-7a4 4 0 0 1 2.500-4z"/>',
    food: '<path d="M7 3v7a2 2 0 0 1-4 0V3M5 12v9M17 3c-2 1-3 4-3 7 0 2 1 3 3 3v8"/>', health: '<path d="M6 7v10M3 9.500v5M18 7v10M21 9.500v5M6 12h12"/>', artists: '<path d="M12 3a9 9 0 1 0 0 18c1.500 0 2-1 1.500-2-.6-1.400.2-2.500 1.700-2.500H18a3 3 0 0 0 3-3C21 7.500 17 3 12 3zM7.500 12h.01M9.500 7.500h.01M14.500 7.500h.01"/>',
    professional: '<path d="M4 8h16v11H4zM9 8V5h6v3M4 13h16"/>', automotive: '<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v2M17 16v2"/>', leisure: '<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 7v10"/>', local: '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11zM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z"/>', general: '<path d="M5 21V4h9v17M14 9h5v12M8 8h3M8 12h3M8 16h3M3 21h18"/>',
    pin: '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11zM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z"/>', route: '<path d="m12 3 9 9-9 9-9-9zM9 14v-3h5M12 9l2 2-2 2"/>', street: '<path d="M4 20 9 4M20 20 15 4M12 5v2M12 11v2M12 17v3"/>', phone: '<path d="M6 3h4l1.500 5-2.500 1.500a12 12 0 0 0 5.500 5.500L16 12.500l5 1.500v4a2 2 0 0 1-2 2A15 15 0 0 1 4 5a2 2 0 0 1 2-2z"/>', mail: '<path d="M3 6h18v12H3zM3 7l9 7 9-7"/>', web: '<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18-3-3-3-15 0-18z"/>', link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
    tap: '<path d="M5 9a5 5 0 0 1 0 6M9 6.500a9 9 0 0 1 0 11M13 4a13 13 0 0 1 0 16"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/>', search: '<path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5"/>', check: '<path d="m5 12.500 4.500 4.500L19 7"/>', camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>', here: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z"/>'
  };
  const icon = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${PATHS[n] || PATHS.general}</svg>`;
  const front = (key, crop = true, w = 640, h = 300) => `<canvas class="front" data-front="${crop ? "crop" : "full"}" data-w="${w}" data-h="${h}" data-key="${esc(key)}" aria-hidden="true"></canvas>`;
  const known = new Map(); /* businesses on the page, so their shopfronts can be drawn */
  const keep = (key, b) => { known.set(key, b); return key; };
  const forFront = (l) => ({ id: l.hobble_id || l.slug, name: l.name, kind: l.subcategory || l.type || "", category: l.category || "", tags: l.tags || [] });
  function logo(b, size = "") {
    return `<span class="logo ${size}" style="--h:${hue(b.name)}" aria-hidden="true">${esc(initials(b.name))}</span>`;
  }

  function card(b) {
    const cat = S.category(b.category), site = safeUrl(b.website);
    return `
      <article class="card biz-card reveal">
        <a class="card-link" href="#/b/${esc(b.slug)}" aria-label="View ${esc(b.name)}"></a>
        ${front(keep("m:" + b.slug, forFront(b)))}
        <div class="biz-body">
          <p class="biz-cat">${icon(b.category)} ${esc((cat && cat.name) || b.type || "")}</p>
          <h3>${esc(b.name)}</h3>
          <p class="biz-tag">${esc(b.tagline || "")}</p>
          <p class="biz-where">${icon("pin")} ${esc(b.area || "")}</p>
          <div class="badges">
            ${b.hiring ? `<span class="badge badge-hire">Hiring</span>` : ""}
            ${b.sample ? `<span class="badge">Draft profile</span>` : ""}
            ${b.local ? `<span class="badge badge-new">New</span>` : ""}
          </div>
          <div class="card-actions">
            ${site ? `<a href="${esc(site)}" target="_blank" rel="noopener">${icon("web")} Website</a>` : ""}
            ${b.phone ? `<a href="tel:${esc(String(b.phone).replace(/\s+/g, ""))}">${icon("phone")} Call</a>` : ""}
            ${b.slug === "#" ? "" : `<a href="#/street/${esc(b.slug)}">${icon("street")} On the street</a>`}
          </div>
        </div>
      </article>`;
  }

  function searchBar(q = "", cat = "", place = "") {
    const opts = S.categories().map((c) =>
      `<option value="${c.id}" ${c.id === cat ? "selected" : ""}>${esc(c.name)}</option>`).join("");
    return `
      <form class="searchbar" data-search role="search">
        <label class="sr" for="q">Search businesses</label>
        <input id="q" name="q" type="search" placeholder="Try “coffee in SW10”" value="${esc(q)}" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="suggest" />
        <label class="sr" for="place">Area or postcode</label>
        <input id="place" name="place" class="place" type="search" placeholder="Area or postcode" value="${esc(place)}" autocomplete="postal-code" />
        <button class="here" type="button" data-here aria-label="Use my location" title="Use my location">${icon("here")}</button>
        <label class="sr" for="cat">Category</label>
        <select id="cat" name="cat"><option value="">Any type</option>${opts}</select>
        <button class="btn btn-accent" type="submit">Search</button>
        <ul class="suggest" id="suggest" role="listbox" aria-label="Suggestions" hidden></ul>
      </form>`;
  }

  /* ---------- views ---------- */
  function home() {
    const featured = S.featured(), area = S.area(), areaHref = `#/search?place=${encodeURIComponent(area.name)}`;
    return `
      <section class="hero">
        <div class="wrap hero-copy">
          ${searchBar()}
          <p class="eyebrow">The index for independent business</p>
          <h1>Find the businesses <span class="hl">around you</span>.<br/>Get found by the people near you.</h1>
          <p class="lede">Shops, trades, food, beauty, artists and makers — searchable, discoverable and connected in one place. Starting local, built to grow across the UK and beyond.</p>
          <div class="chips" aria-label="Popular categories">
            ${S.categories().slice(0, 5).map((c) => `<a class="chip" href="#/search?cat=${c.id}">${icon(c.id)} ${esc(c.name)}</a>`).join("")}
          </div>
        </div>
        <div class="hero-street" aria-hidden="true"><div class="hero-row">${featured.slice(0, 8).map((l) => front(keep("l:" + l.hobble_id, forFront(l)), false, 480, 520)).join("")}</div></div>
        <div class="hero-walk"><button class="btn btn-light" type="button" data-walk-street>${icon("street")} Walk down this street</button></div>
      </section>

      <section class="wrap section">
        <div class="section-head">
          <h2>In ${esc(area.name)}</h2>
          <a href="${areaHref}" class="link-arrow">See all ${area.total.toLocaleString("en-GB")} →</a>
        </div>
        <div class="grid" data-featured>${featured.slice(0, 6).map(listingCard).join("")}</div>
      </section>

      <section class="band">
        <div class="wrap two-col">
          <div class="side reveal">
            <p class="eyebrow">For the public</p>
            <h2>Discover what's on your doorstep</h2>
            <ul class="ticks">
              <li>Search by name or category</li>
              <li>Find independent businesses you didn't know existed</li>
              <li>Walk down the street in 3D and step inside</li>
              <li>Call, visit the website or get directions</li>
            </ul>
            <a href="#/search" class="btn btn-ghost">Start exploring</a>
          </div>
          <div class="side reveal">
            <p class="eyebrow">For businesses</p>
            <h2>More than a phone number in a list</h2>
            <ul class="ticks">
              <li>Your own page: story, services and contact details</li>
              <li>A 3D shop with your photos, prices and a video welcome</li>
              <li>A QR card that opens your page</li>
              <li>Coming soon: updates, offers and hiring</li>
            </ul>
            <a href="#/join" class="btn btn-accent">List your business</a>
          </div>
        </div>
      </section>

      <section class="wrap section">
        <div class="section-head"><h2>Browse by category</h2></div>
        <div class="cat-grid">
          ${S.categories().map((c) => `
            <a class="cat reveal" href="#/search?cat=${c.id}">
              <span class="cat-icon">${icon(c.id)}</span>
              <span><b>${esc(c.name)}</b><span class="muted small">${esc(c.blurb)}</span></span>
            </a>`).join("")}
        </div>
      </section>

      <section class="wrap section">
        <div class="promo reveal">
          <div>
            <p class="eyebrow">Coming to HBI</p>
            <h2>Work, matched properly</h2>
            <p>Businesses say when they're hiring. People say when they're looking. Instead of firing CVs into inboxes, HBI will help match the right people to the right roles.</p>
          </div>
          <a href="#/work" class="btn btn-light">How it will work</a>
        </div>
      </section>`;
  }

  const TYPES = [["All", ""], ["Restaurants &amp; cafés", "restaurant"], ["Takeaways", "takeaway"], ["Pubs &amp; bars", "pub"], ["Hair &amp; beauty", "hair and beauty"], ["Clothes", "clothes"], ["Gyms", "gym"], ["Convenience", "convenience"], ["Supermarkets", "supermarket"], ["Hotels", "hotel"]];
  const DIRECTORY_CATS = ["", "shops", "trades", "food", "health", "artists", "professional", "automotive", "leisure", "general"], LOCAL_ONLY = ["trades", "health", "artists", "professional", "automotive", "general"]; /* types we only have for one borough so far */

  function search(params) {
    const q = params.get("q") || "";
    const cat = params.get("cat") || "";
    const place = params.get("place") || "";
    const hiring = params.get("hiring") === "1";
    const results = place ? [] : S.search({ q, cat, hiring });
    const c = S.category(cat);
    const showDirectory = !hiring && DIRECTORY_CATS.includes(cat) && (q || place || cat);
    return `
      <section class="page-head">
        <div class="wrap">
          ${place || q ? `<h1 class="plate"><span>${esc(place || q)}</span>${place && q ? `<em>${esc(q)}</em>` : c ? `<em>${esc(c.name)}</em>` : ""}</h1>` : `<h1>${c ? esc(c.name) : "Explore the index"}</h1>`}
          ${searchBar(q, cat, place)}
          <label class="toggle"><input type="checkbox" data-hiring ${hiring ? "checked" : ""}/> Only show businesses that are hiring</label>
          ${hiring ? "" : `<nav class="filters" aria-label="Type of place">${TYPES.map(([label, tq]) => { const p = new URLSearchParams(); if (tq) p.set("q", tq); if (place) p.set("place", place); const on = q === tq && !cat; return `<a class="filter" href="#/search${p.toString() ? "?" + esc(p.toString()) : ""}" ${on ? 'aria-current="true"' : ""}>${label}</a>`; }).join("")}</nav>`}
        </div>
      </section>
      ${showDirectory && LOCAL_ONLY.includes(cat) ? `
      <section class="wrap note-wrap"><p class="note">${esc(c.name)} covers Kensington and Chelsea so far, with more areas to come. <a href="#/join">List your business</a> wherever you are.</p></section>` : ""}
      ${results.length ? `
      <section class="wrap section">
        <div class="section-head"><h2>HBI members</h2></div>
        <div class="grid">${results.map(card).join("")}</div>
      </section>` : ""}
      ${showDirectory ? `
      <section class="wrap section" data-directory data-q="${esc(q)}" data-place="${esc(place)}" data-cat="${esc(cat)}">
        <div class="section-head"><h2>${LOCAL_ONLY.includes(cat) ? "In Kensington and Chelsea" : "Across the UK"}</h2><button class="btn btn-ghost btn-sm" type="button" data-walk-street>${icon("street")} See these as a street</button></div>
        <p class="muted" aria-live="polite" data-dir-count>Searching…</p>
        <div class="grid" data-dir-grid></div>
        <div class="center"><button class="btn btn-ghost" data-dir-more hidden>Show more</button></div>
      </section>` : ""}
      ${!results.length && !showDirectory && (hiring || cat || q || place) ? `
      <section class="wrap section">
        <div class="empty"><h3>${hiring ? "Nobody is hiring on HBI yet" : c ? `No ${esc(c.name.toLowerCase())} businesses here yet` : "Nothing here yet"}</h3><p>${hiring ? "Businesses will show here when they say they're hiring." : "Be the first. It's free to list."}</p><a class="btn btn-accent" href="#/join">List your business</a></div>
      </section>` : ""}
      ${!q && !place && !cat && !hiring ? `
      <section class="wrap section">
        <div class="section-head"><h2>In ${esc(S.area().name)}</h2><a href="#/search?place=${encodeURIComponent(S.area().name)}" class="link-arrow">See all ${S.area().total.toLocaleString("en-GB")} →</a></div>
        <div class="grid" data-featured>${S.featured().map(listingCard).join("")}</div>
      </section>` : ""}`;
  }

  const place = (l) => [l.address.replace(/,\s*LONDON$/i, ""), l.postcode || l.area_code || (l.address ? "" : l.local_authority)].filter(Boolean).join(", ");
  const catOf = (l) => (l.source === "OpenStreetMap" ? l.category : /hotel/i.test(l.subcategory) ? "leisure" : /shop|supermarket/i.test(l.subcategory) && !/sandwich/i.test(l.subcategory) ? "shops" : "food");
  function listingCard(l) {
    return `
      <article class="card biz-card reveal" data-id="${esc(l.hobble_id)}" ${l.hygiene_rating === undefined ? "" : `data-rated="1"`}>
        <a class="card-link" href="#/l/${esc(l.hobble_id)}" aria-label="View ${esc(l.name)}"></a>
        ${front(keep("l:" + l.hobble_id, forFront(l)))}
        <div class="biz-body">
          <p class="biz-cat">${icon(catOf(l))} ${esc(l.subcategory)}</p>
          <h3>${esc(l.name)}</h3>
          <p class="biz-where">${icon("pin")} ${esc(place(l))}</p>
          <p class="hygiene" data-hygiene>${l.hygiene_rating === undefined ? "" : hygieneHtml(S.rating(l))}</p>
          ${l.claimed ? `<div class="badges"><span class="badge badge-hire">Verified by owner</span></div>` : ""}
          <div class="card-actions">
            <a href="${esc(S.mapsUrl(l))}" target="_blank" rel="noopener">${icon("route")} Directions</a>
            ${safeUrl(l.website) ? `<a href="${esc(safeUrl(l.website))}" target="_blank" rel="noopener">${icon("web")} Website</a>` : ""}
            <a href="#/street/${esc(l.hobble_id)}">${icon("street")} On the street</a>
          </div>
        </div>
      </article>`;
  }
  const hygieneHtml = (q) => !q ? "" : q.score === undefined ? `<span class="hy-text">${esc(q.short)}</span>`
    : `<span class="hy-score">${q.score}</span><span class="hy-text">Food hygiene · ${esc(q.label)}</span>`;
  /* Ratings load only for cards that come on screen. */
  function loadRatings(root) {
    const go = async (el) => { const box = el.querySelector("[data-hygiene]"); try { const l = await S.getListing(el.dataset.id); if (l) box.innerHTML = hygieneHtml(S.rating(l)); } catch (e) { /* the card is complete without it */ } };
    const els = [...root.querySelectorAll("[data-id]:not([data-rated])")]; els.forEach((e) => { e.dataset.rated = "1"; });
    if (!("IntersectionObserver" in window)) return els.forEach(go);
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); go(e.target); } }), { rootMargin: "80px" });
    els.forEach((e) => io.observe(e));
  }

  async function loadDirectory(sec, append = false) {
    const grid = sec.querySelector("[data-dir-grid]");
    const count = sec.querySelector("[data-dir-count]");
    const more = sec.querySelector("[data-dir-more]");
    const offset = append ? grid.children.length : 0;
    try {
      let { rows, total, better, understood, named, kind } = await S.searchDirectory({ q: sec.dataset.q, place: sec.dataset.place, cat: sec.dataset.cat, offset, guess: true });
      if (!sec.isConnected) return;
      if (better) { const p = new URLSearchParams(better); if (sec.dataset.cat) p.set("cat", sec.dataset.cat); location.replace(`#/search?${p}`); return; }
      grid.insertAdjacentHTML("beforeend", rows.map(listingCard).join(""));
      count.textContent = total > 2000
        ? `2,000+ ${understood || "places"} found. Add an area or postcode to narrow it down.`
        : total
          ? total === 1 ? "1 place found" : `${total.toLocaleString("en-GB")} ${understood || "places"} found`
          : understood ? `No ${understood} found there yet. Outside Kensington and Chelsea, HBI only lists food, drink, food shops and hotels so far.` : "Nothing found. Try another word or a wider area.";
      if (named) count.textContent = `${kind ? `${kind.toLocaleString("en-GB")} ${understood} found in Kensington and Chelsea` : `No ${understood} here yet. We cover Kensington and Chelsea so far`}, plus ${named > 2000 ? "2,000+" : named.toLocaleString("en-GB")} food and drink ${named === 1 ? "place" : "places"} with a similar name.`;
      if (total > 2000 && !named) total = 2000; else if (named > 2000) total = kind + 2000;
      more.hidden = grid.children.length >= total;
      fronts(); loadRatings(grid);
      reveal();
    } catch (e) {
      count.textContent = "The directory couldn't load just now. Please try again.";
    }
  }

  const MARKETS = [["Portobello Road", "portobello-road", 51.517, -0.2057], ["Camden", "camden", 51.5414, -0.146], ["Borough", "borough", 51.5055, -0.091], ["Spitalfields", "spitalfields", 51.5196, -0.0755], ["Covent Garden", "covent-garden", 51.512, -0.1227]];
  const metres = (a, b, c, d) => Math.hypot(a - c, (b - d) * 0.62) * 111000;
  const SITE = "https://hobblebusinessindex.world/";

  function listingPage(id) {
    setTimeout(async () => {
      const box = main.querySelector("[data-listing]");
      if (!box) return;
      let l = null, failed = false;
      try { l = await S.getListing(id); } catch (e) { failed = true; }
      if (!box.isConnected) return;
      const own = l && S.claimOf(l.hobble_id);
      if (!l) { box.innerHTML = `<div class="wrap section"><div class="empty"><h1>${failed ? "We couldn't load this business" : "Not on the index"}</h1><p>${failed ? "Please check your connection and try again." : "We couldn't find that business."}</p><a class="btn btn-accent" href="#/search">Back to search</a></div></div>`; return; }
      document.title = `${l.name}, ${l.postcode || l.area_code || l.local_authority} | Hobble Business Index`;
      const where = [l.street && !/^\d/.test(l.street) ? `on ${l.street}` : "", l.local_authority ? `in ${l.local_authority}` : ""].filter(Boolean).join(" ");
      box.innerHTML = profilePage({ id: l.hobble_id, name: l.name, kind: l.subcategory, front: forFront(l), hash: `#/l/${l.hobble_id}`, area: l.local_authority, address: place(l), postcode: l.postcode, lat: l.lat, lng: l.lng,
        about: (own && own.about) || `${l.name} is listed under “${l.subcategory}” ${where}.`, rating: S.rating(l), claimed: l.claimed, listing: l,
        tagline: own && own.tagline, services: (own && own.services) || [], hiring: own && own.hiring, website: (own && safeUrl(own.website)) || safeUrl(l.website), phone: (own && own.phone) || l.phone, hours: S.hours(l.opening_hours), socials: own ? own.socials.split(/[\s,]+/).map(safeUrl).filter(Boolean) : [] });
      if (own && own.tap) S.tapProfile(own.tap).then(showTap).catch(() => {});
      afterProfile(l);
    });
    return `<div data-listing><section class="wrap section"><p class="muted">Loading…</p></section></div>`;
  }

  function profile(slug) {
    const b = S.get(slug);
    if (!b) return notFound();
    const cat = S.category(b.category);
    setTimeout(() => afterProfile(null, b));
    document.title = `${b.name} | Hobble Business Index`;
    return profilePage({ id: b.slug, name: b.name, kind: b.type || (cat && cat.name) || "", front: forFront(b), hash: `#/b/${b.slug}`, area: b.area, tagline: b.tagline, about: b.about || "No description yet.", services: b.services || [], hiring: b.hiring, sample: b.sample, local: b.local, member: true, cat,
      website: safeUrl(b.website), email: b.email, phone: b.phone, socials: (b.socials || "").split(/[\s,]+/).map(safeUrl).filter(Boolean), tap: b.tap });
  }

  const OSM = `<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>`;
  /* One page for every business, from one record. Gaps are shown as gaps, never filled with made-up details. */
  function profilePage(b) {
    const seen = S.looks(b.id), following = S.isFollowing(b.id), back = window.HBIReturn && window.HBIReturn.id === b.id, map = b.lat ? `https://www.openstreetmap.org/?mlat=${b.lat}&mlon=${b.lng}#map=18/${b.lat}/${b.lng}` : "";
    const maps = b.listing ? S.mapsUrl({ name: b.name, address: b.listing.address, postcode: b.postcode, local_authority: b.area }) : "", tel = String(b.phone || "").replace(/\s+/g, "");
    const near = b.lat ? MARKETS.map((m) => [...m, metres(b.lat, b.lng, m[2], m[3])]).sort((x, y) => x[4] - y[4])[0] : null, market = near && near[4] < 2500 ? near : null;
    const facts = [["Name and what it does", true], ["Address", !!b.address], ["Place on the map", !!b.lat], ["Website or social links", !!(b.website || b.socials.length)], ["Phone or email", !!(b.phone || b.email)], ["Services", b.services.length > 0], ["Photos", !!(seen.front || seen.inside)], ["Verified by the owner", !!b.claimed]];
    const have = facts.filter((f) => f[1]).length, claim = b.member ? "#/join" : `#/join?claim=${encodeURIComponent(b.id)}`;
    return `
      <section class="pro-hero">
        <div class="pro-scene">${front(keep("p:" + b.id, b.front), true, 1400, 560)}</div>
        <div class="wrap">
          <div class="pro-card">
            ${back ? `<button class="back-street" type="button" data-back-street>${icon("street")} Back to the street</button>` : ""}
            <p class="biz-cat">${b.cat ? icon(b.cat.id) : ""} ${esc(b.kind)}</p>
            <h1>${esc(b.name)}</h1>
            ${b.tagline ? `<p class="lede">${esc(b.tagline)}</p>` : ""}
            <p class="biz-where">${icon("pin")} ${esc(b.address || b.area || "")}</p>
            ${b.rating ? `<p class="hygiene">${hygieneHtml(b.rating)}</p>` : ""}
            <div class="badges">
              ${b.hiring ? `<span class="badge badge-hire">Hiring now</span>` : ""}
              ${b.sample ? `<span class="badge">Draft profile</span>` : ""}
              ${b.claimed ? `<span class="badge badge-hire">Verified by owner</span>` : ""}
            </div>
            <div class="pro-actions">
              ${maps ? `<a class="btn btn-accent" href="${esc(maps)}" target="_blank" rel="noopener">${icon("route")} Directions</a>` : ""}
              ${tel ? `<a class="btn btn-accent" href="tel:${esc(tel)}">${icon("phone")} Call</a>` : ""}
              ${b.website ? `<a class="btn ${maps || tel ? "btn-ghost" : "btn-accent"}" href="${esc(b.website)}" target="_blank" rel="noopener">${icon("web")} Website</a>` : ""}
              <a class="btn btn-ghost" href="#/street/${esc(b.id)}">${icon("street")} See it on the street</a>
              <a class="btn btn-ghost" href="#/street/${esc(b.id)}?in=1">Go inside</a>
              <button class="btn ${following ? "btn-ghost" : maps || tel || b.website ? "btn-ghost" : "btn-accent"}" data-follow="${esc(b.id)}" aria-pressed="${following}">${following ? "Saved" : "Save"}</button>
              <button class="btn btn-ghost" data-share>Share</button>
            </div>
          </div>
        </div>
      </section>
      <section class="wrap section profile-body">
        <div class="stack">
          <div class="card pad"><h2>About</h2><p>${esc(b.about)}</p></div>
          ${b.services.length ? `<div class="card pad"><h2>Products &amp; services</h2><ul class="pill-list">${b.services.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></div>` : ""}
          <div class="card pad" data-photos><h2>Photos</h2><div class="blank">${icon("camera")}<p>No photos yet. The shopfront above is an illustration, not a photo of the real place. <a href="${claim}">Own it? Add yours</a></p></div></div>
          <div class="card pad"><h2>Reviews</h2><div class="blank">${icon("chat")}<p>Customer reviews aren't on HBI yet.${maps ? ` <a href="${esc(maps)}" target="_blank" rel="noopener">Look for reviews and opening hours on Google Maps</a>` : ""}</p></div></div>
        </div>
        <aside class="stack">
          <div class="card pad" data-contact>
            <h2>${b.address ? "Find it" : "Get in touch"}</h2>
            ${b.lat ? `<iframe class="map" title="Map showing ${esc(b.name)}" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=${b.lng - .0035}%2C${b.lat - .0018}%2C${b.lng + .0035}%2C${b.lat + .0018}&layer=mapnik&marker=${b.lat}%2C${b.lng}"></iframe>` : ""}
            ${b.address ? `<p>${esc(b.address)}</p>` : ""}
            ${b.hours ? `<div class="hours"><b>Opening hours</b><ul>${b.hours.map((h) => `<li>${esc(h)}</li>`).join("")}</ul><p class="muted small">From OpenStreetMap. Check with the business before you travel.</p></div>` : ""}
            ${map ? `<p><a class="link-arrow" href="${map}" target="_blank" rel="noopener">Open the full map</a></p>` : ""}
            ${b.website || b.email || b.phone || b.socials.length ? `<ul class="contact">
              ${b.website ? `<li><a href="${esc(b.website)}" target="_blank" rel="noopener">${icon("web")} Website</a></li>` : ""}
              ${b.email ? `<li><a href="mailto:${esc(b.email)}">${icon("mail")} ${esc(b.email)}</a></li>` : ""}
              ${b.phone ? `<li><a href="tel:${esc(tel)}">${icon("phone")} ${esc(b.phone)}</a></li>` : ""}
              ${b.socials.map((s) => `<li><a href="${esc(s)}" target="_blank" rel="noopener">${icon("link")} ${esc(new URL(s).hostname.replace(/^www\./, ""))}</a></li>`).join("")}
            </ul>` : `<p class="muted">Phone, website and social links will appear here when the owner adds them.</p>`}
          </div>
          ${b.rating ? `<div class="card pad"><h2>Food hygiene</h2><p class="hygiene big">${hygieneHtml(b.rating)}</p><p class="muted small">Official Food Standards Agency rating${b.rating.date ? ` from ${esc(b.rating.date)}` : ""}. It's about hygiene, not a customer review. <a href="https://ratings.food.gov.uk/" target="_blank" rel="noopener">Check the latest</a></p></div>` : ""}
          ${b.hiring ? `<div class="card pad hire-card"><h2>Hiring</h2><p>${esc(b.name)} is looking for people. HBI's matching is on the way.</p><a href="#/work" class="link-arrow">Find out more →</a></div>` : ""}
          <div class="card pad"><h2>Is this your business?</h2><p class="muted small">Claim it for free to add photos, a video welcome and your own contact details.</p><a href="${claim}" class="link-arrow">Claim or update →</a><br><a href="#/my-shop/${encodeURIComponent(b.id)}" class="link-arrow">Try your photos in the 3D shop →</a></div>
        </aside>
      </section>
      <section class="one-id">
        <div class="wrap">
          <h2>One business, everywhere on Hobble</h2>
          <p class="lede">${b.member ? `${esc(b.name)} has one record.` : `${esc(b.name)} has one Hobble ID, <b>${esc(b.id)}</b>.`} This page, the 3D street, the QR card and the visibility check all read from it.</p>
          <div class="id-grid">
            <div class="id-tile"><h3>${icon("search")} Business Index</h3><p>This page. It's how people find ${esc(b.name)} by name, type or area.</p><button class="link-arrow" type="button" data-share>Share this page</button></div>
            <div class="id-tile"><h3>${icon("street")} Hobble VR</h3><p>${b.address ? "Stand outside in 3D, next to the neighbours." : "Stand outside in 3D on the Hobble High Street."}${market ? ` ${esc(market[0])} market is ${market[4] < 950 ? "close by" : (market[4] / 1609).toFixed(1) + " miles away"}.` : ""}</p><a class="link-arrow" href="#/street/${esc(b.id)}">Visit in 3D</a> ${market ? `<a class="link-arrow" href="https://hobble.world/${market[1]}" target="_blank" rel="noopener">Walk ${esc(market[0])}</a>` : ""}</div>
            <div class="id-tile" data-tap><h3>${icon("tap")} Hobble Tap</h3><p>Put this page on a sticker or a counter card. Customers tap or scan to open it.</p>${b.local ? `<p class="small">Your QR card is ready once your profile is saved online.</p>` : `<button class="link-arrow" type="button" data-qr="${esc(SITE + b.hash)}" data-qr-name="${esc(b.name)}">Show the QR card</button>`} <a class="link-arrow" href="https://hobbletap.com/#sticker" target="_blank" rel="noopener">Get a free sticker</a></div>
            <div class="id-tile"><h3>${icon("eye")} Hobble Visibility</h3><p><b>${have} of ${facts.length}</b> details that help search engines and AI find ${esc(b.name)}.</p><details><summary>See what's missing</summary><ul class="facts">${facts.map(([t, ok]) => `<li class="${ok ? "ok" : ""}">${ok ? icon("check") : `<span class="dash" aria-hidden="true"></span>`} ${t}${ok ? "" : `<span class="sr"> (missing)</span>`}</li>`).join("")}</ul></details><a class="link-arrow" href="https://hobble-visibility.vercel.app/#check" target="_blank" rel="noopener">Check my visibility</a></div>
          </div>
        </div>
      </section>
      ${b.lat ? `<section class="wrap section" data-near hidden><div class="section-head"><h2>Next door and nearby</h2></div><div class="grid" data-near-grid></div></section>` : ""}
      ${b.listing ? `<p class="wrap muted small">${b.listing.source === "OpenStreetMap" ? `Listing from OpenStreetMap${b.listing.checked ? `, last checked by a volunteer in ${new Date(b.listing.checked).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}` : ""}. It may be out of date. ${OSM}` : `Listing based on Food Standards Agency open data (Open Government Licence v3.0), updated ${esc(b.listing.source_extract_date || "")}.${b.listing.contact_source ? ` Contact details from OpenStreetMap. ${OSM}` : ""}`}</p>` : ""}`;
  }

  /* Everything that can wait until the page is showing. */
  /* The owner's own pictures: the front, the inside, then what they sell. */
  async function showPhotos(id, name) {
    const seen = S.looks(id), got = await S.shopInfo(id).catch(() => null), box = main.querySelector("[data-photos]"); if (!box) return;
    const list = [seen.front && { src: seen.front, title: "From the street" }, seen.inside && { src: seen.inside, title: "Inside" }, ...((got && got.stock) || [])].filter(Boolean); if (!list.length) return;
    box.querySelector(".blank, .photos").outerHTML = `<div class="photos shots">${list.map((p) => `<figure><img src="${esc(p.src)}" alt="${esc(`${name}: ${p.title || "photo"}`)}" loading="lazy"><figcaption>${esc(p.title || "")}${p.price ? ` <b>${esc(p.price)}</b>` : ""}</figcaption></figure>`).join("")}</div><p class="muted small">${seen.mine ? "Only you can see these. They're on this device and nothing has been uploaded." : "Photos added by the business."}${seen.front ? "" : " The shopfront above is an illustration."}</p>`;
  }
  async function afterProfile(l, m) {
    showPhotos(l ? l.hobble_id : m.slug, (l || m).name);
    bind(); fronts(); reveal();
    const ld = document.createElement("script"); ld.type = "application/ld+json"; ld.id = "ld";
    const d = { "@context": "https://schema.org", "@type": l ? (/pub/i.test(l.subcategory) ? "BarOrPub" : /hotel/i.test(l.subcategory) ? "LodgingBusiness" : /restaurant|takeaway/i.test(l.subcategory) ? "FoodEstablishment" : ({ health: "HealthAndBeautyBusiness", professional: "ProfessionalService", automotive: "AutomotiveBusiness", trades: "LocalBusiness", leisure: "EntertainmentBusiness", general: "LocalBusiness" }[l.category] || "Store")) : "LocalBusiness", name: (l || m).name, url: SITE + (l ? `#/l/${l.hobble_id}` : `#/b/${m.slug}`) };
    if (l) { d.identifier = l.hobble_id; d.address = { "@type": "PostalAddress", streetAddress: l.address, postalCode: l.postcode || undefined, addressRegion: l.region || undefined, addressCountry: "GB" }; if (l.lat) d.geo = { "@type": "GeoCoordinates", latitude: l.lat, longitude: l.lng }; }
    else { if (m.email) d.email = m.email; if (m.phone) d.telephone = m.phone; if (m.website) d.sameAs = safeUrl(m.website); }
    if (!(m && m.sample)) { document.getElementById("ld")?.remove(); ld.textContent = JSON.stringify(d); document.head.append(ld); }
    if (m && m.tap) S.tapProfile(m.tap).then(showTap).catch(() => {});
    const sec = main.querySelector("[data-near]");
    if (l && sec && l.lat) {
      try {
        const rows = await S.neighbours(l);
        const nearby = rows.filter((r) => r.hobble_id !== l.hobble_id && (!l.lat || r.lat)).sort((x, y) => metres(x.lat, x.lng, l.lat, l.lng) - metres(y.lat, y.lng, l.lat, l.lng)).slice(0, 3);
        if (!nearby.length || !sec.isConnected) return;
        sec.querySelector("[data-near-grid]").innerHTML = nearby.map(listingCard).join(""); sec.hidden = false; fronts(); loadRatings(sec); reveal();
      } catch (e) { /* the page is complete without neighbours */ }
    }
  }
  /* A linked Hobble Tap page brings its own photo, buttons and links with it. */
  function showTap(t) {
    const tile = main.querySelector("[data-tap]"); if (!t || !tile) return;
    const links = [...(t.buttons || []), ...(t.social_links || []).map((s) => ({ label: s.platform, url: s.url }))].map((s) => [s.label, safeUrl(s.url)]).filter((s) => s[1]);
    tile.querySelector("p").textContent = "This business has a Hobble Tap page. Its links and photos are shown here too.";
    if (links.length) main.querySelector("[data-contact]").insertAdjacentHTML("beforeend", `<ul class="contact">${links.map(([a, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${icon("link")} ${esc(a)}</a></li>`).join("")}</ul>`);
    const pic = [t.logo_url, t.avatar_url].map(safeUrl).filter(Boolean);
    if (pic.length) main.querySelector("[data-photos] .blank").outerHTML = `<div class="photos">${pic.map((u) => `<img src="${esc(u)}" alt="${esc(t.company_name || t.display_name || "")}" loading="lazy">`).join("")}</div>`;
  }
  async function showQr(url, name) {
    const dlg = document.getElementById("qr");
    if (!window.qrcode) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "assets/vendor/qrcode.js"; s.onload = ok; s.onerror = no; document.head.append(s); });
    const q = window.qrcode(0, "M"); q.addData(url); q.make();
    dlg.querySelector("[data-qr-img]").innerHTML = q.createSvgTag({ cellSize: 6, margin: 12, scalable: true }); dlg.querySelector("[data-qr-title]").textContent = name;
    dlg.querySelector("[data-qr-copy]").onclick = async () => { try { await navigator.clipboard.writeText(url); toast("Link copied"); } catch (e) { toast(url); } };
    dlg.showModal();
  }

  function join(params) {
    const opts = S.categories().map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
    return `
      <section class="page-head">
        <div class="wrap">
          <p class="eyebrow">List your business</p>
          <h1>Get on the index</h1>
          <p class="lede">Shops, trades, artists, independents — registered company or not, you belong here. Take a photo of your business card, or fill in the form yourself.</p>
        </div>
      </section>
      <section class="wrap section join">
        <form class="card pad form" data-join data-claim="${esc(params.get("claim") || "")}" novalidate>
          ${window.HBICard.html()}
          <p class="note" data-claim-note hidden></p>
          <div class="field"><label for="f-name">Business name *</label><input id="f-name" name="name" required maxlength="80" /></div>
          <div class="row">
            <div class="field"><label for="f-cat">Category *</label><select id="f-cat" name="category" required><option value="">Choose…</option>${opts}</select></div>
            <div class="field"><label for="f-area">Location / service area *</label><input id="f-area" name="area" required maxlength="80" placeholder="e.g. Chelsea, London" /></div>
          </div>
          <div class="field"><label for="f-tag">One-line tagline</label><input id="f-tag" name="tagline" maxlength="90" placeholder="What you're about in a sentence" /></div>
          <div class="field"><label for="f-about">About your business</label><textarea id="f-about" name="about" rows="4" maxlength="500"></textarea></div>
          <div class="field"><label for="f-services">Products & services</label><input id="f-services" name="services" placeholder="Separate with commas" /></div>
          <div class="row">
            <div class="field"><label for="f-email">Email *</label><input id="f-email" name="email" type="email" maxlength="200" autocomplete="email" aria-describedby="f-email-h" required /><small id="f-email-h" class="muted">Private. Only Hobble sees this.</small></div>
            <div class="field"><label for="f-phone">Phone</label><input id="f-phone" name="phone" type="tel" maxlength="30" autocomplete="tel" aria-describedby="f-phone-h" /><small id="f-phone-h" class="muted">Shown on your page.</small></div>
          </div>
          <div class="field"><label for="f-web">Website</label><input id="f-web" name="website" maxlength="190" placeholder="yourbusiness.co.uk" /></div>
          <div class="field"><label for="f-soc">Social links</label><input id="f-soc" name="socials" maxlength="400" placeholder="instagram.com/you, tiktok.com/@you" /></div>
          <div class="field"><label for="f-tap">Hobble Tap page</label><input id="f-tap" name="tap" placeholder="The name at the end of your hobbletap.com link" /></div>
          <label class="toggle"><input type="checkbox" name="hiring" /> We're hiring</label>
          <label class="toggle"><input type="checkbox" name="declared" /> I own or work for this business and can list it *</label>
          <div class="hp" aria-hidden="true"><label>Leave this empty<input name="company_url" tabindex="-1" autocomplete="off" /></label></div>
          <p class="form-error" data-error role="alert"></p>
          <button class="btn btn-accent btn-block" type="submit">Send my listing</button>
          <p class="muted small">We check each listing before it goes public. Everything except your email will then show on your page. <a href="#/privacy">How we use your details, and how to change or delete them</a>.</p>
        </form>
        <div class="preview-wrap">
          <p class="eyebrow">Live preview</p>
          <div data-preview></div>
          <div class="card pad addon">
            <h3>Need more than a listing?</h3>
            <p class="small muted">No logo yet? Creative Side Media can make one. Need uniforms or merch? Try Creator. Want a tap-to-share card? Hobble Tap has you covered.</p>
          </div>
        </div>
      </section>`;
  }

  function pricing() {
    return `
      <section class="page-head">
        <div class="wrap">
          <p class="eyebrow">Pricing</p>
          <h1>Free to search. Free to join.</h1>
          <p class="lede">Everything on HBI is free today. Paid plans are coming for businesses that want more.</p>
        </div>
      </section>
      <section class="wrap section">
        <div class="card pad plan-now">
          <h2>Free, and ready now</h2>
          <ul class="ticks"><li>Your own page with your story, services and contact details</li><li>A 3D shop people can walk into</li><li>Up to 16 photos with names and prices</li><li>A video welcome from you or your team</li><li>A QR card that opens your page</li></ul>
          <a href="#/join" class="btn btn-accent">List your business</a>
        </div>
        <div class="section-head"><h2>Paid plans, coming soon</h2></div>
        <p class="muted">You can't buy these yet. Prices and features may change before they launch.</p>
        <div class="plans">
          ${S.plans().map((p) => `
            <div class="card plan reveal">
              <h3>${esc(p.name)}</h3>
              <p class="muted">${esc(p.summary)}</p>
              <p class="price">£${p.price}</p>
              <ul class="ticks">${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
              <a href="mailto:globalhobble@gmail.com?subject=${encodeURIComponent(`HBI ${p.name} plan`)}&amp;body=${encodeURIComponent("Please tell me when this plan is ready. My business is: ")}" class="btn btn-ghost btn-block">Tell me when it's ready</a>
            </div>`).join("")}
        </div>
      </section>`;
  }

  function work() {
    return `
      <section class="page-head">
        <div class="wrap">
          <p class="eyebrow">Coming soon · HBI Work</p>
          <h1>Hiring, without the CV pile</h1>
          <p class="lede">A separate module that will connect businesses that need staff with people looking for work.</p>
        </div>
      </section>
      <section class="wrap section">
        <div class="steps">
          <div class="card pad reveal"><span class="step-n">1</span><h3>Say you're looking</h3><p>Upload your CV once and switch “open to work” on or off in your settings.</p></div>
          <div class="card pad reveal"><span class="step-n">2</span><h3>Say you're hiring</h3><p>Businesses flag that they're hiring and what they need — right on their profile.</p></div>
          <div class="card pad reveal"><span class="step-n">3</span><h3>Get matched</h3><p>AI reviews CVs against what each business needs and suggests real matches, instead of forwarding every CV.</p></div>
        </div>
        <div class="center"><a class="btn btn-accent" href="#/search?hiring=1">See who's hiring now</a></div>
      </section>`;
  }

  /* DRAFT. Waiting for the full postal address and the ICO registration. Somebody qualified should check it before it goes live. */
  function privacy() {
    return `
      <section class="page-head"><div class="wrap"><h1>Privacy</h1><p class="lede">What we collect, why, and how to change or delete it.</p></div></section>
      <section class="wrap section"><div class="prose card pad">
        <p class="note"><b>Draft.</b> Not live yet. The parts in [brackets] still need filling in, and this needs checking by someone qualified.</p>
        <h2>Who we are</h2>
        <p>Hobble Business Index is run by Keniata Forde, trading as Global Hobble (<a href="https://globalhobble.com" target="_blank" rel="noopener">globalhobble.com</a>), [number] Edith Yard, London [full postcode]. Email <a href="mailto:globalhobble@gmail.com">globalhobble@gmail.com</a>. ICO registration: [Global Hobble's own number].</p>
        <h2>If you list a business</h2>
        <p>We keep what you type into the form: business name, type, location, description, services, email, phone, website and social links. If you add them, we also keep photos of your shop and stock, your prices and your welcome video.</p>
        <p>If you take a photo of a business card, it's read on your own device. The photo isn't uploaded or kept. Only the details you send in the form reach us. If someone from Hobble fills in the form for you, the same rules apply.</p>
        <ul><li><b>Public:</b> everything except your email address, once we've approved your listing.</li><li><b>Private:</b> your email. We use it to run your listing and to contact you about it. We don't sell it.</li></ul>
        <p>Our reason in law for using it is that we need it to provide the listing you asked for. For businesses listed from public records, it's our legitimate interest in running a useful local directory. We keep it while your listing is live and for 12 months afterwards.</p>
        <p>We shrink photos on your phone before they're uploaded, which also removes the location hidden inside them. Only film people who have agreed to be seen.</p>
        <h2>If your business is already listed</h2>
        <p>We use public records: food hygiene ratings from the Food Standards Agency, and shops and contact details from OpenStreetMap. To correct or remove a listing, email us its name and address.</p>
        <h2>If you're just looking</h2>
        <p>You don't need an account. We don't use advertising or tracking cookies. Your browser remembers a few choices on your own device: text or 3D view, businesses you've saved, and your private shop link if you have one.</p>
        <p>If you tap “Use my location”, your position goes to postcodes.io, a free service, to find your postcode. We don't keep it.</p>
        <h2>Who helps us run the site</h2>
        <ul><li>Supabase stores the listings, photos and videos, in Germany.</li><li>Vercel delivers the website.</li><li>Resend sends us an email when you sign up.</li><li>Google Fonts and OpenStreetMap supply lettering and maps, so they see your internet address when a page loads.</li></ul>
        <p>Some of these are US companies. [Confirm how personal data sent outside the UK is protected.]</p>
        <h2>Your rights</h2>
        <p>You can ask to see, correct, move or delete your details, or object to how we use them. Email us and we'll reply within one month. If you're not happy, you can complain to the <a href="https://ico.org.uk/make-a-complaint/" target="_blank" rel="noopener">Information Commissioner's Office</a>.</p>
        <p class="muted small">Last updated 29 December 2026.</p>
      </div></section>`;
  }

  function notFound() {
    return `<section class="wrap section empty"><h1>Not on the index</h1><p>We couldn't find that page.</p><a class="btn btn-accent" href="#/">Back home</a></section>`;
  }

  /* ---------- router ---------- */
  function render() {
    const { parts, params } = parseHash();
    const [p0, p1] = parts;
    let html; known.clear(); document.getElementById("ld")?.remove(); document.title = "Hobble Business Index — find local businesses, makers & traders";
    if (!p0) html = home();
    else if (p0 === "search") html = search(params);
    else if (p0 === "b" && p1) html = profile(decodeURIComponent(p1).replace(/^paperless-society$/, "hobble-tap"));
    else if (p0 === "l" && p1) html = listingPage(decodeURIComponent(p1));
    else if (p0 === "street" && p1) html = /^HBI-/i.test(p1) ? listingPage(decodeURIComponent(p1)) : profile(decodeURIComponent(p1)); /* the text version of a 3D address */
    else if (p0 === "my-shop") html = window.HBIMyShop.page(p1 ? decodeURIComponent(p1) : "", !p1);
    else if (p0 === "join") html = join(params);
    else if (p0 === "pricing") html = pricing();
    else if (p0 === "work") html = work();
    else if (p0 === "privacy") html = privacy();
    else if (p0 === "admin") html = window.HBIAdmin.page();
    else html = notFound();

    main.innerHTML = html;
    document.querySelectorAll(".nav a").forEach((a) =>
      a.classList.toggle("active", a.getAttribute("href") === `#/${p0 || ""}`));
    closeMenu();
    window.scrollTo({ top: 0, behavior: "auto" });
    if (p0) main.focus({ preventScroll: true });
    if (!["b", "l", "street"].includes(p0) || !main.querySelector(".pro-hero, [data-listing]")) bind();
    fronts();
    if (p0 === "admin") window.HBIAdmin.bind(main, params);
    if (p0 === "my-shop") window.HBIMyShop.bind(main, params);
    const feat = main.querySelector("[data-featured]"); if (feat) loadRatings(feat);
    reveal();
  }
  function fronts() { main.querySelectorAll("canvas[data-key]").forEach((el) => { const b = known.get(el.dataset.key); el.removeAttribute("data-key"); if (b) window.HBIFront.mount(el, b); }); }

  /* ---------- behaviour ---------- */
  function bind() {
    const sf = main.querySelector("[data-search]");
    if (sf) sf.addEventListener("submit", (e) => {
      e.preventDefault();
      const p = new URLSearchParams();
      const { q, place } = S.understand(sf.q.value, sf.place.value); if (q) p.set("q", q); if (place) p.set("place", place);
      if (sf.cat.value) p.set("cat", sf.cat.value);
      const h = main.querySelector("[data-hiring]"); if (h && h.checked) p.set("hiring", "1");
      location.hash = `#/search${p.toString() ? "?" + p : ""}`;
    });
    if (sf) bindSuggest(sf);
    main.querySelectorAll("[data-walk-street]").forEach((b) => b.addEventListener("click", () => document.querySelector("[data-view-toggle]").click()));
    const bs = main.querySelector("[data-back-street]");
    if (bs) bs.addEventListener("click", () => window.dispatchEvent(new CustomEvent("hbi:back")));
    const qr = main.querySelector("[data-qr]");
    if (qr) qr.addEventListener("click", () => showQr(qr.dataset.qr, qr.dataset.qrName).catch(() => toast("The QR card couldn't load. Please try again.")));

    const hiring = main.querySelector("[data-hiring]");
    if (hiring) hiring.addEventListener("change", () => sf.requestSubmit());

    const fb = main.querySelector("[data-follow]");
    if (fb) fb.addEventListener("click", () => {
      const on = S.toggleFollow(fb.dataset.follow);
      fb.textContent = on ? "Saved" : "Save";
      fb.setAttribute("aria-pressed", on);
      fb.classList.toggle("btn-accent", !on);
      fb.classList.toggle("btn-ghost", on);
      toast(on ? "Saved on this device" : "Removed");
    });

    main.querySelectorAll("[data-share]").forEach((sb) => sb.addEventListener("click", async () => {
      const data = { title: document.title, url: location.href };
      try {
        if (navigator.share) await navigator.share(data);
        else { await navigator.clipboard.writeText(location.href); toast("Link copied"); }
      } catch (e) { /* user cancelled */ }
    }));

    const jf = main.querySelector("[data-join]");
    if (jf) bindJoin(jf);

    const dir = main.querySelector("[data-directory]");
    if (dir) {
      loadDirectory(dir);
      dir.querySelector("[data-dir-more]").addEventListener("click", () => loadDirectory(dir, true));
    }
  }

  /* Suggestions while typing: kinds of business, members, then the live directory. */
  function bindSuggest(sf) {
    const box = sf.querySelector(".suggest"), q = sf.q; let items = [], at = -1, timer, run = 0;
    const close = () => { box.hidden = true; at = -1; q.setAttribute("aria-expanded", "false"); q.removeAttribute("aria-activedescendant"); };
    const show = () => { box.innerHTML = items.map((s, i) => `<li role="option" id="sg-${i}" aria-selected="false" data-i="${i}">${icon(s.icon)}<span><b>${esc(s.text)}</b>${s.sub ? `<small>${esc(s.sub)}</small>` : ""}</span></li>`).join(""); box.hidden = !items.length; at = -1; q.setAttribute("aria-expanded", String(!!items.length)); };
    const go = (i) => { close(); location.hash = items[i].href; };
    q.addEventListener("input", () => {
      clearTimeout(timer); const my = ++run, raw = q.value.trim(); if (raw.length < 2) { items = []; return close(); }
      const u = S.understand(raw, sf.place.value), t = u.q.toLowerCase(), suffix = u.place ? `&place=${encodeURIComponent(u.place)}` : "";
      const cats = t ? S.categories().filter((c) => `${c.name} ${c.blurb}`.toLowerCase().includes(t)).slice(0, 2).map((c) => ({ icon: c.id, text: c.name, sub: c.blurb, href: `#/search?cat=${c.id}${suffix}` })) : [];
      const mem = u.place || !t ? [] : S.search({ q: t }).slice(0, 3).map((b) => ({ icon: b.category, text: b.name, sub: [b.type, b.area].filter(Boolean).join(" · "), href: `#/b/${b.slug}` }));
      items = [...cats, ...mem]; show();
      timer = setTimeout(async () => { if (!t && !u.place) return; try { const { rows } = await S.searchDirectory({ q: u.q, place: u.place, limit: 5 }); if (my !== run || document.activeElement !== q || !q.isConnected) return; items = [...cats, ...mem, ...rows.map((l) => ({ icon: "pin", text: l.name, sub: `${l.subcategory} · ${place(l)}`, href: `#/l/${l.hobble_id}` }))]; show(); } catch (e) { /* suggestions are optional */ } }, 260);
    });
    q.addEventListener("keydown", (e) => {
      if (box.hidden) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); at = (at + (e.key === "ArrowDown" ? 1 : items.length - (at < 0 ? 0 : 1))) % items.length; [...box.children].forEach((c, i) => c.setAttribute("aria-selected", String(i === at))); q.setAttribute("aria-activedescendant", `sg-${at}`); box.children[at].scrollIntoView({ block: "nearest" }); }
      else if (e.key === "Enter" && at >= 0) { e.preventDefault(); go(at); } else if (e.key === "Escape") close();
    });
    box.addEventListener("pointerdown", (e) => e.preventDefault());
    box.addEventListener("click", (e) => { const li = e.target.closest("[data-i]"); if (li) go(+li.dataset.i); });
    q.addEventListener("blur", close); sf.addEventListener("submit", () => { run++; close(); });
    sf.querySelector("[data-here]").addEventListener("click", () => {
      if (!navigator.geolocation) return toast("This device can't share its location.");
      toast("Finding your postcode…");
      navigator.geolocation.getCurrentPosition(async (p) => {
        try { const r = await (await fetch(`https://api.postcodes.io/postcodes?lon=${p.coords.longitude.toFixed(4)}&lat=${p.coords.latitude.toFixed(4)}&limit=1&radius=2000`)).json(); const pc = r.result && r.result[0].outcode; if (!pc) throw 0; sf.place.value = pc; sf.requestSubmit(); }
        catch (e) { toast("We couldn't match that to a UK postcode. Type your area instead."); }
      }, () => toast("Location is off. Type your area or postcode instead."), { timeout: 9000, maximumAge: 300000 });
    });
  }

  function formData(f) {
    return {
      name: f.name.value.trim(),
      category: f.category.value,
      area: f.area.value.trim(),
      tagline: f.tagline.value.trim(),
      about: f.about.value.trim(),
      services: f.services.value.split(",").map((s) => s.trim()).filter(Boolean),
      email: f.email.value.trim(),
      phone: f.phone.value.trim(),
      website: f.website.value.trim(),
      socials: f.socials.value.trim(),
      tap: f.tap.value.trim().replace(/^.*\//, "").toLowerCase(),
      claims: f.dataset.claim || "", declared: f.declared.checked,
      hiring: f.hiring.checked,
      type: (S.category(f.category.value) || {}).name || ""
    };
  }

  function bindJoin(f) {
    const preview = main.querySelector("[data-preview]");
    const err = main.querySelector("[data-error]");
    const update = () => {
      const d = formData(f);
      preview.innerHTML = card({ ...d, name: d.name || "Your business", area: d.area || "Your area",
        tagline: d.tagline || "Your tagline goes here", slug: "#" }).replace('href="#/b/#"', 'href="#/join" tabindex="-1"');
      preview.querySelector(".reveal")?.classList.add("in"); fronts();
    };
    f.addEventListener("input", update);
    update(); window.HBICard.bind(main, f);
    if (f.dataset.claim) S.getListing(f.dataset.claim).then((l) => {
      if (!l || !f.isConnected) return;
      f.name.value = l.name; f.area.value = [l.source === "OpenStreetMap" ? l.address : l.local_authority, l.postcode || l.area_code].filter(Boolean).join(", "); if (l.phone) f.phone.value = l.phone; if (l.website) f.website.value = l.website; f.category.value = l.source === "OpenStreetMap" ? l.category : /hotel/i.test(l.category) ? "leisure" : /shop/i.test(l.category) ? "shops" : "food";
      const n = main.querySelector("[data-claim-note]"); n.hidden = false; n.textContent = `Claiming ${l.name} (${l.hobble_id}). We've filled in what we already know.`; update();
    }).catch(() => {});

    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const d = formData(f), btn = f.querySelector("[type=submit]");
      if (btn.disabled) return;
      const missing = [];
      if (!d.name) missing.push("business name");
      if (!d.category) missing.push("category");
      if (!d.area) missing.push("location");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) missing.push("a valid email");
      if (!d.declared) missing.push("a tick to confirm you can list this business");
      if (d.website && !safeUrl(d.website)) missing.push("a website address that works");
      if (missing.length) {
        err.textContent = `Please add ${missing.join(", ")}.`;
        return;
      }
      err.textContent = "";
      if (f.company_url.value) return; /* only a robot fills this in */
      btn.disabled = true; btn.textContent = "Sending…";
      try {
        const ref = await S.signUp({ ...d, website: d.website ? safeUrl(d.website) : "" });
        if (!f.isConnected) return;
        main.innerHTML = `<section class="wrap section"><div class="sent card" tabindex="-1"><span class="sent-tick">${icon("check")}</span><h2>Thanks, we've got ${esc(d.name)}</h2><p>We'll check it and put it on the index. ${d.claims ? "Because you're claiming an existing listing, we may contact you first to confirm it's yours." : ""}</p><p>Your reference is <b>${esc(ref)}</b>.</p><a class="btn btn-accent" href="#/search">Explore the index</a></div></section>`;
        main.querySelector(".sent").focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: "auto" });
      } catch (ex) { err.textContent = ex.message; btn.disabled = false; btn.textContent = "Send my listing"; }
    });
  }

  /* Entrance: slide-up normally, gentle fade when reduced motion is on (handled in CSS). */
  function reveal() {
    const els = main.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach((el) => el.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -40px 0px" });
    els.forEach((el, i) => { el.style.setProperty("--d", `${Math.min(i % 6, 5) * 60}ms`); io.observe(el); });
  }

  /* mobile menu */
  const menuBtn = document.querySelector("[data-menu]");
  const nav = document.getElementById("nav");
  function closeMenu() { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }
  menuBtn.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(open));
  });

  document.querySelector("[data-year]").textContent = new Date().getFullYear();
  window.addEventListener("hashchange", render);
  render();
  /* Approved sign-ups arrive a moment later. Redraw only pages that show them, never a form. */
  S.loadMembers().then((n) => { const { parts, params } = parseHash(), p = parts[0]; if (n && (["b", "l", "street"].includes(p) || (p === "search" && !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)))) render(); }).catch(() => {});
})();
