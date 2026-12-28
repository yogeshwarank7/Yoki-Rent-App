# YOKI RentHub

Frontend-only rental marketplace with Next.js App Router, TypeScript, Tailwind CSS, Redux Toolkit, TanStack Query, Lucide and Inter. All prices are in INR.

## Run the packaged site

Use Node.js 22 or newer. In the extracted folder, run `node preview.cjs` and visit [the marketplace](http://127.0.0.1:3217/). The preview serves the included static export. Press Ctrl+C to stop it.

For development, run `npm ci`, then `npm run dev`. Run `npm run check` to check types and `npm run build` to regenerate `out`. Serve the export from a web root that supports directory indexes and serves .txt as text/plain.

## Super Admin

Open [the admin console](http://127.0.0.1:3217/admin). The sign-in form and overview share the same route, `/admin`. The marketplace does not link to this route. Signed-out visitors to management pages return to this form. After login, use the navigation to manage listings, bookings, users, reviews and settings.

## Guest and account flows

Visitors can browse, search, inspect listings, select dates and use the cart as guests. The wishlist, My bookings and checkout require sign-in. A pending favourite or selected checkout items follow the user through login or signup. Pickup and return days are both charged. Select the same date twice to book one day.

| Role | Sign in | Sign up | Workspace | Sample email |
| --- | --- | --- | --- | --- |
| Customer | [/login/](http://127.0.0.1:3217/login/) | /signup/ | /dashboard/ | customer@yoki.test |
| Vendor | [/vendor/login/](http://127.0.0.1:3217/vendor/login/) | /vendor/signup/ | /vendor/dashboard/ | vendor@yoki.test |
| Super admin | [/admin/](http://127.0.0.1:3217/admin) | Disabled | /admin/ | yoki@gmail.com |

The customer and vendor sample accounts use `RentHub!26`. Use the separately supplied admin password for the console. Use fictional data and test passwords only. The admin console has a separate session and no public signup. Marketplace and console logouts are independent.

- Rental links use `/rental/?id=p0`. Other marketplace pages include `/wishlist/`, `/cart/`, `/checkout/`, `/my-bookings/`, `/messages/`, `/list-item/` and `/profile/`.
- Vendor tools support uploads, pricing, instant booking, approval, editing, pausing and removal. For an approval test, disable instant booking on a listing and use a separate customer account in the same browser.
- Admin tools cover listings, bookings, customers and vendors, submitted reviews, categories, registration and booking availability. In the listing editor, select Active or Inactive and save changes. Inactive listings are hidden from discovery and cannot be booked. The editor’s back link returns to Listings without saving. Use the Removed filter in Listings to restore an item. Settings also control new reviews and chat. Changes apply to the local demo catalog.
- Bookings in pending or confirmed status reserve dates. Signed-in users can publish, edit or remove one review per rental on the item page, except on their own listings. The demo does not require proof of a completed booking. Returned bookings also offer a review action. Chat replies are simulated.

## Reports and location

The account menu links to the dashboard for the current role. Vendor analytics and CSV exports cover only the vendor’s own inventory and incoming bookings. Personal rentals remain under My bookings. Admin reports cover the whole marketplace. Summary counters and charts honour reduced-motion settings.

The overview uses this browser's records. Booked value includes confirmed and returned rentals, grouped by the date customers placed each booking. No payment is collected. The report period applies to the value chart. The CSV also includes all-time totals by category, city and booking status. New installations start without bookings.

Search by city, district, village, neighbourhood or Indian PIN code in the marketplace, listing editor and profile. You can also type a place name manually. The sample catalog covers 682 pickup markets. Nearby results use approximate straight-line distances and real pickup labels from the sample data. A place without local stock shows the closest matching markets when coordinates are available. Unresolved locations show alternatives labelled Across India.

Use **Use my current location** on HTTPS or localhost. When permission is granted, the browser compares the location in memory with approximate market boundaries. Outside these areas the app offers a nearby postal area for confirmation if available. Estimates with over 5 km of uncertainty require confirmation and those over 50 km are discarded. Postal lookup runs in a background worker. Similar rentals match the same category and selected location, defaulting to the viewed listing’s city when no preference has been set. It stores the selected place in the browser’s yoki-v2 record. RentHub does not store raw coordinates or send them to a geocoding service.

The on-demand directory in public/india.bin was adapted from the [GeoNames India postal code dataset](https://download.geonames.org/export/zip/IN.zip) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). It contains 155,542 records after deduplication, formatting, region name updates and gzip compression. The browser uses DecompressionStream to open it locally. Postal coordinates are approximate and the directory may contain omissions. The search supports manual entry if the directory is unavailable.

## Catalog and pagination

The storefront offers 12, 24 or 48 items per page. Inventory and admin records offer 10, 20, 50 or 100 per page. The footer shows the visible range and total. Search, filters and pickup location changes reset the page. The editor’s back link preserves the admin page number and page size. Older saved or booked sample listings are retained for continuity. Run ‘node --experimental-strip-types --test tests/discovery.mjs’ with Node 22.6+ for catalog and location checks.

## Navigation and feedback

Each Next.js route has a static entry point. Internal links use browser history and the mounted screen switcher in `app/screens.tsx`. Add new routes there as well as in the App Router. GSAP animates short gestures and status messages. A success animation loads Three.js on demand and projects a small particle burst to a 2D canvas. Reduced motion skips these effects.

### Shared buttons and notifications

Use `GSAPFlairButton` from `app/GSAPFlairButton.tsx` for primary actions. Supply `href` to render an internal link, or use standard button props. Use the control or icon variant for compact actions. Form actions retain native submit behavior. The shared top-right notifications in `app/motion.tsx` show outcomes with reduced-motion support. 

### Local account deletion

My profile includes a confirmation to delete the signed-in local account. This clears its library, messages, reviews and listings, cancels open bookings and unlinks the account from retained booking records. It affects this browser origin only. The admin console has a separate session. Run `node --experimental-strip-types --test tests/account.mjs tests/discovery.mjs` for the account and discovery checks.

## Backend integration

This static build has no secure authorization boundary. Browser state can be edited. Do not use the included accounts, browser-stored password verifiers or role checks for production access. Replace the sign-in logic in `app/auth.tsx` and session handling in `app/shell.tsx` with server-backed authentication. Enforce role and ownership checks on every server operation.

The 120 distinct product models in `public/catalog.json` provide names and illustrative images. `app/markets.ts` uses a deterministic selection to seed 16,428 sample listings across 682 markets with 24 or 36 items per market. Models and images recur across markets. Regenerate `public/markets.json` from the included postal data with `node --experimental-strip-types tests/build-markets.mjs`. Shared types and persisted state are in `app/model.ts`. Replace the local store writes with API mutations, validate availability and prices atomically at checkout, move uploads to object storage, and connect `app/messages.tsx` to a real message service. This build takes no payments.

Inventory changes, cart, wishlist, local accounts and bookings use browser local storage. Sessions and a pending vendor draft use session storage. Clearing site data resets the local demo. Marketplace changes sync across open tabs on the same origin. Different browsers and origins do not share state.


