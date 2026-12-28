/* HBI data layer.
   Everything the UI reads or writes goes through window.HBIStore, so this file
   is the only one that needs to change when HBI moves onto its own Supabase
   project (own database, own login — not shared with other Hobble apps).

   For now: seed data + listings/follows saved in this browser (localStorage). */

(function () {
  const KEYS = { listings: "hbi.listings.v1", follows: "hbi.follows.v1" };

  function read(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }

  function slugify(s) {
    return String(s).toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
      .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "business";
  }

  /* Supabase project shared by the Hobble platform (directory lives in the `hbi` schema).
     The publishable key is safe to ship: row-level security only allows reading visible listings. */
  const SUPABASE_URL = "https://swuqjoieffvplsslswwe.supabase.co";
  const SUPABASE_KEY = "sb_publishable_De3XHVxoOLl1NX3c2v4utw_LDzx4iEY";

  async function rpc(fn, args) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(args)
    });
    if (!res.ok) throw new Error(`Directory unavailable (${res.status})`);
    return res.json();
  }

  const trials = new Map(); let ready = null; /* photos tried out on this device only, never uploaded */
  const mediaUrl = (r) => `${SUPABASE_URL}/storage/v1/object/public/hbi-shop-${r.kind === "video" ? "video" : "photos"}/${r.path}`;
  let members = []; /* approved sign-ups, from the shared database */
  function all() {
    const local = read(KEYS.listings, []);
    return [...local, ...members.filter((m) => !m.claims), ...window.HBI_SEED];
  }

  /* Plain-English search: "coffee in SW10", "somewhere to eat near Camden". */
  const POSTCODE = /\b([A-Z]{1,2}\d[A-Z\d]?)(?:\s*(\d[A-Z]{2}))?$/i;
  function understand(q, place) {
    q = String(q || "").trim().replace(/[?!.]+$/, "").replace(/^(please\s+)?(find( me)?|show me|i('m| am) looking for|looking for|i (need|want)|where can i (get|find))\s+/i, "").replace(/^(an?|some|the (best|nearest))\s+/i, "");
    place = String(place || "").trim();
    if (!place) {
      const m = q.match(/^(.*?)\s*\b(?:in|near|around)\s+(.{2,})$/i);
      if (m && !/^me$/i.test(m[2])) { q = m[1]; place = m[2]; }
      else { const p = q.match(POSTCODE); if (p) { place = p[0].toUpperCase(); q = q.slice(0, p.index).trim(); } }
    }
    return { q: q.trim(), place: place.replace(/^the\s+/i, "") };
  }

  const LEVEL = ["Urgent improvement necessary", "Major improvement necessary", "Improvement necessary", "Generally satisfactory", "Good", "Very good"];
  /* The official Food Standards Agency hygiene rating. It isn't a customer review. */
  function rating(l) {
    const v = String(l.hygiene_rating || "").replace(/([a-z])([A-Z])/g, "$1 $2"), date = l.rating_date ? new Date(l.rating_date).toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : "";
    if (/^[0-5]$/.test(v)) return { score: +v, label: LEVEL[+v], short: `Food hygiene ${v} out of 5 · ${LEVEL[+v]}`, date };
    if (/pass/i.test(v)) return { label: v, short: `Food hygiene: ${v}`, date, pass: true };
    if (/improvement/i.test(v)) return { label: v, short: `Food hygiene: ${v}`, date };
    if (/awaiting/i.test(v)) return { label: "Awaiting inspection", short: "Food hygiene: awaiting inspection", date: "" };
    return null;
  }
  const kept = new Map();

  window.HBIStore = {
    understand, rating,
    featured: () => window.HBI_FEATURED, area: () => window.HBI_AREA,
    isTrade: (q) => /\b(plumb|electric|build|plaster|paint|decorat|roof|clean|garden|locksmith|carpent|handym|gym|fitness|trainer|barber|hair|salon|nail|beauty|tattoo|mechanic|garage|account|solicitor|dentist|florist)/i.test(q),
    mapsUrl: (l) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([l.name, l.address, l.postcode].filter(Boolean).join(", "))}`,
    /* A published Hobble Tap page from the same shared database, or null. */
    async tapProfile(slug) { return slug ? rpc("get_public_profile", { p_slug: slug }) : null; },
    categories: () => window.HBI_CATEGORIES,
    category: (id) => window.HBI_CATEGORIES.find((c) => c.id === id),
    plans: () => window.HBI_PLANS,
    all,
    get: (slug) => all().find((b) => b.slug === slug),

    search({ q = "", cat = "", hiring = false } = {}) {
      const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
      return all()
        .filter((b) => !cat || b.category === cat)
        .filter((b) => !hiring || b.hiring)
        .map((b) => {
          const catName = (window.HBIStore.category(b.category) || {}).name || "";
          const hay = [b.name, b.type, b.area, b.tagline, b.about, catName, ...(b.services || []), ...(b.tags || [])]
            .join(" ").toLowerCase();
          let score = 0;
          for (const t of terms) {
            if (!hay.includes(t)) return null;
            if (b.name.toLowerCase().includes(t)) score += 5;
            score += 1;
          }
          return { b, score };
        })
        .filter(Boolean)
        .sort((x, y) => y.score - x.score || x.b.name.localeCompare(y.b.name))
        .map((r) => r.b);
    },

    addListing(data) {
      const list = read(KEYS.listings, []);
      let slug = slugify(data.name);
      const taken = new Set(all().map((b) => b.slug));
      let n = 2, base = slug;
      while (taken.has(slug)) slug = `${base}-${n++}`;
      const listing = { ...data, slug, sample: false, local: true, createdAt: new Date().toISOString() };
      list.unshift(listing);
      write(KEYS.listings, list);
      return listing;
    },

    /* ---- Sign-ups (Supabase: hbi.businesses). They stay hidden until approved. ---- */
    async signUp(data) {
      let res;
      try {
        res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/hbi_signup`, { method: "POST", headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ p: data }) });
      } catch (e) { throw new Error("We couldn't reach HBI. Check your connection and try again. Nothing you typed has been lost."); }
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body && body.code === "P0001" ? body.message : "Something went wrong on our side. Please try again in a minute.");
      return body;
    },
    loadMembers() { return (ready = window.HBIStore.fetchMembers()); },
    async fetchMembers() {
      const rows = await rpc("hbi_members", {});
      members = rows.map((m) => ({ ref: m.ref_no, slug: `${slugify(m.name)}-${m.ref_no}`, name: m.name, category: m.category, type: (window.HBIStore.category(m.category) || {}).name || "", area: m.area, tagline: m.tagline || "", about: m.about || "", services: m.services || [], website: m.website || "", phone: m.phone || "", socials: m.socials || "", tap: m.tap || "", hiring: m.hiring, claims: m.claims || "" }));
      return members.length;
    },
    /* ---- 3D shops: what an owner has added (photos, prices, a welcome video) ---- */
    trial: (id) => trials.get(id) || null,
    setTrial: (id, data) => { trials.set(id, data); },
    async shopInfo(id) {
      if (ready) await ready.catch(() => {});
      const m = members.find((x) => x.claims === id || x.slug === id) || window.HBI_SEED.find((x) => x.slug === id), out = { website: "", phone: "", stock: [], video: "" };
      if (m) { out.phone = m.phone || ""; const w = String(m.website || ""); out.website = /^https?:\/\//i.test(w) ? w : ""; }
      const t = trials.get(id);
      if (t) return { ...out, stock: t.stock, video: t.video, mine: true };
      if (m && m.ref) for (const r of await rpc("hbi_shop_media", { p_refs: [m.ref] })) { if (r.kind === "video") out.video = mediaUrl(r); else out.stock.push({ src: mediaUrl(r), title: r.title || "", price: r.price || "" }); }
      return out;
    },
    mediaUrl: (r) => mediaUrl(r),
    /* The owner's private link opens these. The key is checked by the hbi-shop service, never here. */
    async myShop(key, action, data = {}) {
      let res; try { res = await fetch(`${SUPABASE_URL}/functions/v1/hbi-shop`, { method: "POST", headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ ...data, key, action }) }); }
      catch (e) { throw new Error("We couldn't reach HBI. Check your connection and try again."); }
      const b = await res.json().catch(() => null); if (!res.ok) throw new Error((b && b.error) || "Something went wrong. Please try again."); return b;
    },
    async sendMedia(key, kind, blob, extra = {}) {
      const type = blob.type.split(";")[0], u = await window.HBIStore.myShop(key, "upload", { kind, type });
      const r = await fetch(u.url, { method: "PUT", headers: { "Content-Type": type }, body: blob }); if (!r.ok) throw new Error("The upload didn't finish. Please try again.");
      return window.HBIStore.myShop(key, "add", { ...extra, kind, path: u.path });
    },
    claimOf: (id) => members.find((m) => m.claims === id),

    /* ---- Live directory (Supabase: hbi.listings, read-only, public data) ---- */
    /* hbi_find understands everyday words ("coffee", "chippy", "drinks"). The word lists live in hbi.search_words and hbi.search_topics. */
    async searchDirectory({ q = "", place = "", cat = "", limit = 24, offset = 0, guess = false } = {}) {
      const find = (a, b) => rpc("hbi_find", { p_q: a, p_place: b, p_cat: cat, p_limit: limit, p_offset: offset });
      const rows = await find(q, place), total = rows.length ? Number(rows[0].total) : 0, words = q.trim().split(/\s+/);
      let better = null;
      /* "pizza camden": see whether the last word or two is really a place, and switch only when that finds at least three times as many (so "Thai Square" stays a name). */
      const topic = rows.length ? rows[0].understood : "";
      if (guess && !place && !offset && (total < 3 || topic) && words.length > 1) {
        for (const n of [2, 1]) {
          if (words.length <= n || better) continue;
          const a = words.slice(0, -n).join(" "), b = words.slice(-n).join(" "), r = await find(a, b);
          if (r.length && Number(r[0].total) > total * 3) better = { q: a, place: b };
        }
      }
      return { rows, total, better, understood: rows.length ? rows[0].understood || "" : "" };
    },
    getListing(id) {
      if (!kept.has(id)) kept.set(id, rpc("hbi_listing", { p_id: id }).then((rows) => rows[0] || null).catch((e) => { kept.delete(id); throw e; }));
      return kept.get(id);
    },

    follows: () => read(KEYS.follows, []),
    isFollowing: (slug) => read(KEYS.follows, []).includes(slug),
    toggleFollow(slug) {
      const f = new Set(read(KEYS.follows, []));
      f.has(slug) ? f.delete(slug) : f.add(slug);
      write(KEYS.follows, [...f]);
      return f.has(slug);
    },

    slugify
  };
})();
