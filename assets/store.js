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

  function all() {
    const local = read(KEYS.listings, []);
    return [...local, ...window.HBI_SEED];
  }

  window.HBIStore = {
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

    /* ---- Live directory (Supabase: hbi.listings, read-only, public data) ---- */
    async searchDirectory({ q = "", place = "", cat = "", limit = 24, offset = 0 } = {}) {
      const rows = await rpc("hbi_search", { p_q: q, p_place: place, p_cat: cat, p_limit: limit, p_offset: offset });
      return { rows, total: rows.length ? Number(rows[0].total) : 0 };
    },
    async getListing(id) {
      const rows = await rpc("hbi_listing", { p_id: id });
      return rows[0] || null;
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
