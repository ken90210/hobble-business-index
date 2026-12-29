/* HBI data layer.
   Everything the UI reads or writes goes through window.HBIStore, so this file
   is the only one that needs to change when HBI moves onto its own Supabase
   project (own database, own login — not shared with other Hobble apps).

   For now: seed data + listings/follows saved in this browser (localStorage). */

/* Web addresses. Business pages have their own (/business/fox-and-pheasant-ph/HBI-1057340); everything else is a # page on the front door.
   HBIRoute() gives the page being shown, whichever way the address is written. */
(function () {
  let shownPath = location.pathname, bare = !location.hash;
  window.HBIRoute = () => {
    if (location.hash) return location.hash.slice(1) || "/";
    const m = location.pathname.match(/^\/business\/([^/]+)(?:\/([^/]+))?\/?$/);
    return m ? (m[2] ? `/l/${m[2]}` : `/b/${m[1]}`) : /^\/london(\/|$)/.test(location.pathname) ? "/london" : "/";
  };
  window.HBIPretty = (path) => { history.replaceState(history.state, "", path); shownPath = location.pathname; bare = true; };
  const go = () => { if (location.hash && location.pathname !== "/") history.replaceState(history.state, "", "/" + location.hash); shownPath = location.pathname; bare = !location.hash; window.dispatchEvent(new Event("hbi:route")); };
  window.addEventListener("hashchange", go);
  /* Going back between two plain addresses doesn't count as a # change. */
  window.addEventListener("popstate", () => { if (bare && !location.hash && location.pathname !== shownPath) go(); });
})();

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
  /* What an owner has shown us of the real place: a shopfront photo, an inside photo and the shop's own colours. */
  const looks = new Map(), HEX3 = /^#[0-9a-f]{6}(,#[0-9a-f]{6}){2}$/i;
  function looksOf(id) {
    const t = trials.get(id); if (t) return { front: t.front || "", inside: t.inside || "", look: HEX3.test(t.look) ? t.look : "", mine: true };
    const m = members.find((x) => x.claims === id || x.slug === id); return (m && looks.get(m.ref)) || { front: "", inside: "", look: "" };
  }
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
  const picks = { "kensington-and-chelsea": window.HBI_FEATURED };
  let borough = window.HBI_BOROUGHS.find((b) => b.slug === "kensington-and-chelsea");
  try { borough = window.HBI_BOROUGHS.find((b) => b.slug === localStorage.getItem("hbi.borough.v1")) || borough; } catch (e) { /* private mode */ }
  const fromOsm = (p) => Object.assign(p, { source: "OpenStreetMap", region: "London", hygiene_rating: null, rating_date: null, source_extract_date: p.extract_date });
  const kept = new Map(), sizes = new Map();

  window.HBIStore = {
    understand, rating,
    boroughs: () => window.HBI_BOROUGHS,
    area: () => borough, featured: () => picks[borough.slug] || [],
    /* The front page can show any borough. The choice is remembered on this device. */
    async chooseBorough(slug) { const b = window.HBI_BOROUGHS.find((x) => x.slug === slug); if (!b) return; borough = b; try { localStorage.setItem("hbi.borough.v1", slug); } catch (e) { /* private mode */ } return window.HBIStore.boroughReady(); },
    boroughReady() { return picks[borough.slug] ? Promise.resolve() : fetch("/assets/data/london-front-page.json").then((r) => { if (!r.ok) throw new Error("list unavailable"); return r.json(); }).then((d) => { Object.assign(picks, d); }); },
    boroughNamed: (n) => { const k = (s) => String(s).toLowerCase().replace(/-/g, " ").replace(/&/g, "and").replace(/ corporation$/, "").trim(); return window.HBI_BOROUGHS.find((b) => k(b.name) === k(n)); },
    pagePath: (b) => `/business/${b.hobble_id ? `${slugify(b.name)}/${b.hobble_id}` : b.slug}`,
    /* "Mo-Sa 10:00-18:00; Su off" in plain English, or nothing if it's too complicated to be sure. */
    hours(h) {
      const D = { Mo: "Mon", Tu: "Tue", We: "Wed", Th: "Thu", Fr: "Fri", Sa: "Sat", Su: "Sun" }, out = [];
      if (/^24\/7$/.test(String(h || "").trim())) return ["Open 24 hours"];
      h = String(h || "").replace(/(\d\d|off), ?(?=(?:Mo|Tu|We|Th|Fr|Sa|Su|PH)\b)/g, "$1; ");
      for (const part of h.split(";").map((x) => x.trim()).filter(Boolean)) {
        if (/^PH( off| closed)?$/i.test(part)) continue;
        const m = part.match(/^((?:Mo|Tu|We|Th|Fr|Sa|Su)(?:[-,] ?(?:Mo|Tu|We|Th|Fr|Sa|Su))*)(?:,PH)? (off|closed|\d\d?:\d\d ?- ?\d\d?:\d\d(?:, ?\d\d?:\d\d ?- ?\d\d?:\d\d)*)$/i) || part.match(/^()(\d\d?:\d\d ?- ?\d\d?:\d\d)$/);
        if (!m) return null;
        out.push(`${m[1] ? m[1].replace(/Mo|Tu|We|Th|Fr|Sa|Su/g, (d) => D[d]).replace(/-/g, " to ").replace(/, ?/g, ", ") : "Every day"}: ${/off|closed/i.test(m[2]) ? "closed" : m[2].replace(/ ?- ?/g, " to ").replace(/, ?/g, ", ")}`);
      }
      return out.length ? out : null;
    },
    mapsUrl: (l) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([l.name, l.address, l.postcode || l.local_authority].filter(Boolean).join(", "))}`,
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
      if (members.length) for (const r of await rpc("hbi_shop_looks", {}).catch(() => [])) { const o = looks.get(r.ref_no) || { front: "", inside: "", look: "" }; o[r.kind] = mediaUrl(r); if (r.kind === "front" && HEX3.test(r.look)) o.look = r.look; looks.set(r.ref_no, o); }
      return members.length;
    },
    /* ---- 3D shops: what an owner has added (photos, prices, a welcome video) ---- */
    looks: looksOf,
    trial: (id) => trials.get(id) || null,
    setTrial: (id, data) => { trials.set(id, data); },
    async shopInfo(id) {
      if (ready) await ready.catch(() => {});
      const m = members.find((x) => x.claims === id || x.slug === id) || window.HBI_SEED.find((x) => x.slug === id), out = { website: "", phone: "", stock: [], video: "", inside: looksOf(id).inside };
      if (m) { out.phone = m.phone || ""; const w = String(m.website || ""); out.website = /^https?:\/\//i.test(w) ? w : ""; }
      if (/^HBI-/i.test(id)) { const l = await window.HBIStore.getListing(id).catch(() => null); if (l) { out.phone = out.phone || l.phone || ""; out.website = out.website || l.website || ""; } }
      const t = trials.get(id);
      if (t) return { ...out, stock: t.stock || [], video: t.video || "", mine: true };
      if (m && m.ref) for (const r of await rpc("hbi_shop_media", { p_refs: [m.ref] })) { if (r.kind === "video") out.video = mediaUrl(r); else if (r.kind === "photo") out.stock.push({ src: mediaUrl(r), title: r.title || "", price: r.price || "" }); }
      return out;
    },
    mediaUrl: (r) => mediaUrl(r),
    /* The owner's private link opens these. The key is checked by the hbi-shop service, never here. */
    async myShop(key, action, data = {}) {
      let res; try { res = await fetch(`${SUPABASE_URL}/functions/v1/hbi-shop`, { method: "POST", headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ ...data, key, action }) }); }
      catch (e) { throw new Error("We couldn't reach HBI. Check your connection and try again."); }
      const b = await res.json().catch(() => null); if (!res.ok) throw new Error((b && b.error) || "Something went wrong. Please try again."); return b;
    },
    async admin(action, data = {}) {
      let res; try { res = await fetch(`${SUPABASE_URL}/functions/v1/hbi-admin`, { method: "POST", headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ ...data, action }) }); }
      catch (e) { throw new Error("We couldn't reach HBI. Check your connection and try again."); }
      const b = await res.json().catch(() => null); if (!res.ok) throw Object.assign(new Error((b && b.error) || "Something went wrong. Please try again."), { status: res.status }); return b;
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
      const P = window.HBIPlaces, FSA = ["", "food", "shops", "leisure"].includes(cat); /* the food directory has no other types */
      /* Two directories shown as one list: types only OpenStreetMap knows (hairdressers, gyms) come first, otherwise they take turns. */
      const find = async (a, b) => {
        const mine = P.ask(a, b, cat), key = [a, b, cat].join("|"), was = sizes.get(key) || [0, 0], half = 2 * Math.min(...was);
        /* Where this page starts in each directory. */
        const po = mine.typed || !was[1] ? offset : offset < half ? Math.ceil(offset / 2) : was[0] > was[1] ? offset - was[1] : was[0];
        const ro = !was[0] ? offset : mine.typed ? Math.max(0, offset - was[0]) : offset < half ? Math.floor(offset / 2) : was[1] > was[0] ? offset - was[0] : was[1];
        const [own, got] = await Promise.all([rpc("hbi_places_find", { ...mine.args, p_limit: limit, p_offset: po }), FSA ? rpc("hbi_find", { p_q: a, p_place: mine.districts || b, p_cat: cat, p_limit: limit, p_offset: ro }) : []]);
        own.forEach(fromOsm);
        const L = own.length ? Number(own[0].total) : was[0], R = got.length ? Number(got[0].total) : was[1]; sizes.set(key, [L, R]);
        if (got.length) { const c = new Map((await rpc("hbi_contacts", { p_ids: got.map((x) => x.hobble_id) }).catch(() => [])).map((x) => [x.hobble_id, x])); got.forEach((x) => { const k = c.get(x.hobble_id); if (k) { x.phone = k.phone; x.website = k.website; } }); }
        const rows = [], m = Math.min(L, R);
        for (let i = offset; i < offset + limit && i < L + R; i++) {
          const mineTurn = mine.typed ? i < L : i < 2 * m ? i % 2 === 0 : L > R, at = mine.typed ? (i < L ? i : i - L) : i < 2 * m ? i >> 1 : i - m;
          const row = mineTurn ? own[at - po] : got[at - ro]; if (row) rows.push(row);
        }
        const known = (got.length && got[0].understood) || "";
        /* "bank" also turns up pubs called The Bank: count those separately, so the total is honest. */
        return { rows, total: L + R, label: mine.typed ? mine.label : known, named: mine.typed && !known ? R : 0, first: L };
      };
      const first = await find(q, place), total = first.total, words = q.trim().split(/\s+/);
      let better = null;
      /* "pizza camden": see whether the last word or two is really a place, and switch only when that finds at least three times as many (so "Thai Square" stays a name). */
      if (guess && !place && !offset && (total < 3 || first.label) && words.length > 1) {
        for (const n of [2, 1]) {
          if (words.length <= n || better) continue;
          const a = words.slice(0, -n).join(" "), b = words.slice(-n).join(" "), r = await find(a, b);
          if ((first.label && r.label ? r.first > (first.first || 0) * 3 || (!r.first && !first.first && r.total > total * 3) : r.total > total * 3) || (r.total && r.label && !first.label)) better = { q: a, place: b };
        }
      }
      return { rows: first.rows, total, better, understood: first.label, named: first.named, kind: first.first };
    },
    /* The nearest businesses on the same road, from both directories. */
    async neighbours(l) {
      const [out, inn] = String(l.postcode || l.near_postcode || "").split(/\s+/); let rows = [];
      if (inn) { const ask = (o) => rpc("hbi_find", { p_q: "", p_place: `${out} ${inn[0]}`, p_cat: "", p_limit: 50, p_offset: o }); rows = await ask(0); if (rows.length === 50 && Number(rows[0].total) > 50) rows = rows.concat(await ask(50)); }
      const near = l.lat ? await rpc("hbi_places_near", { p_lat: l.lat, p_lng: l.lng, p_metres: 600 }).catch(() => []) : [];
      return rows.concat(near.map(fromOsm)).filter((r) => r.hobble_id !== l.hobble_id);
    },
    getListing(id) {
      id = String(id).toUpperCase();
      if (!kept.has(id)) kept.set(id, (window.HBIPlaces.isPlace(id) ? rpc("hbi_place", { p_id: id }).then(([p]) => (p ? fromOsm(p) : null)) : Promise.all([rpc("hbi_listing", { p_id: id }), rpc("hbi_contacts", { p_ids: [id] }).catch(() => [])]).then(([[l], [c]]) => (l && c ? { ...l, phone: c.phone, website: c.website, opening_hours: c.opening_hours, contact_checked: c.checked, contact_source: "OpenStreetMap" } : l || null)))
        .catch((e) => { kept.delete(id); throw e; }));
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
