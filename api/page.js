/* Pages with their own web address, written on the server so search engines and link previews can read them:
   /business/<name>/<HBI id>, /business/<member>, /london, /london/<borough>, /sitemap.xml and /sitemap-<name>.xml.
   In a browser, assets/app.js then takes over business pages. Facts only: the same record the site already shows. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, ".."), SITE = "https://hobblebusinessindex.world";
const DB = "https://swuqjoieffvplsslswwe.supabase.co/rest/v1/rpc/", KEY = "sb_publishable_De3XHVxoOLl1NX3c2v4utw_LDzx4iEY"; /* public, read-only */
const shell = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const box = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, "assets/data.js"), "utf8"), box);
const BOROUGHS = box.window.HBI_BOROUGHS;
const osm = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/data/openstreetmap-kensington-chelsea.json"), "utf8"));
const places = osm.places.map((r) => Object.fromEntries(osm.fields.map((f, i) => [f, r[i]]))), byId = new Map(places.map((p) => [p.hobble_id, p]));

/* The boroughs whose businesses are listed in the site map. Add slugs here as each borough's pages fill up:
   a new site that submits tens of thousands of thin pages at once is likely to have most of them ignored. */
const MAPPED = ["kensington-and-chelsea"];

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const slugify = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "business";
const link = (l) => `/business/${slugify(l.name)}/${l.hobble_id}`;
const http = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
async function rpc(fn, args) {
  const r = await fetch(DB + fn, { method: "POST", headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(args) });
  if (!r.ok) throw new Error(`${fn} ${r.status}`); return r.json();
}
const fromMap = (p) => ({ hobble_id: p.hobble_id, name: p.name, subcategory: p.sub, address: p.address, postcode: p.postcode || p.area, local_authority: osm.area, lat: p.lat, lng: p.lng, phone: p.phone, website: p.website });

function page({ title, about, url, main, ld }) {
  const swap = (html, re, to) => html.replace(re, () => to);
  let h = shell;
  h = swap(h, /<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  h = swap(h, /<meta name="description"[^>]*>/, `<meta name="description" content="${esc(about)}" />`);
  h = swap(h, /<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${SITE}${esc(url)}" />`);
  h = swap(h, /<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(title)}">`);
  h = swap(h, /<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(about)}">`);
  h = swap(h, /<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${SITE}${esc(url)}">`);
  if (ld) h = swap(h, "</head>", `<script type="application/ld+json" id="ld">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>\n</head>`);
  return swap(h, /<main id="main"[^>]*><\/main>/, `<main id="main" tabindex="-1">${main}</main>`);
}
const send = (res, status, type, body, age = 86400) => { res.statusCode = status; res.setHeader("Content-Type", `${type}; charset=utf-8`); res.setHeader("Cache-Control", `public, max-age=0, s-maxage=${age}, stale-while-revalidate=604800`); res.end(body); };
const move = (res, to) => { res.statusCode = 301; res.setHeader("Location", to); res.setHeader("Cache-Control", "public, s-maxage=3600"); res.end(); };
const missing = (res, what = "We couldn't find that page.") => send(res, 404, "text/html", page({ title: "Not on the index | Hobble Business Index", about: what, url: "/", main: `<section class="wrap section empty" data-ssr="404"><h1>Not on the index</h1><p>${esc(what)}</p><a class="btn btn-accent" href="/#/search">Search the index</a></section>` }).replace("</title>", `</title>\n  <meta name="robots" content="noindex">`), 3600);

const TYPE = { "Pub / Bar / Club": "BarOrPub", "Hotel / B&B": "LodgingBusiness", "Restaurant / Café": "Restaurant", "Takeaway / Sandwich Shop": "FoodEstablishment", "Supermarket": "GroceryStore", "Food & Convenience Shop": "Store", "Hairdresser & Barber": "HairSalon", "Beauty Salon": "BeautySalon", Dentist: "Dentist", Pharmacy: "Pharmacy", Florist: "Florist", Bookshop: "BookStore", "Clothes Shop": "ClothingStore", "Gym & Fitness": "ExerciseGym", "Estate Agent": "RealEstateAgent", "Art Gallery": "ArtGallery" };
const KIND = { "Pub / Bar / Club": "a pub or bar", "Restaurant / Café": "a restaurant or café", "Takeaway / Sandwich Shop": "a takeaway or sandwich shop", "Hotel / B&B": "a hotel or B&B", "Food & Convenience Shop": "a food or convenience shop", Supermarket: "a supermarket", Dentist: "a dentist", Florist: "a florist", Bookshop: "a bookshop", Pharmacy: "a pharmacy" };
async function business(res, id, slug) {
  id = String(id).toUpperCase(); if (!/^HBI-[NWR]?\d{1,14}$/.test(id)) return missing(res);
  const mapped = byId.get(id), l = mapped ? fromMap(mapped) : (await rpc("hbi_listing", { p_id: id }))[0];
  if (!l) return missing(res, "That business isn't on HBI, or it has closed.");
  const url = link(l); if (`/business/${slug}/${id}` !== url) return move(res, url);
  const c = osm.contacts[id]; if (c) { l.phone = c[0]; l.website = c[1]; }
  const street = l.address.replace(/,?\s*LONDON$/i, ""), where = [street, l.postcode].filter(Boolean).join(", "), b = BOROUGHS.find((x) => x.council === l.local_authority), area = b ? b.name : l.local_authority, score = /^[0-5]$/.test(l.hygiene_rating || "") ? l.hygiene_rating : "";
  const about = `${l.name} is ${KIND[l.subcategory] || `listed under ${l.subcategory}`} in ${area}. ${where ? `Find it at ${where}. ` : ""}${score ? `Food hygiene rating ${score} out of 5. ` : ""}Directions, map and a 3D view on Hobble Business Index.`;
  const ld = { "@context": "https://schema.org", "@type": TYPE[l.subcategory] || "LocalBusiness", name: l.name, identifier: id, url: SITE + url, address: { "@type": "PostalAddress", streetAddress: street || undefined, addressLocality: b ? "London" : l.local_authority, postalCode: l.postcode || undefined, addressCountry: "GB" }, geo: l.lat ? { "@type": "GeoCoordinates", latitude: l.lat, longitude: l.lng } : undefined, telephone: l.phone || undefined, sameAs: http(l.website) || undefined };
  send(res, 200, "text/html", page({ title: `${l.name}, ${l.postcode || area} | Hobble Business Index`, about, url, ld, main: `<div data-listing data-ssr="${esc(id)}">
    <section class="page-head"><div class="wrap"><p class="eyebrow">${esc(l.subcategory)}</p><h1>${esc(l.name)}</h1><p class="lede">${esc(where || area)}</p></div></section>
    <section class="wrap section"><p>${esc(about)}</p>${l.phone ? `<p>Phone: <a href="tel:${esc(String(l.phone).replace(/\s+/g, ""))}">${esc(l.phone)}</a></p>` : ""}${http(l.website) ? `<p><a href="${esc(l.website)}" rel="noopener nofollow">Visit the website</a></p>` : ""}<p>${b ? `<a href="/london/${b.slug}">More businesses in ${esc(b.name)}</a>` : ""}</p></section></div>` }));
}
async function member(res, slug) {
  const m = (await rpc("hbi_members", {})).find((x) => `${slugify(x.name)}-${x.ref_no}` === slug); if (!m) return missing(res, "That business isn't on HBI, or it has closed.");
  const url = `/business/${slug}`, about = m.tagline || m.about || `${m.name} in ${m.area}. See its page on Hobble Business Index.`;
  send(res, 200, "text/html", page({ title: `${m.name}, ${m.area} | Hobble Business Index`, about: about.slice(0, 200), url, ld: { "@context": "https://schema.org", "@type": "LocalBusiness", name: m.name, url: SITE + url, description: m.about || undefined, telephone: m.phone || undefined, sameAs: http(m.website) || undefined },
    main: `<div data-ssr="${esc(slug)}"><section class="page-head"><div class="wrap"><h1>${esc(m.name)}</h1><p class="lede">${esc(m.tagline || m.area)}</p></div></section><section class="wrap section"><p>${esc(m.about || "")}</p></section></div>` }), 600);
}
/* Every business in one borough: the food directory, then the ones from OpenStreetMap. */
const extra = (b) => (b.council === osm.area ? places : []);
async function list(b, size, offset) {
  const more = extra(b), got = await rpc("hbi_borough", { p_area: b.council, p_limit: size, p_offset: offset });
  let live = got.length ? Number(got[0].total) : 0; if (!got.length) live = Number(((await rpc("hbi_borough", { p_area: b.council, p_limit: 1, p_offset: 0 }))[0] || { total: 0 }).total);
  return { total: live + more.length, rows: got.concat(got.length < size ? more.slice(Math.max(0, offset - live), Math.max(0, offset + size - live)).map(fromMap) : []) };
}
async function london(res, slug, n) {
  if (!slug) return send(res, 200, "text/html", page({ title: "Businesses in every London borough | Hobble Business Index", about: "Pick any of London's 32 boroughs, or the City of London, to see its shops, cafés, pubs, restaurants and hotels.", url: "/london",
    main: `<div data-ssr="london"><section class="page-head"><div class="wrap"><p class="eyebrow">London</p><h1>Every borough, one index</h1><p class="lede">All 32 boroughs and the City of London.</p></div></section><section class="wrap section"><ul class="town-list">${BOROUGHS.map((b) => `<li><a href="/london/${b.slug}"><b>${esc(b.name)}</b><span>${b.total.toLocaleString("en-GB")} businesses</span></a></li>`).join("")}</ul></section></div>` }));
  const b = BOROUGHS.find((x) => x.slug === slug); if (!b) return missing(res);
  const size = 100, p = Math.max(1, Math.min(200, parseInt(n, 10) || 1)), { total, rows } = await list(b, size, (p - 1) * size), last = Math.max(1, Math.ceil(total / size)); if (p > last) return missing(res);
  const at = (k) => `/london/${b.slug}${k > 1 ? `?page=${k}` : ""}`;
  send(res, 200, "text/html", page({ title: `Businesses in ${b.name}${p > 1 ? `, page ${p}` : ""} | Hobble Business Index`, about: `${total.toLocaleString("en-GB")} businesses in ${b.name}, with addresses, directions and a 3D view.`, url: at(p),
    main: `<div data-ssr="london"><section class="page-head"><div class="wrap"><p class="eyebrow"><a href="/london">London</a></p><h1>Businesses in ${esc(b.name)}</h1><p class="lede">${total.toLocaleString("en-GB")} listed${extra(b).length ? "" : ". Food, drink, food shops and hotels so far"}.</p><p><a class="btn btn-accent" href="/#/search?place=${encodeURIComponent(b.name)}">Search ${esc(b.name)}</a></p></div></section>
    <section class="wrap section"><ul class="town-list">${rows.map((l) => `<li><a href="${esc(link(l))}"><b>${esc(l.name)}</b><span>${esc(l.subcategory)}${l.address ? ` · ${esc(l.address.replace(/,?\s*LONDON$/i, ""))}` : ""}${l.postcode ? `, ${esc(l.postcode)}` : ""}</span></a></li>`).join("")}</ul>
    <nav class="pager" aria-label="Pages">${p > 1 ? `<a class="btn btn-ghost" rel="prev" href="${at(p - 1)}">Previous</a>` : "<span></span>"}<span class="muted">Page ${p} of ${last}</span>${p < last ? `<a class="btn btn-ghost" rel="next" href="${at(p + 1)}">Next</a>` : "<span></span>"}</nav></section></div>` }));
}
async function sitemap(res, name) {
  const xml = (tag, urls) => `<?xml version="1.0" encoding="UTF-8"?>\n<${tag} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</${tag}>\n`;
  const item = (u, d) => `<url><loc>${SITE}${esc(u)}</loc>${d ? `<lastmod>${String(d).slice(0, 10)}</lastmod>` : ""}</url>`;
  if (!name) return send(res, 200, "application/xml", xml("sitemapindex", ["pages", ...MAPPED].map((n) => `<sitemap><loc>${SITE}/sitemap-${n}.xml</loc></sitemap>`)));
  if (name === "pages") { const m = await rpc("hbi_members", {}); return send(res, 200, "application/xml", xml("urlset", [item("/"), item("/london"), ...BOROUGHS.map((b) => item(`/london/${b.slug}`)), ...m.filter((x) => !x.claims).map((x) => item(`/business/${slugify(x.name)}-${x.ref_no}`))])); }
  const b = MAPPED.includes(name) && BOROUGHS.find((x) => x.slug === name); if (!b) return missing(res);
  const urls = extra(b).map((p) => item(link(p), osm.extract));
  for (let o = 0; ; o += 1000) { const rows = await rpc("hbi_borough", { p_area: b.council, p_limit: 1000, p_offset: o }); rows.forEach((l) => urls.push(item(link(l), l.updated_at))); if (rows.length < 1000) break; }
  send(res, 200, "application/xml", xml("urlset", urls));
}

module.exports = async (req, res) => {
  const q = new URL(req.url, SITE).searchParams, k = q.get("k");
  try {
    if (k === "business") return await business(res, q.get("id"), q.get("slug"));
    if (k === "member") return await member(res, q.get("slug"));
    if (k === "london") return await london(res, q.get("slug"), q.get("page"));
    if (k === "sitemap") return await sitemap(res, q.get("name"));
    return missing(res);
  } catch (e) { console.error(e); res.statusCode = 503; res.setHeader("Retry-After", "120"); res.setHeader("Content-Type", "text/html; charset=utf-8"); res.end(shell); }
};
