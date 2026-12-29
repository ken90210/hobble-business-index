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

The front page and home street show 20 real Kensington and Chelsea businesses from the live directory (`HBI_FEATURED` in `assets/data.js`). There are no sample or friends-and-family profiles.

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

Search and the `#/l/<hobble-id>` listing pages read from the shared Hobble Supabase database (`hbi.listings`, 377,376 UK food, drink, shop and hotel businesses across England, Scotland, Wales and Northern Ireland from Food Standards Agency open data, OGL v3.0). The site calls two read-only functions, `hbi_find` (everyday words plus area or postcode; very broad searches stop at 2,000 matches; teach it new words in `hbi.search_words` and `hbi.search_topics`) and `hbi_listing` (one business by Hobble ID). The VR world can open the same listing by its Hobble ID. Row-level security means visitors can only read visible listings. The data credit in the footer is required by the licence.

## Shopfronts, street and profiles

- `assets/shopfront.js` works out one shopfront per business from its name and type. Cards, profiles and the 3D street all use it, so a business looks the same everywhere. It is an illustration, never presented as a photo.
- `assets/street.js` draws the 3D street with three.js (`assets/vendor/`, MIT). It loads only when the switch in the header is turned on (`assets/view-toggle.js`).
- `#/street/<hobble-id>` puts a business on its own road beside its real neighbours, in house number order (odd left, even right), using the shared directory.
- Profiles show gaps as gaps. Food hygiene is the official FSA rating and is labelled as not being a customer review.
- "One business, everywhere on Hobble" links HBI, VR, Tap and Visibility by Hobble ID. Nothing is copied into a second database. If a profile has a `tap` name, its published Hobble Tap page (photo, buttons, links) is read through `get_public_profile`.
- Reduced motion uses fades and steps. `?tv=1` forces the lighter TV graphics. Slow devices drop resolution automatically.
- "Use my location" sends a rounded position to postcodes.io to find the postcode area, only when pressed.
- Sign fonts (Playfair Display, Oswald, Josefin Sans) are self-hosted under the SIL Open Font License. The QR code library is MIT.

## Sign-ups

The form at `#/join` calls `hbi_signup`, which checks the details and adds a **pending** row to `hbi.businesses`. Pending rows are hidden from the public. The email is never returned by any public function. Pressing send twice gives the same reference, and there are limits on how many sign-ups can arrive at once.

To approve or reject one, run this in the Supabase SQL editor (only the database owner can):

```sql
select ref_no, name, area, contact_email, claims_hobble_id from hbi.businesses where status = 'pending' and not is_sample;
select hbi.review_signup('HBI-000012', true);   -- false to reject
```

Approving makes the business public through `hbi_members`. If it claims an existing listing, that listing is marked "Verified by owner" and shows the owner's details, so check they really own it first. Follows are still saved in the visitor's own browser.

## Next steps

1. An approvals page and email alerts for new sign-ups, then business-owner login
2. Logo and photo uploads for approved businesses
3. Business dashboard: edit profile, post updates, offers and events
4. Stripe subscriptions once the billing period and plan inclusions are confirmed
5. Later, as separate modules: HBI Work (CV upload, hiring flags, AI matching), and hand-offs to Creator, Creative Side Media and Paperless Society

## Businesses from OpenStreetMap

- `hbi.places` holds 44,650 London businesses the food directory doesn't cover, and `hbi.place_contacts` has contact details for 11,611 it does (extract of 28 Dec 2026). They are separate tables from `hbi.listings` and sign-ups. `assets/places.js` turns everyday words into a question for `hbi_places_find`; `assets/store.js` joins the two lists.
- To refresh: download Greater London (.osm.pbf) from download.geofabrik.de and run `docs/osm/extract.py`, `docs/osm/build.py`, `docs/osm/load.py` (they need the current food register too; paths at the top). Loading needs a one-hour token in `hbi.import_tokens` and `grant execute on function public.hbi_import_places to anon`, taken away afterwards.
- Licence: ODbL. Keep the credit in the footer and on each listing, keep the list downloadable (`assets/data/openstreetmap-london.json.gz`), and keep it apart from sign-ups.
- IDs look like `HBI-N123` (from the OpenStreetMap id), so links stay the same when the list is refreshed.
- Sign-ups for these are linked through `hbi.businesses.claims_place_id`.

## Walk-in shops

- `assets/street.js` walks the way you face. Shops are solid; you go in through the door. The shop you're at gets a real room from `assets/interior.js` (furniture is an illustration by business type, photos and video only ever come from the owner).
- `#/street/<id>?in=1` opens straight inside a shop. `#/my-shop/<id>` lets anyone try photos and a welcome video on their own device, nothing is uploaded.
- An approved business gets a private link: `select hbi.shop_link('HBI-000012');`. A new link replaces the old one. Files go to the `hbi-shop-photos` and `hbi-shop-video` buckets through the `hbi-shop` edge function, records are in `hbi.shop_media`.
- To take something down: `delete from hbi.shop_media where path = '...'`, then remove the file in Supabase Storage.

## Approvals and alerts

- `#/admin` lists sign-ups. Sign in with a link emailed to the team inbox (one use, 15 minutes, then 30 days on that device). Approve, turn down, take off the site, or make an owner's private link.
- The `hbi-admin` edge function does the work and sends an email for every new sign-up (trigger `hbi_signup_alert`). The inbox is `HBI_ALERT_TO`, or `ORDER_ALERT_TO`, in the Supabase function secrets.
- The privacy page is drafted on the `privacy-page` branch: fill in the [brackets], have it checked, then publish.

## Sign up from a business card

- `assets/card.js` reads a photo of a card on the person's own device and fills in empty boxes on the sign-up form. The photo is never uploaded.
- Text is read by Tesseract.js (Apache 2.0) and QR codes by jsQR (Apache 2.0), both in `assets/vendor/`. They're only downloaded when somebody uses the button.

## Real shopfronts

- An owner can add a photo of the front and one of the inside (`#/my-shop`). The front photo replaces the drawing on cards and at the top of the page, inside the same frame: the shop's sign and colours. With no photo, or one that won't load, the drawing shows as before. Never use a photo without the business's permission.
- `coloursFrom` in `assets/shopfront.js` guesses the shopfront, wall and lettering colours from the photo, on the owner's device. The owner corrects them by tapping the photo. Lettering that would be hard to read is swapped for cream or near-black. The 3D street, cards and page all use them.
- Live in Supabase since 29 Dec 2026. The source is kept in `docs/sql/shop-photos.sql` and `docs/functions/hbi-shop.ts` (JWT check off; the function checks the owner's key itself).

## Web addresses and Google

- Each business has its own address: `/business/<name>/<HBI id>` (members without a listing: `/business/<name-ref>`). `api/page.js` writes these pages, `/london`, `/london/<borough>` and the site maps on the server; `vercel.json` maps the addresses. In a browser `assets/app.js` takes over. Old `#/l/...` links still work.
- `HBIRoute()` in `assets/store.js` says which page is showing, whichever way the address is written. Listen for `hbi:route`, not `hashchange`.
- The site map lists the borough pages, members and every Kensington and Chelsea business. Add borough slugs to `MAPPED` in `api/page.js` as their pages fill up.

## Boroughs and closed businesses

- `HBI_BOROUGHS` in `assets/data.js` feeds the front-page menu. The front-page picks for each borough are in `assets/data/london-front-page.json` (independent places with a top hygiene rating and a mix of types, chosen automatically).
- The `hbi-refresh` edge function compares one council's official food register with the directory: `{key, code, area, dry}`. Places that have gone become `closed` (hidden, not deleted), new ones are added, ratings are updated. If over 8% of a council's list would close at once it does nothing and leaves a note in `hbi.area_checks`. Claimed businesses are never closed automatically.
- It runs by itself: cron job `hbi-register-check`, every 5 minutes from 2:00 to 2:55 each night, one council a time, so the whole UK takes about a month. Results are in `hbi.area_checks` (`select * from hbi.area_checks where note is not null;` shows any that were skipped). To stop it: `select cron.unschedule('hbi-register-check');`. The key lives in the Supabase vault as `hbi_refresh_key`.
- OpenStreetMap businesses (hairdressers, gyms and so on) cover all of London and aren't part of the nightly check.
