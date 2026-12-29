/* HBI starting data: categories, the front-page businesses and pricing plans. */

window.HBI_CATEGORIES = [
  { id: "shops",        name: "Shops & Retail",          blurb: "Independent shops, online sellers and local stores", icon: "🛍️" },
  { id: "trades",       name: "Trades & Services",       blurb: "Builders, plumbers, electricians, cleaners",         icon: "🛠️" },
  { id: "food",         name: "Food, Restaurants & Bars", blurb: "Restaurants, cafés, takeaways and pubs",            icon: "🍽️" },
  { id: "health",       name: "Health, Beauty & Fitness", blurb: "Barbers, tattoo artists, salons, trainers",         icon: "💪" },
  { id: "artists",      name: "Artists & Handmade",      blurb: "Artists, makers, creators and designers",            icon: "🎨" },
  { id: "professional", name: "Professional Services",   blurb: "Accountants, consultants, agencies",                 icon: "💼" },
  { id: "automotive",   name: "Automotive",              blurb: "Garages, valeting, parts and repairs",               icon: "🚗" },
  { id: "leisure",      name: "Leisure & Culture",       blurb: "Venues, events, clubs and culture",                  icon: "🎟️" },
  { id: "local",        name: "Roads & Local Areas",     blurb: "High streets and neighbourhoods to explore",         icon: "📍" },
  { id: "general",      name: "General Business",        blurb: "Everything else that keeps a community going",       icon: "🏢" }
];

/* Shown on the front page and the home street. Real businesses in Kensington and Chelsea,
   copied from the live directory and OpenStreetMap. Opening one always reads the live record. */
window.HBI_BOROUGHS = [ /* web name, name, council name in the directory, businesses listed (29 Dec 2026) */
  ["barking-and-dagenham", "Barking and Dagenham", "Barking and Dagenham", 1476],
  ["barnet", "Barnet", "Barnet", 2733],
  ["bexley", "Bexley", "Bexley", 1902],
  ["brent", "Brent", "Brent", 2506],
  ["bromley", "Bromley", "Bromley", 3117],
  ["camden", "Camden", "Camden", 6161],
  ["city-of-london", "City of London", "City of London Corporation", 2431],
  ["croydon", "Croydon", "Croydon", 3197],
  ["ealing", "Ealing", "Ealing", 3590],
  ["enfield", "Enfield", "Enfield", 2614],
  ["greenwich", "Greenwich", "Greenwich", 2343],
  ["hackney", "Hackney", "Hackney", 3161],
  ["hammersmith-and-fulham", "Hammersmith and Fulham", "Hammersmith and Fulham", 3128],
  ["haringey", "Haringey", "Haringey", 2852],
  ["harrow", "Harrow", "Harrow", 2078],
  ["havering", "Havering", "Havering", 2056],
  ["hillingdon", "Hillingdon", "Hillingdon", 2630],
  ["hounslow", "Hounslow", "Hounslow", 2499],
  ["islington", "Islington", "Islington", 3766],
  ["kensington-and-chelsea", "Kensington and Chelsea", "Kensington and Chelsea", 3603],
  ["kingston-upon-thames", "Kingston upon Thames", "Kingston-Upon-Thames", 1629],
  ["lambeth", "Lambeth", "Lambeth", 3256],
  ["lewisham", "Lewisham", "Lewisham", 2760],
  ["merton", "Merton", "Merton", 1432],
  ["newham", "Newham", "Newham", 3599],
  ["redbridge", "Redbridge", "Redbridge", 2202],
  ["richmond-upon-thames", "Richmond upon Thames", "Richmond-Upon-Thames", 2390],
  ["southwark", "Southwark", "Southwark", 3971],
  ["sutton", "Sutton", "Sutton", 1529],
  ["tower-hamlets", "Tower Hamlets", "Tower Hamlets", 4276],
  ["waltham-forest", "Waltham Forest", "Waltham Forest", 3115],
  ["wandsworth", "Wandsworth", "Wandsworth", 3315],
  ["westminster", "Westminster", "Westminster", 9565]
].map(([slug, name, council, total]) => ({ slug, name, council, total }));
window.HBI_FEATURED = [
  {"hobble_id": "HBI-333455", "name": "Electric Diner", "subcategory": "Restaurant / Café", "address": "191B Portobello Road", "postcode": "W11 2ED", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-N14370107001", "name": "Ko.mi", "category": "health", "subcategory": "Hairdresser & Barber", "address": "15 All Saints Road", "postcode": "W11 1HA", "area_code": "W11", "local_authority": "Kensington and Chelsea", "claimed": false, "hygiene_rating": null, "website": "http://komihair.co.uk", "source": "OpenStreetMap"},
  {"hobble_id": "HBI-334403", "name": "Chelsea Potter", "subcategory": "Pub / Bar / Club", "address": "119 King's Road", "postcode": "SW3 4PL", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-N7117566395", "name": "Libby", "category": "shops", "subcategory": "Clothes Shop", "address": "74 Fulham Road", "postcode": "SW3 6HH", "area_code": "SW3", "local_authority": "Kensington and Chelsea", "claimed": false, "hygiene_rating": null, "website": "https://www.libbylondon.com/", "source": "OpenStreetMap"},
  {"hobble_id": "HBI-909418", "name": "London Cheesemongers", "subcategory": "Food & Convenience Shop", "address": "251 Pavilion Road", "postcode": "SW1X 0BP", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-N1718283890", "name": "Reindeer Antiques", "category": "shops", "subcategory": "Antiques Shop", "address": "81 Kensington Church Street", "postcode": null, "area_code": "W8", "local_authority": "Kensington and Chelsea", "claimed": false, "hygiene_rating": null, "website": "https://www.reindeerantiques.co.uk/", "source": "OpenStreetMap"},
  {"hobble_id": "HBI-1646710", "name": "Hux Hotel", "subcategory": "Hotel / B&B", "address": "7-9 Kensington High Street", "postcode": "W8 5NP", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-N7236549828", "name": "Floral Studio", "category": "shops", "subcategory": "Florist", "address": "337 Portobello Road", "postcode": null, "area_code": "W10", "local_authority": "Kensington and Chelsea", "claimed": false, "hygiene_rating": null, "website": "https://www.floralstudionottinghill.co.uk/", "source": "OpenStreetMap"},
  {"hobble_id": "HBI-837782", "name": "Taqueria", "subcategory": "Restaurant / Café", "address": "141-145 Westbourne Grove", "postcode": "W11 2RS", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-W159741189", "name": "Daunt Books", "category": "shops", "subcategory": "Bookshop", "address": "112-114 Holland Park Avenue", "postcode": null, "area_code": "W11", "local_authority": "Kensington and Chelsea", "claimed": false, "hygiene_rating": null, "website": "https://dauntbooks.co.uk/shops/holland-park/", "source": "OpenStreetMap"},
  {"hobble_id": "HBI-334183", "name": "The Elgin", "subcategory": "Pub / Bar / Club", "address": "96 Ladbroke Grove", "postcode": "W11 1PY", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-N7509182779", "name": "Pristine Dry Cleaners", "category": "trades", "subcategory": "Dry Cleaner & Laundry", "address": "47 Kensington Church Street", "postcode": null, "area_code": "W8", "local_authority": "Kensington and Chelsea", "claimed": false, "hygiene_rating": null, "website": "http://www.pristinedrycleaners.com/", "source": "OpenStreetMap"},
  {"hobble_id": "HBI-922811", "name": "Cafe Colbert", "subcategory": "Restaurant / Café", "address": "50-52 Sloane Square", "postcode": "SW1W 8AX", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-N8111404913", "name": "Everard Read", "category": "artists", "subcategory": "Art Gallery", "address": "80 Fulham Road", "postcode": null, "area_code": "SW3", "local_authority": "Kensington and Chelsea", "claimed": false, "hygiene_rating": null, "website": "https://www.everardlondon.com/", "source": "OpenStreetMap"},
  {"hobble_id": "HBI-1210109", "name": "Notting Hill Fish Shop", "subcategory": "Food & Convenience Shop", "address": "Ground Floor, 287-289 Westbourne Grove", "postcode": "W11 2QA", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-N7245240572", "name": "Golborne Dental Care", "category": "health", "subcategory": "Dentist", "address": "59 Golborne Road", "postcode": null, "area_code": "W10", "local_authority": "Kensington and Chelsea", "claimed": false, "hygiene_rating": null, "website": "https://www.golbornedentalcare.com/", "source": "OpenStreetMap"},
  {"hobble_id": "HBI-989202", "name": "Gelateria 3 Bis", "subcategory": "Takeaway / Sandwich Shop", "address": "178 Portobello Road", "postcode": "W11 2EB", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-N14048834502", "name": "Stone Fitness", "category": "health", "subcategory": "Gym & Fitness", "address": "10 Kendrick Mews", "postcode": "SW7 3HG", "area_code": "SW7", "local_authority": "Kensington and Chelsea", "claimed": false, "hygiene_rating": null, "website": "https://www.stonelondon.com/", "source": "OpenStreetMap"},
  {"hobble_id": "HBI-334884", "name": "Drayton Arms", "subcategory": "Pub / Bar / Club", "address": "153 Old Brompton Road", "postcode": "SW5 0LJ", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-N7484151000", "name": "Peach On The Hill", "category": "health", "subcategory": "Beauty Salon", "address": "140 Campden Hill Road", "postcode": null, "area_code": "W8", "local_authority": "Kensington and Chelsea", "claimed": false, "hygiene_rating": null, "website": "https://www.peachonthehill.com/", "source": "OpenStreetMap"}
];

window.HBI_SEED = [
  {
    slug: "hobble-tap", name: "Hobble Tap", category: "professional", type: "Hobble partner",
    area: "UK", tagline: "One tap shares everything.",
    about: "NFC tap cards and digital business profiles. One tap shares your contact details, website, socials and links — no app needed.",
    services: ["NFC business cards", "Digital profiles", "QR codes"],
    tags: ["nfc", "business cards", "digital profile"], hiring: false, sample: false,
    website: "https://hobbletap.com", email: "hellopaperlesssociety@gmail.com"
  }
];

/* None of these are on sale yet. The pricing page says so. */
window.HBI_PLANS = [
  { id: "starter",   name: "Starter",   price: 97,  summary: "Basic business presence",
    features: ["Business profile with your logo", "Help setting up your page", "Contact details & website link", "Social media links"] },
  { id: "unlimited", name: "Unlimited", price: 297, summary: "Expanded features and promotion", featured: true,
    features: ["Everything in Starter", "Photos, videos & updates", "Events, offers & promotions", "Promoted placement in search"] },
  { id: "pro",       name: "SAS Pro",   price: 497, summary: "Advanced business tools and services",
    features: ["Everything in Unlimited", "Business tools & apps from Think Tank", "Hiring & recruitment features", "Priority support"] }
];
