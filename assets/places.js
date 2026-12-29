/* Businesses from OpenStreetMap (Kensington and Chelsea for now), kept apart from the live directory and from sign-ups.
   The list is one file, fetched the first time somebody searches, opens a business or turns on 3D. */
window.HBIPlaces = (function () {
  const FILE = "/assets/data/openstreetmap-kensington-chelsea.json";
  let ready = null, list = [], byId = new Map(), contacts = {}, extract = "";
  const plain = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, "");

  /* label | types | words. A word after ! only counts when it's the whole search. */
  const T = `hairdressers and barbers|Hairdresser & Barber|hairdresser,hairdressers,hairdressing,hair salon,hair salons,barber,barbers,barber shop,barbershop,haircut,!hair
beauty salons|Beauty Salon|beauty,beauty salon,beauty salons,beautician,nails,nail bar,nail salon,massage,spa,facial,tattoo,waxing
hair and beauty salons|Hairdresser & Barber;Beauty Salon|salon,salons,hair and beauty
cosmetics and perfume|Cosmetics & Perfume|makeup,make up,cosmetics,perfume
clothes shops|Clothes Shop|clothes,clothing,clothes shop,clothes shops,fashion,boutique,boutiques,dresses,menswear,womenswear
shoe shops|Shoe Shop|shoes,shoe shop,shoe shops,trainers
jewellers and watches|Jeweller;Watch Shop|jeweller,jewellers,jewellery,jewelry,watches
bags and accessories|Bags & Accessories|handbags,bags,accessories
charity shops|Charity Shop|charity shop,charity shops
antiques shops|Antiques Shop|antiques,antique shop,antique shops,antiques shop
furniture and interiors|Furniture & Interiors;Interior Designer|furniture,furniture shop,interiors,interior design,interior designer,interior designers,sofas,carpets,curtains,lighting
paint, flooring and DIY|Flooring, Paint & DIY|diy,hardware shop,paint shop,flooring
art galleries|Art Gallery;Picture Framer|gallery,galleries,art gallery,art galleries,picture framing,!art
dentists|Dentist|dentist,dentists,dental
doctors and clinics|Doctor & Clinic|doctor,doctors,gp,clinic,clinics,physio
pharmacies|Pharmacy|pharmacy,pharmacies,chemist,chemists
opticians|Optician|optician,opticians,glasses,eye test
vets and pet care|Vet & Pet Care|vet,vets,pet shop,pet shops,dog grooming,dog groomer,!pets
gyms and fitness|Gym & Fitness;Sports Centre|gym,gyms,fitness,yoga,pilates,personal trainer,sports centre
estate agents|Estate Agent|estate agent,estate agents,letting agent,letting agents,lettings,!property
banks|Bank|!bank,!banks
money exchange|Money Exchange & Transfer|currency exchange,bureau de change,money exchange,money transfer
post offices|Post Office|post office,post offices
solicitors|Solicitor|solicitor,solicitors,lawyer,lawyers
accountants|Accountant|accountant,accountants
architects|Architect|architect,architects
dry cleaners and laundry|Dry Cleaner & Laundry|dry cleaner,dry cleaners,dry cleaning,laundry,launderette,laundrette
tailors and fabrics|Tailor & Fabrics|tailor,tailors,alterations,fabric,fabrics
repairs|Repairs|cobbler,cobblers,shoe repair,shoe repairs,locksmith,locksmiths,key cutting,watch repair,phone repair,repairs
garages and car repair|Garage & Car Repair|garage,garages,mechanic,mechanics,car repair,mot,car wash
car showrooms|Car Showroom|car showroom,car dealer,car dealers,car hire
bike shops|Bike Shop|bike shop,bike shops,bikes,bicycles,bike repair
petrol stations|Petrol Station|petrol,petrol station,petrol stations
florists|Florist|florist,florists,flowers,flower shop,flower shops
bookshops|Bookshop|books,bookshop,bookshops,book shop,bookstore
gift shops|Gift Shop|gift,gifts,gift shop,gift shops,souvenirs
toy shops|Toy Shop|toys,toy shop,toy shops
phone and electronics shops|Phones & Electronics|phone shop,phone shops,mobile phones,electronics,computers
stationery and printing|Stationery & Print|stationery,printing,print shop,printers
sports shops|Sports & Outdoor Shop|sports shop,sports shops
nightclubs|Nightclub|nightclub,nightclubs,clubbing
theatres and cinemas|Theatre;Cinema;Arts Centre|theatre,theatres,cinema,cinemas
betting and casinos|Betting & Casino|betting,betting shop,bookies,casino,casinos
photographers and studios|Photographer & Studio|photographer,photographers,photography
nurseries and childcare|Nursery & Childcare|nursery,nurseries,childcare
travel agents|Travel Agent|travel agent,travel agents
event venues|Events Venue|venue,venues,party venue,event venue`.split("\n").map((l) => { const [label, kinds, words] = l.split("|"); return { label, kinds: kinds.split(";"), words: words.split(",") }; });
  const WORDS = T.flatMap((t) => t.words.map((w) => ({ w: w.replace("!", ""), whole: w[0] === "!", t }))).sort((a, b) => b.w.length - a.w.length);
  /* Neighbourhood names people use, which rarely appear in an address. */
  const AREAS = { "notting hill": "W11", "earls court": "SW5", "south kensington": "SW7", "north kensington": "W10", "holland park": "W11 W14", "ladbroke grove": "W10 W11", knightsbridge: "SW1X SW3", "sloane square": "SW1W SW3 SW1X", "worlds end": "SW10", brompton: "SW3 SW7", "west brompton": "SW10 SW5", portobello: "W11 W10" };
  const SKIP = new Set("the a an and & of for some good best nearest nearby me near place places open now".split(" "));

  function load() {
    return ready || (ready = fetch(FILE).then((r) => { if (!r.ok) throw new Error("list unavailable"); return r.json(); }).then((d) => {
      extract = d.extract; contacts = d.contacts;
      list = d.places.map((r) => { const o = {}; d.fields.forEach((f, i) => { o[f] = r[i]; });
        return { hobble_id: o.hobble_id, name: o.name, category: o.cat, subcategory: o.sub, address: o.address, street: o.street, postcode: o.postcode, near_postcode: o.near, area_code: o.area, local_authority: d.area, region: "London", lat: o.lat, lng: o.lng, claimed: false, hygiene_rating: null, rating_date: null,
          phone: o.phone, website: o.website, opening_hours: o.hours, checked: o.checked, source: "OpenStreetMap", source_extract_date: d.extract, _w: plain(`${o.name} ${o.sub}`), _p: plain(`${d.area} ${o.street || ""} ${o.address}`), _n: plain(o.name) }; });
      list.forEach((p) => byId.set(p.hobble_id, p));
    }).catch((e) => { ready = null; throw e; }));
  }
  /* Same everyday-word understanding as the main search. */
  function find(q, place, cat) {
    const s = plain(q).trim().replace(/\s+/g, " "); let rest = ` ${s} `; const topics = [];
    for (const { w, whole, t } of WORDS) { if (whole ? w !== s : !rest.includes(` ${w} `)) continue; rest = rest.replace(` ${w} `, "  "); if (!topics.includes(t)) topics.push(t); }
    const words = rest.split(/\s+/).filter((w) => w && !SKIP.has(w)), kinds = new Set(topics.flatMap((t) => t.kinds)), pc = String(place || "").toUpperCase().replace(/\s/g, ""), isPc = /^[A-Z]{1,2}\d[0-9A-Z]?(\d[A-Z]{0,2})?$/.test(pc), pl = plain(place).trim(), codes = (AREAS[pl] || "").split(" ");
    const borough = window.HBIStore.boroughNamed(place);
    const hit = (p) => (!topics.length || kinds.has(p.subcategory)) && words.every((w) => p._w.includes(w) || (w.length > 3 && w.endsWith("s") && p._w.includes(w.slice(0, -1))));
    const rows = list.filter((p) => (!cat || p.category === cat) && (!place || (borough ? p.local_authority === borough.council : isPc ? (p.postcode || p.near_postcode).replace(" ", "").startsWith(pc) : p._p.includes(pl) || codes.includes((p.postcode || p.near_postcode).split(" ")[0]))) && (!s || hit(p) || (s.length > 2 && !topics.some((t) => t.words.includes("!" + s)) && p._w.includes(s))));
    const rank = (p) => (!s ? 0 : p._n.startsWith(s) ? 0 : p._n.includes(s) ? 1 : 2);
    return { rows: rows.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name)), label: topics.map((t) => t.label).join(" + "), typed: topics.length > 0 };
  }
  return { load, find, isPlace: (id) => /^HBI-[NWR]\d+$/i.test(id), get: (id) => byId.get(String(id).toUpperCase()) || null, contact: (id) => contacts[id] || null,
    near: (lat, lng, metres) => list.filter((p) => Math.hypot(p.lat - lat, (p.lng - lng) * 0.62) * 111000 < metres), file: FILE, extract: () => extract };
})();
