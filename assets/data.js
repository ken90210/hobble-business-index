/* HBI seed data.
   These are DRAFT sample profiles based on the founding examples in the HBI brief.
   Descriptions are placeholders — replace with each business's real details
   (and real contact info) once they've agreed to be listed. */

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

window.HBI_SEED = [
  {
    slug: "mannys", name: "Manny's", category: "shops", type: "Local shop",
    area: "London", tagline: "Your local shop, done properly.",
    about: "A neighbourhood shop at the heart of the community. Sample profile — real details to follow.",
    services: ["Everyday essentials", "Local favourites", "Friendly service"],
    tags: ["shop", "convenience", "local"], hiring: false, sample: true
  },
  {
    slug: "jack", name: "Jack", category: "trades", type: "Tradesperson",
    area: "London", tagline: "Reliable trade work, no fuss.",
    about: "An independent tradesperson taking on local jobs. Sample profile — real details to follow.",
    services: ["Repairs", "Installations", "Free quotes"],
    tags: ["trades", "repairs", "home"], hiring: true, sample: true
  },
  {
    slug: "rated-rich", name: "Rated Rich", category: "health", type: "Fitness",
    area: "London", tagline: "Train with purpose.",
    about: "Fitness coaching and training sessions. Sample profile — real details to follow.",
    services: ["Personal training", "Group sessions", "Programmes"],
    tags: ["fitness", "personal trainer", "gym"], hiring: false, sample: true
  },
  {
    slug: "charlie", name: "Charlie", category: "general", type: "Independent",
    area: "London", tagline: "Independent and proud of it.",
    about: "An independent trader building something of their own. Sample profile — real details to follow.",
    services: ["Independent trading", "Made to order"],
    tags: ["independent", "trader"], hiring: false, sample: true
  },
  {
    slug: "plaster-craft", name: "Plaster Craft", category: "trades", type: "Established & new business",
    area: "London", tagline: "Smooth finishes, sharp results.",
    about: "Plastering and finishing work for homes and businesses. Sample profile — real details to follow.",
    services: ["Plastering", "Skimming", "Repairs"],
    tags: ["plastering", "builder", "renovation"], hiring: true, sample: true
  },
  {
    slug: "kings-road", name: "Kings Road", category: "local", type: "Road & local area",
    area: "Chelsea, London", tagline: "Explore the businesses along the road.",
    about: "A local area page that gathers the shops, cafés and services on one road — a different way to discover what's around you.",
    services: ["Shops", "Food & drink", "Services"],
    tags: ["high street", "area", "chelsea"], hiring: false, sample: true
  },
  {
    slug: "bucci", name: "Bucci", category: "food", type: "Restaurant & bar",
    area: "London", tagline: "Good food, good company.",
    about: "Restaurant and bar. Sample profile — real details to follow.",
    services: ["Dine in", "Drinks", "Bookings"],
    tags: ["restaurant", "bar", "food"], hiring: true, sample: true
  },
  {
    slug: "circle", name: "Circle", category: "artists", type: "Handmade",
    area: "London", tagline: "Handmade, one piece at a time.",
    about: "Handmade pieces from an independent maker. Sample profile — real details to follow.",
    services: ["Handmade goods", "Commissions", "Gifts"],
    tags: ["handmade", "maker", "gifts"], hiring: false, sample: true
  },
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
