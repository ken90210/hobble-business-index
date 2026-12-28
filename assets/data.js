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
   copied from the live directory (hbi.listings). Opening one always reads the live record. */
window.HBI_AREA = { name: "Kensington and Chelsea", total: 1488 };
window.HBI_FEATURED = [
  {"hobble_id": "HBI-333455", "name": "Electric Diner", "subcategory": "Restaurant / Café", "address": "191B Portobello Road", "postcode": "W11 2ED", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-334403", "name": "Chelsea Potter", "subcategory": "Pub / Bar / Club", "address": "119 King's Road", "postcode": "SW3 4PL", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-909418", "name": "London Cheesemongers", "subcategory": "Food & Convenience Shop", "address": "251 Pavilion Road", "postcode": "SW1X 0BP", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-1646710", "name": "Hux Hotel", "subcategory": "Hotel / B&B", "address": "7-9 Kensington High Street", "postcode": "W8 5NP", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-837782", "name": "Taqueria", "subcategory": "Restaurant / Café", "address": "141-145 Westbourne Grove", "postcode": "W11 2RS", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-334183", "name": "The Elgin", "subcategory": "Pub / Bar / Club", "address": "96 Ladbroke Grove", "postcode": "W11 1PY", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-922811", "name": "Cafe Colbert", "subcategory": "Restaurant / Café", "address": "50-52 Sloane Square", "postcode": "SW1W 8AX", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-1210109", "name": "Notting Hill Fish Shop", "subcategory": "Food & Convenience Shop", "address": "Ground Floor, 287-289 Westbourne Grove", "postcode": "W11 2QA", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-989202", "name": "Gelateria 3 Bis", "subcategory": "Takeaway / Sandwich Shop", "address": "178 Portobello Road", "postcode": "W11 2EB", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-334884", "name": "Drayton Arms", "subcategory": "Pub / Bar / Club", "address": "153 Old Brompton Road", "postcode": "SW5 0LJ", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-927582", "name": "Panella London", "subcategory": "Restaurant / Café", "address": "13-15 Golborne Road", "postcode": "W10 5NY", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-334353", "name": "Ffiona", "subcategory": "Restaurant / Café", "address": "51 Kensington Church Street", "postcode": "W8 4BA", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-1384584", "name": "The Lost Poet", "subcategory": "Hotel / B&B", "address": "6 Portobello Road", "postcode": "W11 3DG", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-334862", "name": "Scalini", "subcategory": "Restaurant / Café", "address": "1-3 Walton Street", "postcode": "SW3 2JD", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-1760585", "name": "Notting Hill Bakery", "subcategory": "Food & Convenience Shop", "address": "Ground Floor, 283 Westbourne Grove", "postcode": "W11 2QA", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-1274410", "name": "Cafe Le Monde", "subcategory": "Restaurant / Café", "address": "56-56A Earl's Court Road", "postcode": "W8 6EJ", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-334640", "name": "Duke of Wellington PH", "subcategory": "Pub / Bar / Club", "address": "179 Portobello Road", "postcode": "W11 2ED", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-334457", "name": "Bosphorous Kebabs", "subcategory": "Takeaway / Sandwich Shop", "address": "59 Old Brompton Road", "postcode": "SW7 3JS", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-1764231", "name": "Pocket Coffee", "subcategory": "Restaurant / Café", "address": "Ground Floor, 172 Kensington Church Street", "postcode": "W8 4BN", "local_authority": "Kensington and Chelsea", "claimed": false},
  {"hobble_id": "HBI-334843", "name": "Nam Long Le Shaker", "subcategory": "Restaurant / Café", "address": "159 Old Brompton Road", "postcode": "SW5 0LJ", "local_authority": "Kensington and Chelsea", "claimed": false}
];

window.HBI_SEED = [
  {
    slug: "paperless-society", name: "Paperless Society", category: "professional", type: "Hobble partner",
    area: "UK", tagline: "The smarter way to go paperless.",
    about: "NFC tap cards and digital business profiles. One tap shares your contact details, website, socials and links — no app needed.",
    services: ["NFC business cards", "Digital profiles", "QR codes"],
    tags: ["nfc", "business cards", "digital profile"], hiring: false, sample: false,
    website: "https://www.paperlesssociety.co.uk", email: "hellopaperlesssociety@gmail.com"
  }
];

window.HBI_PLANS = [
  { id: "starter",   name: "Starter",   price: 97,  summary: "Basic business presence",
    features: ["Business profile with logo & description", "Category & location listing", "Contact details & website link", "Social media links"] },
  { id: "unlimited", name: "Unlimited", price: 297, summary: "Expanded features and promotion", featured: true,
    features: ["Everything in Starter", "Photos, videos & updates", "Events, offers & promotions", "Promoted placement in search"] },
  { id: "pro",       name: "SAS Pro",   price: 497, summary: "Advanced business tools and services",
    features: ["Everything in Unlimited", "Business tools & apps from Think Tank", "Hiring & recruitment features", "Priority support"] }
];
