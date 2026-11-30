# AB Glow and Beauty Cream™ (abglow.shop)

*Where glow meets true beauty.*

The production website for AB Glow, built with Next.js 15 (App Router), TypeScript and Tailwind CSS. Vercel deploys it automatically from `main`.

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in what you have; everything is optional
npm run dev                  # http://localhost:3000
npm run build                # always run before pushing
```

## Where things live

| What | File |
| --- | --- |
| Fees, coupon, WhatsApp number, cut-off time, COD on/off, revenue split, popup timing | `config/site.ts` |
| Products | `data/products.ts` |
| Stores (phones, addresses, coordinates, Maps links) | `data/branches.ts` |
| Delivery pincodes and the pincode → store map | `data/delivery.ts` |
| Google Sheet script | `docs/google-sheet-webhook.gs` |

## Environment variables (Vercel → Settings → Environment Variables)

| Name | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://abglow.shop` (used for SEO and the sitemap) |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Razorpay key id (`rzp_test_…` or `rzp_live_…`) |
| `RAZORPAY_KEY_SECRET` | Razorpay key secret (server only) |
| `GOOGLE_SHEET_WEBHOOK_URL` | Apps Script web app URL (`…/exec`) |
| `GOOGLE_SHEET_WEBHOOK_SECRET` | Optional shared secret. Must match `SECRET` in the script |
| `NEXT_PUBLIC_GA_ID` | Google Analytics 4 id (`G-XXXX`). GA4 loads only if this is set |
| `NEXT_PUBLIC_META_PIXEL_ID` | Meta Pixel id. The pixel loads only if this is set |

After changing env vars, redeploy (Vercel → Deployments → Redeploy).

If the Razorpay keys are missing, checkout offers **Order on WhatsApp** (opens wa.me with the full order filled in) and **Cash on delivery**.

## Adding products and photos

1. Put the photo in `public/products/`, e.g. `public/products/glow-gold.jpg`. Square, about 1200×1200, JPG or WebP.
2. In `data/products.ts`, set `image: "/products/glow-gold.jpg"`.
3. To add a product, copy an existing entry and give it a unique `slug`.
4. Soaps and face washes are placeholders with `price: null, hidden: true`. To show one, set a price and `hidden: false`.
5. `status: "coming-soon"` shows the product but blocks ordering (used for Glow Royale).
6. Never use the words fairness, whitening, cure or guaranteed in product copy.

## Stores and delivery

- Fill `lat`, `lng` and `mapsUrl` in `data/branches.ts` (right-click a place in Google Maps to copy its coordinates). With coordinates set, "Use my location" picks the nearest store by distance. Without them, the pincode map in `data/delivery.ts` decides.
- Allowed areas: Hyderabad pincodes 500001–500100, plus `extraHyderabadPincodes`, plus `nizamabadPincodes` (always served by the Nizamabad store). Everything else shows "Not delivering here yet".
- Orders placed after `cutoffHour` (18:00 IST) show "Delivered tomorrow morning".

## Connecting the Google Sheet

Follow the steps at the top of `docs/google-sheet-webhook.gs`. In short: create a Sheet, paste the script into Extensions → Apps Script, deploy it as a web app with access set to "Anyone", then set `GOOGLE_SHEET_WEBHOOK_URL` in Vercel.

- Orders go to the **Orders** tab with status "New" and the 30% / 70% share columns.
- Popup sign-ups go to the **Leads** tab.
- The `ABWEB100` one-per-number rule checks the Orders tab. To let a customer use it again, set that order's status to `Cancelled`.

## Switching Razorpay to live

1. Complete KYC in the Razorpay dashboard and switch to **Live mode**.
2. Settings → API Keys → Generate live key.
3. In Vercel, replace `NEXT_PUBLIC_RAZORPAY_KEY_ID` (now `rzp_live_…`) and `RAZORPAY_KEY_SECRET` for **Production**, then redeploy.
4. Place one small real order to confirm it works.

To test in test mode, use UPI id `success@razorpay` or card `4111 1111 1111 1111` with any future expiry and CVV.

## App (PWA)

The site can be installed from the phone browser. Icons are in `public/icons/` (gold "AB" placeholders). Replace them with same-size PNGs. If you change cached pages, bump `VERSION` in `public/sw.js`.

## Analytics events

`view_item`, `add_to_cart`, `begin_checkout`, `purchase` and `generate_lead` are sent to GA4, and the matching standard events to Meta Pixel. The UTM source is saved on the first visit and attached to every order and lead.
