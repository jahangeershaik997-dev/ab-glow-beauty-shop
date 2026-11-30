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
| `GOOGLE_SHEET_WEBHOOK_URL` | Apps Script web app URL (`…/exec`). Stores orders, leads, products, branches, settings |
| `GOOGLE_SHEET_WEBHOOK_SECRET` | Must equal the `SECRET` script property in Apps Script. Required for the dashboard |
| `ADMIN_PASSWORD` | Password for the **owner** account (username `owner`), 12+ characters |
| `ADMIN_OWNER_NAME` | Optional display name for the owner (default "Owner") |
| `ADMIN_SESSION_SECRET` | 32+ random characters used to sign admin sessions. Changing it signs everyone out |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Razorpay keys (online payment shows only when these **and** the Sheet are set) |
| `NEXT_PUBLIC_GA_ID` / `NEXT_PUBLIC_META_PIXEL_ID` | Optional analytics |

After changing env vars, redeploy (Vercel → Deployments → Redeploy). Generate a secret with `openssl rand -base64 48`.

Without the Sheet: the shop still works with the built-in products, but checkout offers **only "Order on WhatsApp"** (COD and online orders need somewhere to be saved), the popup is hidden, and `/admin` shows "Setup required".

## CRM (`/admin`)

Two roles, enforced on the server for every API call:

- **Owner** (username `owner`, password = `ADMIN_PASSWORD`): everything, including staff accounts, products, branches, delivery settings, reports and CSV export.
- **Operator** (created by the owner under *Staff*; scrypt-hashed password stored in the Sheet): customers, enquiries, orders and follow-ups.

There is no public registration. Disabling an operator or resetting their password ends their sessions within 30 seconds.
Customers, enquiries and follow-ups live in the Sheet's Customers, Enquiries and FollowUps tabs. Website orders create or update the customer (matched by 10-digit phone), and website sign-ups become enquiries.
Nothing is sent to customers automatically. See `docs/STAFF-GUIDE.md` for the day-to-day guide.

**Upgrading the Apps Script to v3:** paste the new `docs/google-sheet-webhook.gs` over the old code, then Deploy → Manage deployments → Edit → Version: *New version* → Deploy. The URL stays the same, and existing rows are kept; new tabs and columns are added automatically.

## Owner dashboard pages

Overview, Orders (status, payment status, branch reassignment, notes, history), Products, Branches & delivery (map pins, pincode coverage, fees, delivery-check tool), Customers & leads, Reports with CSV export.

- Data lives in the Google Sheet. Edits use version checks: if two people edit the same thing, the second save is refused instead of overwriting.
- "Money collected" counts only verified online payments and orders you mark **Collected**. Delivered ≠ paid.
- 30% / 70% shares are recorded at order time on the order total (items + delivery + cold pack + COD fee − discount).

## Delivery assignment (no default branch)

- A pincode gets a **Serving branch** only if it is listed in *Pincode coverage*. Other Hyderabad/Nizamabad pincodes show "Please contact us to confirm delivery to this pincode." and can order only via WhatsApp.
- "Use my location" picks a **Nearest branch** (straight-line, approximate) only when every active branch in that city has **verified** coordinates, and only within the delivery radius.
- Nizamabad pincodes can only be served by Nizamabad branches. The server recomputes the branch for every order.

## Adding products and photos

Once the Sheet is connected, edit products in `/admin → Products` (image = `/products/<file>.jpg` committed to the repo, or a direct https image link, checked on save). Before that, edit the defaults below.

1. Put the photo in `public/products/`, e.g. `public/products/glow-gold.jpg`. Square, about 1200×1200, JPG or WebP.
2. In `data/products.ts`, set `image: "/products/glow-gold.jpg"`.
3. To add a product, copy an existing entry and give it a unique `slug`.
4. Soaps and face washes are placeholders with `price: null, hidden: true`. To show one, set a price and `hidden: false`.
5. `status: "coming-soon"` shows the product but blocks ordering (used for Glow Royale).
6. Never use the words fairness, whitening, cure or guaranteed in product copy.

## Stores and delivery

Manage branches, verified coordinates, coverage and fees in `/admin → Branches & delivery`. The files in `/data` are only the defaults used before the Sheet is connected.

## Connecting the Google Sheet

Follow the steps at the top of `docs/google-sheet-webhook.gs`: paste the script into Extensions → Apps Script, add a `SECRET` script property, deploy as a web app (Execute as: Me, access: Anyone), set `GOOGLE_SHEET_WEBHOOK_URL` and `GOOGLE_SHEET_WEBHOOK_SECRET` in Vercel, redeploy, then click "Copy defaults into the Sheet" in `/admin`.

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
