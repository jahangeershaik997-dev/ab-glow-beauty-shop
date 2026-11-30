# Analytics: setup, events and reporting

Free Google tools only (GA4 + optional Meta Pixel). No paid service.

## 1. What is measured, and when
Scripts load **only** when all are true: the visitor tapped **Accept** on the analytics banner, the site is the production host (`NEXT_PUBLIC_PRODUCTION_URL`, default `https://ab-glow-beauty-shop.vercel.app`), and an ID is set. Previews, localhost and `/admin` never load them. "No thanks" loads nothing; "Analytics settings" in the footer reopens the choice, and **Withdraw** disables GA, revokes the Pixel and reloads the page.
Analytics consent is separate from WhatsApp order-update and marketing consent.

No names, phone numbers, addresses or messages are ever sent — only product ids, values, page paths, campaign tags and order ids.

| Event | Fires when | Notes |
|---|---|---|
| `campaign_landing` | First page view of a session that arrived with `utm_*` tags | Sent after consent if the visitor accepts later in the same session |
| `view_item`, `add_to_cart` | Product viewed / added | |
| `begin_checkout` | Checkout opened | Once per browser session per cart |
| `select_pickup` | Pickup chosen at checkout | |
| `whatsapp_click` | Any WhatsApp link tapped | Intent only — never counted as an order or sale |
| `generate_lead` | Enquiry/interest form **saved by the server** | Failed saves send nothing |
| `order_placed` | Order **saved by the server** (COD, pay at pickup, WhatsApp order that was recorded) | Once per order id |
| `purchase` | **Only** a server-verified online (Razorpay) payment | Once per order id (GA `transaction_id`, Meta `eventID`). COD/pickup payments are counted in the CRM as "money collected", not as GA purchases |

Events fired before the scripts load are queued and sent once ready.

## 2. Attribution saved in the CRM
First touch (`ab_utm`) and latest tagged visit (`ab_utm_latest`) are stored in the browser and saved with every order (`source`, `latestUtm`) and enquiry (`utm`, `latestUtm`). The customer's self-reported area is saved separately (`interestedArea`) and is never mixed with GA's approximate location.

## 3. Getting the IDs (owner does this; never paste them in chat)
- **NEXT_PUBLIC_GA_ID**: analytics.google.com → Admin → Create property ("AB Glow", India, INR) → Data streams → Web → site URL → copy the **Measurement ID** `G-XXXXXXX`.
- **NEXT_PUBLIC_META_PIXEL_ID** (optional): business.facebook.com → Events Manager → Connect data → Web → Meta Pixel → copy the numeric Dataset/Pixel ID.
- Add both in Vercel → Project → Settings → Environment Variables (**Production** only), then redeploy.

## 4. Reports inside the CRM (Marketing page, owner only)
The measurement ID only *sends* data. To *read* reports the server needs a free service account:
1. console.cloud.google.com → create a project → enable **Google Analytics Data API**.
2. IAM → Service accounts → create one (no roles needed) → Keys → Add key → JSON. Keep the file private.
3. GA4 → Admin → Property access management → add the service-account email as **Viewer**.
4. Vercel env vars (Production; server-only — no `NEXT_PUBLIC_` prefix):
   - `GA4_PROPERTY_ID` — numeric, from GA4 Admin → Property details
   - `GA4_CLIENT_EMAIL` — `client_email` from the JSON
   - `GA4_PRIVATE_KEY` — `private_key` from the JSON (paste as-is)
5. Redeploy. Until then the page shows **"Analytics setup pending"**.

Reports are cached for 15 minutes and show their update time. Numbers cover consented visitors only; ad blockers, private browsers and Google's privacy thresholds hide some visits, so real traffic is higher. Visitor counts are never estimated from orders. "Returning" = users − new users (approximate). City/region come from the network and may be "Unknown".
