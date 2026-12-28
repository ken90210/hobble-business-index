# Hobble Business Index (HBI)

HBI helps people find businesses, and businesses find customers. It's a searchable index of shops, trades, food, beauty, artists, makers and independent traders. It starts local and is built to grow across the UK and beyond. HBI is part of the Hobble ecosystem, alongside Think Tank, Creative Side Media and Paperless Society.

## What's in this first version

| Page | Route | What it does |
|---|---|---|
| Home | `#/` | Hero search, featured businesses, the two sides (public / businesses), categories, a recruitment teaser |
| Explore | `#/search` | Search by keyword and category, with an "only hiring" filter |
| Business profile | `#/b/<slug>` | About, services, updates, contact, follow and share |
| List your business | `#/join` | Sign-up form with a live preview that publishes a profile |
| Pricing | `#/pricing` | Starter £97 · Unlimited £297 · SAS Pro £497 (indicative founding prices) |
| Work | `#/work` | Explains the upcoming recruitment module |

The founding example businesses are loaded as **draft sample profiles**: Manny's, Jack, Rated Rich, Charlie, Plaster Craft, Kings Road, Bucci and Circle. Paperless Society is listed as a Hobble partner. Before going live, replace the sample text in `assets/data.js` with real details, and only after each business agrees to be listed.

Reduced motion is supported. When the visitor's device asks for less motion, cards fade in gently instead of sliding, and hover lifts are switched off.

## How it's built

Plain HTML, CSS and JavaScript with no build step, so it deploys to Vercel as a static site.

```
index.html          page shell (header, footer)
assets/styles.css   all styling
assets/data.js      categories, seed businesses, pricing plans
assets/store.js     data layer (the only file to change for a real database)
assets/app.js       pages, search, join form, follow/share
docs/BRIEF.md       the HBI master brief
```

**Run locally:** `python3 -m http.server` in this folder, then open http://localhost:8000.

**Deploy:** import the repo into Vercel. No settings are needed.

## Live directory

Search and the `#/l/<hobble-id>` listing pages read from the shared Hobble Supabase database (`hbi.listings`, 377,376 UK food, drink, shop and hotel businesses across England, Scotland, Wales and Northern Ireland from Food Standards Agency open data, OGL v3.0). The site calls two read-only functions, `hbi_search` (keyword plus area or postcode; very broad searches stop at 2,000 matches) and `hbi_listing` (one business by Hobble ID). The VR world can open the same listing by its Hobble ID. Row-level security means visitors can only read visible listings. The data credit in the footer is required by the licence.

## Static / 3D switch

The switch in the header changes between the text pages and a 3D street showing the same businesses and the same search. `assets/view-toggle.js` runs the switch, `assets/street.js` draws the street, and `assets/vendor/` holds three.js (MIT). The 3D files are only downloaded when the switch is turned on. The choice is remembered on the device. Reduced motion uses fades and steps instead of gliding. Arrow keys and Enter work for keyboards and TV remotes (`?tv=1` forces the lighter TV graphics), and a VR button appears where the browser supports a headset.

## Current limitation

New listings and follows are saved in the visitor's own browser (localStorage). Nobody else can see them yet. Every read and write goes through `assets/store.js`, so moving HBI onto its own Supabase project only changes that one file. HBI will get its own database and login, separate from the other Hobble apps.

## Next steps

1. Its own Supabase project: `businesses`, `follows` and `users` tables, plus business-owner login
2. Real profiles for the founding businesses (logos, photos, contact details)
3. Business dashboard: edit profile, post updates, offers and events
4. Stripe subscriptions once the billing period and plan inclusions are confirmed
5. Point `hobblebusinessindex.world` at the Vercel deployment
6. Later, as separate modules: HBI Work (CV upload, hiring flags, AI matching), and hand-offs to Creator, Creative Side Media and Paperless Society
