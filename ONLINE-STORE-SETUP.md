# Kaushal Vastralaya — Integrated Shopping + ERP

This release contains both connected applications:
- `ERP/Kaushal-vastralaya-main/` — billing, inventory, ledgers, reports and business cloud sync.
- `Shopping-App/Kaushal-Vastralaya-Shop/` — customer storefront and owner store admin.

## One Firebase Realtime Database powers the whole workflow
1. Owner signs into ERP with the configured owner account and creates products in Item Master.
2. ERP publishes product details, prices, images (HTTPS image URL), active state and calculated stock to `storefront/products`.
3. Storefront reads the live catalogue and metadata from the same Realtime Database.
4. Customer browses the public live catalogue, signs in at checkout, and places an order; the order is saved at `storeOrders/{customerUid}/{orderId}`.
5. ERP owner session listens to every customer order branch in real time, imports each order once into Sales / Online Orders, and writes the ERP import marker back to the same order.
6. ERP cloud sync publishes updated stock again, so the storefront reflects the new stock.

## Firebase setup
- Enable Firebase Authentication: Google provider (and Email/Password if used by ERP login).
- Add your deployed HTTPS domains to Authentication > Settings > Authorized domains.
- Enable Firebase Realtime Database in the same Firebase project.
- Publish `ERP/Kaushal-vastralaya-main/firebase-rtdb.rules.json` as the Realtime Database rules.
- No Firebase Storage product or Storage rules are used by this build.
- Both apps use the same `firebase-config.js`; keep the owner email consistent with the rules and `firebase-sync.js` / `admin.js`.

## Product images
Firebase Storage has been removed. Add a publicly accessible HTTPS image URL in Store Admin. The URL is stored in Realtime Database as a string; actual image bytes are hosted by that image provider. ERP-published image URLs are preserved when the catalogue is republished.

## Important production notes
- Store catalogue reads are public; customer orders are private to their customer and readable by the owner. Keep the database rules deployed exactly as supplied.
- Client-side stock checks are not atomic inventory reservations. For a public high-volume shop, add trusted server-side order validation and stock reservation (Cloud Functions or another trusted backend).
- UPI QR is only a payment request; payment status remains manual until verified.
- Firebase web config is a project identifier, not an authorization boundary. Database rules and Authentication are the security controls.
