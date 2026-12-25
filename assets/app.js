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
  function logo(b, size = "") {
    return `<span class="logo ${size}" style="--h:${hue(b.name)}" aria-hidden="true">${esc(initials(b.name))}</span>`;
  }

  function card(b) {
    const cat = S.category(b.category);
    return `
      <article class="card biz-card reveal">
        <a class="card-link" href="#/b/${esc(b.slug)}" aria-label="View ${esc(b.name)}"></a>
        <div class="biz-top">
          ${logo(b)}
          <div>
            <h3>${esc(b.name)}</h3>
            <p class="muted small">${esc([cat && cat.name, b.area].filter(Boolean).join(" · "))}</p>
          </div>
        </div>
        <p class="biz-tag">${esc(b.tagline || "")}</p>
        <div class="badges">
          ${b.hiring ? `<span class="badge badge-hire">Hiring</span>` : ""}
          ${b.sample ? `<span class="badge">Draft profile</span>` : ""}
          ${b.local ? `<span class="badge badge-new">New</span>` : ""}
        </div>
      </article>`;
  }

  function searchBar(q = "", cat = "", place = "") {
    const opts = S.categories().map((c) =>
      `<option value="${c.id}" ${c.id === cat ? "selected" : ""}>${esc(c.name)}</option>`).join("");
    return `
      <form class="searchbar" data-search role="search">
        <label class="sr" for="q">Search businesses</label>
        <input id="q" name="q" type="search" placeholder="Try “pizza”, “takeaway”, “café”…" value="${esc(q)}" autocomplete="off" />
        <label class="sr" for="place">Area or postcode</label>
        <input id="place" name="place" class="place" type="search" placeholder="Area or postcode, e.g. SW10" value="${esc(place)}" autocomplete="postal-code" />
        <label class="sr" for="cat">Category</label>
        <select id="cat" name="cat"><option value="">All categories</option>${opts}</select>
        <button class="btn btn-accent" type="submit">Search</button>
      </form>`;
  }

  /* ---------- views ---------- */
  function home() {
    const featured = S.all().slice(0, 6);
    return `
      <section class="hero">
        <img class="hero-art" src="assets/logo.webp" width="1536" height="582" alt="Business Index" />
        <div class="wrap">
          <p class="eyebrow">The index for independent business</p>
          <h1>Find the businesses <span class="hl">around you</span>.<br/>Get found by the people near you.</h1>
          <p class="lede">Shops, trades, food, beauty, artists and makers — searchable, discoverable and connected in one place. Starting local, built to grow across the UK and beyond.</p>
          ${searchBar()}
          <div class="chips" aria-label="Popular categories">
            ${S.categories().slice(0, 5).map((c) => `<a class="chip" href="#/search?cat=${c.id}">${c.icon} ${esc(c.name)}</a>`).join("")}
          </div>
        </div>
      </section>

      <section class="wrap section">
        <div class="section-head">
          <h2>On the index</h2>
          <a href="#/search" class="link-arrow">See everything →</a>
        </div>
        <div class="grid">${featured.map(card).join("")}</div>
      </section>

      <section class="band">
        <div class="wrap two-col">
          <div class="side reveal">
            <p class="eyebrow">For the public</p>
            <h2>Discover what's on your doorstep</h2>
            <ul class="ticks">
              <li>Search by name or category</li>
              <li>Find independent businesses you didn't know existed</li>
              <li>Follow businesses for updates, offers and events</li>
              <li>Contact, book or visit directly</li>
            </ul>
            <a href="#/search" class="btn btn-ghost">Start exploring</a>
          </div>
          <div class="side reveal">
            <p class="eyebrow">For businesses</p>
            <h2>More than a phone number in a list</h2>
            <ul class="ticks">
              <li>Your profile: logo, story, services and service areas</li>
              <li>Share photos, videos, updates and promotions</li>
              <li>Link to bookings, enquiries and your shop</li>
              <li>Connect with other local businesses</li>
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
              <span class="cat-icon" aria-hidden="true">${c.icon}</span>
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

  const DIRECTORY_CATS = ["", "food", "shops", "leisure"];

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
          <h1>${c ? `${c.icon} ${esc(c.name)}` : "Explore the index"}</h1>
          ${searchBar(q, cat, place)}
          <label class="toggle"><input type="checkbox" data-hiring ${hiring ? "checked" : ""}/> Only show businesses that are hiring</label>
        </div>
      </section>
      ${results.length ? `
      <section class="wrap section">
        <div class="section-head"><h2>HBI members</h2></div>
        <div class="grid">${results.map(card).join("")}</div>
      </section>` : ""}
      ${showDirectory ? `
      <section class="wrap section" data-directory data-q="${esc(q)}" data-place="${esc(place)}" data-cat="${esc(cat)}">
        <div class="section-head"><h2>Across the UK</h2></div>
        <p class="muted" aria-live="polite" data-dir-count>Searching…</p>
        <div class="grid" data-dir-grid></div>
        <div class="center"><button class="btn btn-ghost" data-dir-more hidden>Show more</button></div>
      </section>` : ""}
      ${!results.length && !showDirectory ? `
      <section class="wrap section">
        <div class="empty"><h3>Search for something</h3><p>Type what you're after and an area or postcode, like “pizza” in “SW10”.</p></div>
      </section>` : ""}`;
  }

  function listingCard(l) {
    return `
      <article class="card biz-card reveal">
        <a class="card-link" href="#/l/${esc(l.hobble_id)}" aria-label="View ${esc(l.name)}"></a>
        <div class="biz-top">
          ${logo(l)}
          <div>
            <h3>${esc(l.name)}</h3>
            <p class="muted small">${esc(l.subcategory)} · ${esc(l.local_authority)}</p>
          </div>
        </div>
        <p class="biz-tag">${esc(l.address.replace(/,\s*LONDON$/i, ""))}, ${esc(l.postcode || "")}</p>
        <div class="badges">${l.claimed ? `<span class="badge badge-hire">Verified by owner</span>` : `<span class="badge">Unclaimed</span>`}</div>
      </article>`;
  }

  async function loadDirectory(sec, append = false) {
    const grid = sec.querySelector("[data-dir-grid]");
    const count = sec.querySelector("[data-dir-count]");
    const more = sec.querySelector("[data-dir-more]");
    const offset = append ? grid.children.length : 0;
    try {
      let { rows, total } = await S.searchDirectory({ q: sec.dataset.q, place: sec.dataset.place, cat: sec.dataset.cat, offset });
      if (!sec.isConnected) return;
      grid.insertAdjacentHTML("beforeend", rows.map(listingCard).join(""));
      count.textContent = total > 2000
        ? "2,000+ places found. Add an area or postcode to narrow it down."
        : total
          ? `${total.toLocaleString("en-GB")} ${total === 1 ? "place" : "places"} found`
          : "Nothing found. Try another word or a wider area.";
      if (total > 2000) total = 2000;
      more.hidden = grid.children.length >= total;
      reveal();
    } catch (e) {
      count.textContent = "The directory couldn't load just now. Please try again.";
    }
  }

  function listingPage(id) {
    setTimeout(async () => {
      const box = main.querySelector("[data-listing]");
      if (!box) return;
      let l = null;
      try { l = await S.getListing(id); } catch (e) { /* shown below */ }
      if (!box.isConnected) return;
      if (!l) { box.innerHTML = `<div class="empty"><h1>Not on the index</h1><p>We couldn't find that business.</p><a class="btn btn-accent" href="#/search">Back to search</a></div>`; return; }
      document.title = `${l.name}, ${l.postcode || l.local_authority} | Hobble Business Index`;
      const map = l.lat ? `https://www.openstreetmap.org/?mlat=${l.lat}&mlon=${l.lng}#map=18/${l.lat}/${l.lng}` : "";
      box.innerHTML = `
        <div class="profile-head">
          ${logo(l, "logo-lg")}
          <div>
            <p class="eyebrow"><a href="#/search?place=${encodeURIComponent(l.local_authority)}">${esc(l.local_authority)}</a></p>
            <h1>${esc(l.name)}</h1>
            <p class="lede">${esc(l.subcategory)}</p>
          </div>
        </div>
        <div class="card pad">
          <p><b>Address</b><br/>${esc(l.address.replace(/,\s*LONDON$/i, ""))}${l.postcode ? `, ${esc(l.postcode)}` : ""}</p>
          ${map ? `<p><a class="link-arrow" href="${map}" target="_blank" rel="noopener">See it on the map →</a></p>` : ""}
          <p class="muted small">Hobble ID ${esc(l.hobble_id)}</p>
        </div>
        ${l.claimed ? "" : `
        <div class="promo reveal">
          <div>
            <p class="eyebrow">Is this your business?</p>
            <h2>Claim it for free</h2>
            <p>Add your photos, opening hours, menu, website and offers, and choose how you appear in Hobble World.</p>
          </div>
          <a class="btn btn-light" href="#/join?claim=${encodeURIComponent(l.hobble_id)}">Claim this listing</a>
        </div>`}
        <p class="muted small">Listing based on Food Standards Agency open data (Open Government Licence v3.0), updated ${esc(l.source_extract_date || "")}.</p>`;
      reveal();
    });
    return `<section class="wrap section" data-listing><p class="muted">Loading…</p></section>`;
  }

  function profile(slug) {
    const b = S.get(slug);
    if (!b) return notFound();
    const cat = S.category(b.category);
    const site = safeUrl(b.website);
    const following = S.isFollowing(b.slug);
    const socials = (b.socials || "").split(/[\s,]+/).map(safeUrl).filter(Boolean);
    const hasContact = site || b.email || b.phone || socials.length;
    return `
      <section class="profile-hero" style="--h:${hue(b.name)}">
        <div class="wrap profile-top">
          ${logo(b, "logo-lg")}
          <div class="profile-id">
            <p class="eyebrow"><a href="#/search?cat=${esc(b.category)}">${esc(cat ? cat.name : "")}</a></p>
            <h1>${esc(b.name)}</h1>
            <p class="lede">${esc(b.tagline || "")}</p>
            <p class="muted">${esc(b.type || "")}${b.area ? ` · 📍 ${esc(b.area)}` : ""}</p>
            <div class="badges">
              ${b.hiring ? `<span class="badge badge-hire">Hiring now</span>` : ""}
              ${b.sample ? `<span class="badge">Draft profile</span>` : ""}
            </div>
          </div>
          <div class="profile-actions">
            <button class="btn ${following ? "btn-ghost" : "btn-accent"}" data-follow="${esc(b.slug)}" aria-pressed="${following}">${following ? "Following" : "Follow"}</button>
            <button class="btn btn-ghost" data-share>Share</button>
          </div>
        </div>
      </section>
      <section class="wrap section profile-body">
        <div class="stack">
          <div class="card pad"><h2>About</h2><p>${esc(b.about || "No description yet.")}</p></div>
          ${(b.services || []).length ? `<div class="card pad"><h2>Products & services</h2><ul class="pill-list">${b.services.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></div>` : ""}
          <div class="card pad"><h2>Updates & offers</h2><p class="muted">No updates yet. Follow ${esc(b.name)} to see news, events and promotions here.</p></div>
        </div>
        <aside class="stack">
          <div class="card pad">
            <h2>Get in touch</h2>
            ${hasContact ? `<ul class="contact">
              ${site ? `<li><a href="${esc(site)}" target="_blank" rel="noopener">🌐 Website</a></li>` : ""}
              ${b.email ? `<li><a href="mailto:${esc(b.email)}">✉️ ${esc(b.email)}</a></li>` : ""}
              ${b.phone ? `<li><a href="tel:${esc(String(b.phone).replace(/\s+/g, ""))}">📞 ${esc(b.phone)}</a></li>` : ""}
              ${socials.map((s) => `<li><a href="${esc(s)}" target="_blank" rel="noopener">🔗 ${esc(new URL(s).hostname.replace(/^www\./, ""))}</a></li>`).join("")}
            </ul>` : `<p class="muted">Contact details coming soon.</p>`}
          </div>
          ${b.hiring ? `<div class="card pad hire-card"><h2>Hiring</h2><p>${esc(b.name)} is looking for people. HBI's matching is on the way.</p><a href="#/work" class="link-arrow">Find out more →</a></div>` : ""}
          <div class="card pad"><h2>Is this your business?</h2><p class="muted small">Claim it to add photos, offers and your real contact details.</p><a href="#/join" class="link-arrow">Claim or update →</a></div>
        </aside>
      </section>`;
  }

  function join() {
    const opts = S.categories().map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
    return `
      <section class="page-head">
        <div class="wrap">
          <p class="eyebrow">List your business</p>
          <h1>Get on the index</h1>
          <p class="lede">Shops, trades, artists, independents — registered company or not, you belong here. Fill this in and watch your profile build as you type.</p>
        </div>
      </section>
      <section class="wrap section join">
        <form class="card pad form" data-join novalidate>
          <div class="field"><label for="f-name">Business name *</label><input id="f-name" name="name" required maxlength="80" /></div>
          <div class="row">
            <div class="field"><label for="f-cat">Category *</label><select id="f-cat" name="category" required><option value="">Choose…</option>${opts}</select></div>
            <div class="field"><label for="f-area">Location / service area *</label><input id="f-area" name="area" required maxlength="80" placeholder="e.g. Chelsea, London" /></div>
          </div>
          <div class="field"><label for="f-tag">One-line tagline</label><input id="f-tag" name="tagline" maxlength="90" placeholder="What you're about in a sentence" /></div>
          <div class="field"><label for="f-about">About your business</label><textarea id="f-about" name="about" rows="4" maxlength="800"></textarea></div>
          <div class="field"><label for="f-services">Products & services</label><input id="f-services" name="services" placeholder="Separate with commas" /></div>
          <div class="row">
            <div class="field"><label for="f-email">Email *</label><input id="f-email" name="email" type="email" required /></div>
            <div class="field"><label for="f-phone">Phone</label><input id="f-phone" name="phone" type="tel" /></div>
          </div>
          <div class="field"><label for="f-web">Website</label><input id="f-web" name="website" placeholder="yourbusiness.co.uk" /></div>
          <div class="field"><label for="f-soc">Social links</label><input id="f-soc" name="socials" placeholder="instagram.com/you, tiktok.com/@you" /></div>
          <label class="toggle"><input type="checkbox" name="hiring" /> We're hiring</label>
          <p class="form-error" data-error role="alert"></p>
          <button class="btn btn-accent btn-block" type="submit">Publish my profile</button>
          <p class="muted small">Early preview: your profile is saved on this device while HBI's database is being set up.</p>
        </form>
        <div class="preview-wrap">
          <p class="eyebrow">Live preview</p>
          <div data-preview></div>
          <div class="card pad addon">
            <h3>Need more than a listing?</h3>
            <p class="small muted">No logo yet? Creative Side Media can make one. Need uniforms or merch? Try Creator. Want a tap-to-share card? Paperless Society has you covered.</p>
          </div>
        </div>
      </section>`;
  }

  function pricing() {
    return `
      <section class="page-head">
        <div class="wrap">
          <p class="eyebrow">Pricing</p>
          <h1>Free to search. Paid to stand out.</h1>
          <p class="lede">Anyone can discover businesses on HBI for free. Businesses choose how visible they want to be.</p>
        </div>
      </section>
      <section class="wrap section">
        <div class="plans">
          ${S.plans().map((p) => `
            <div class="card plan ${p.featured ? "plan-featured" : ""} reveal">
              ${p.featured ? `<span class="badge badge-new">Most popular</span>` : ""}
              <h2>${esc(p.name)}</h2>
              <p class="muted">${esc(p.summary)}</p>
              <p class="price">£${p.price}</p>
              <ul class="ticks">${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
              <a href="#/join" class="btn ${p.featured ? "btn-accent" : "btn-ghost"} btn-block">Get started</a>
            </div>`).join("")}
        </div>
        <p class="muted small center">Indicative founding prices. Billing period and exact inclusions are being finalised.</p>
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

  function notFound() {
    return `<section class="wrap section empty"><h1>Not on the index</h1><p>We couldn't find that page.</p><a class="btn btn-accent" href="#/">Back home</a></section>`;
  }

  /* ---------- router ---------- */
  function render() {
    const { parts, params } = parseHash();
    const [p0, p1] = parts;
    let html;
    if (!p0) html = home();
    else if (p0 === "search") html = search(params);
    else if (p0 === "b" && p1) html = profile(decodeURIComponent(p1));
    else if (p0 === "l" && p1) html = listingPage(decodeURIComponent(p1));
    else if (p0 === "join") html = join();
    else if (p0 === "pricing") html = pricing();
    else if (p0 === "work") html = work();
    else html = notFound();

    main.innerHTML = html;
    document.querySelectorAll(".nav a").forEach((a) =>
      a.classList.toggle("active", a.getAttribute("href") === `#/${p0 || ""}`));
    closeMenu();
    window.scrollTo({ top: 0, behavior: "auto" });
    if (p0) main.focus({ preventScroll: true });
    bind();
    reveal();
  }

  /* ---------- behaviour ---------- */
  function bind() {
    const sf = main.querySelector("[data-search]");
    if (sf) sf.addEventListener("submit", (e) => {
      e.preventDefault();
      const p = new URLSearchParams();
      const q = sf.q.value.trim(); if (q) p.set("q", q);
      const place = sf.place.value.trim(); if (place) p.set("place", place);
      if (sf.cat.value) p.set("cat", sf.cat.value);
      const h = main.querySelector("[data-hiring]"); if (h && h.checked) p.set("hiring", "1");
      location.hash = `#/search${p.toString() ? "?" + p : ""}`;
    });
    const hiring = main.querySelector("[data-hiring]");
    if (hiring) hiring.addEventListener("change", () => sf.requestSubmit());

    const fb = main.querySelector("[data-follow]");
    if (fb) fb.addEventListener("click", () => {
      const on = S.toggleFollow(fb.dataset.follow);
      fb.textContent = on ? "Following" : "Follow";
      fb.setAttribute("aria-pressed", on);
      fb.classList.toggle("btn-accent", !on);
      fb.classList.toggle("btn-ghost", on);
      toast(on ? "Following — updates will appear on their profile" : "Unfollowed");
    });

    const sb = main.querySelector("[data-share]");
    if (sb) sb.addEventListener("click", async () => {
      const data = { title: document.title, url: location.href };
      try {
        if (navigator.share) await navigator.share(data);
        else { await navigator.clipboard.writeText(location.href); toast("Link copied"); }
      } catch (e) { /* user cancelled */ }
    });

    const jf = main.querySelector("[data-join]");
    if (jf) bindJoin(jf);

    const dir = main.querySelector("[data-directory]");
    if (dir) {
      loadDirectory(dir);
      dir.querySelector("[data-dir-more]").addEventListener("click", () => loadDirectory(dir, true));
    }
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
      preview.querySelector(".reveal")?.classList.add("in");
    };
    f.addEventListener("input", update);
    update();

    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const d = formData(f);
      const missing = [];
      if (!d.name) missing.push("business name");
      if (!d.category) missing.push("category");
      if (!d.area) missing.push("location");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) missing.push("a valid email");
      if (missing.length) {
        err.textContent = `Please add ${missing.join(", ")}.`;
        return;
      }
      err.textContent = "";
      const listing = S.addListing(d);
      toast("You're on the index!");
      location.hash = `#/b/${listing.slug}`;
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
})();
