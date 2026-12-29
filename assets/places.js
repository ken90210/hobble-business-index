/* Businesses from OpenStreetMap (all 33 London boroughs), kept apart from the food directory and from sign-ups.
   This turns "barber in Camden" into the questions the database understands. */
window.HBIPlaces = (function () {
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
  const AREAS = {"notting hill": "W11", "earls court": "SW5", "south kensington": "SW7", "north kensington": "W10", "holland park": "W11 W14", "ladbroke grove": "W10 W11", "knightsbridge": "SW1X SW3", "sloane square": "SW1W SW3 SW1X", "worlds end": "SW10", "brompton": "SW3 SW7", "west brompton": "SW10 SW5", "portobello": "W11 W10", "chelsea": "SW3 SW10", "kensington": "W8 SW7", "fulham": "SW6", "hammersmith": "W6", "shepherds bush": "W12", "chiswick": "W4", "acton": "W3", "hanwell": "W7", "southall": "UB1 UB2", "soho": "W1D W1F", "mayfair": "W1J W1K W1S", "marylebone": "W1U W1G", "fitzrovia": "W1T W1W", "covent garden": "WC2E WC2H", "bloomsbury": "WC1A WC1B WC1E WC1H WC1N", "holborn": "WC1V WC2A WC2B EC1N", "clerkenwell": "EC1R EC1V EC1M", "kings cross": "N1C N1 WC1X", "paddington": "W2", "bayswater": "W2", "maida vale": "W9", "st johns wood": "NW8", "pimlico": "SW1V", "victoria": "SW1V SW1E SW1H", "camden town": "NW1", "kentish town": "NW5", "hampstead": "NW3", "belsize park": "NW3", "primrose hill": "NW1 NW3", "kilburn": "NW6", "west hampstead": "NW6", "willesden": "NW10 NW2", "cricklewood": "NW2", "golders green": "NW11", "hendon": "NW4", "mill hill": "NW7", "wembley": "HA0 HA9", "finchley": "N2 N3 N12", "muswell hill": "N10", "crouch end": "N8", "hornsey": "N8", "highgate": "N6", "archway": "N19", "holloway": "N7", "finsbury park": "N4", "stoke newington": "N16", "tottenham": "N15 N17", "wood green": "N22", "shoreditch": "E1 E2 EC2A", "hoxton": "N1", "dalston": "E8", "hackney wick": "E9", "clapton": "E5", "bethnal green": "E2", "bow": "E3", "mile end": "E1 E3", "whitechapel": "E1", "wapping": "E1W", "stratford": "E15 E20", "canary wharf": "E14", "poplar": "E14", "limehouse": "E14", "leyton": "E10", "leytonstone": "E11", "walthamstow": "E17", "chingford": "E4", "wanstead": "E11", "brixton": "SW2 SW9", "clapham": "SW4", "clapham junction": "SW11", "battersea": "SW11 SW8", "balham": "SW12", "tooting": "SW17", "streatham": "SW16", "putney": "SW15", "wimbledon": "SW19 SW20", "peckham": "SE15", "camberwell": "SE5", "bermondsey": "SE1 SE16", "rotherhithe": "SE16", "elephant and castle": "SE1 SE17", "dulwich": "SE21 SE22", "east dulwich": "SE22", "deptford": "SE8", "new cross": "SE14", "catford": "SE6", "sydenham": "SE26", "crystal palace": "SE19", "forest hill": "SE23", "blackheath": "SE3", "woolwich": "SE18", "eltham": "SE9", "twickenham": "TW1 TW2", "surbiton": "KT5 KT6", "ilford": "IG1 IG2 IG3", "romford": "RM1 RM7"};
  const SKIP = new Set("the a an and & of for some good best nearest nearby me near place places open now".split(" "));

  /* The same everyday-word understanding as the main search. The rows come from hbi.places through hbi_places_find. */
  function ask(q, place, cat) {
    const s = plain(q).trim().replace(/\s+/g, " "); let rest = ` ${s} `; const topics = [];
    for (const { w, whole, t } of WORDS) { if (whole ? w !== s : !rest.includes(` ${w} `)) continue; rest = rest.replace(` ${w} `, "  "); if (!topics.includes(t)) topics.push(t); }
    const words = rest.split(/\s+/).filter((w) => w && !SKIP.has(w)), pc = String(place || "").toUpperCase().replace(/\s/g, ""), isPc = /^[A-Z]{1,2}\d[0-9A-Z]?(\d[A-Z]{0,2})?$/.test(pc), pl = plain(place).trim(), borough = window.HBIStore.boroughNamed(place);
    return { label: topics.map((t) => t.label).join(" + "), typed: topics.length > 0, districts: !borough && !isPc && AREAS[pl] ? AREAS[pl].replace(/ /g, ",") + "," : "", args: {
      p_kinds: topics.flatMap((t) => t.kinds), p_words: words, p_phrase: topics.some((t) => t.words.includes("!" + s)) ? "" : s,
      p_council: borough ? borough.council : "", p_codes: borough || isPc || !AREAS[pl] ? null : AREAS[pl].split(" "), p_pc: isPc && !borough ? pc : "", p_place: borough || isPc || AREAS[pl] ? "" : pl, p_cat: cat || "" } };
  }
  return { ask, isPlace: (id) => /^HBI-[NWR]\d+$/i.test(id) };
})();
