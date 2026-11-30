# AB Glow CRM — staff guide

Open **/admin** on your phone (for example `https://ab-glow-beauty-shop.vercel.app/admin`) and sign in with your username and password.
Tip: in Chrome, use ⋮ → *Add to Home screen* so the CRM opens like an app.

All times are **India time (Asia/Kolkata)**.

---

## Owner (username `owner`)

You can do everything an operator can, plus:

| Task | Where |
| --- | --- |
| Add the operator account, disable it, reset its password | **Staff** |
| Change products, prices, photos, availability | **Products** |
| Store details, map pins, which pincodes each store serves, fees, cut-off time | **Branches & delivery** |
| Branch reports, 30%/70% shares | **Reports** |
| Download CSV (orders, customers, enquiries) | **Dashboard** → CSV buttons |
| Bring in website sign-ups saved before the CRM existed (once) | **Enquiries** → *Import earlier website sign-ups* |

**Adding the operator:** Staff → *Add operator* → name, username (e.g. `priya`), a password of 10+ characters.
Tell them the password in person or by phone, not over WhatsApp. If they leave or lose their phone, press **Disable**: they are signed out within 30 seconds.

Your own password is the `ADMIN_PASSWORD` setting in Vercel. Change it there and redeploy.

---

## Operator

### Every morning
1. **Dashboard**: check *New enquiries*, *Orders awaiting action* and *Follow-ups due today*.
2. **Follow-ups**: work through **Overdue** first, then **Today**.
3. **Orders**: move each order along: **New → Accepted → Packed → Dispatched → Delivered**.

### Orders
- Open an order to see the items, address, fees, discount, total and assigned store.
- **Status** and **Payment status** are separate. Delivered does **not** mean paid.
  Set payment to **Collected** only when the money is actually in hand (e.g. COD cash received).
- *To confirm* in the branch field means the website could not assign a store for that pincode. Call the customer, then choose a store under *Serving branch → Reassign*.
- If you see "Someone else changed this", reload and redo your change. Nothing was overwritten.

### Enquiries
- Website sign-ups appear automatically (source **Website**).
- Instagram DMs, WhatsApp chats, calls and walk-ins are **not** copied in automatically. Add them yourself: **Enquiries → Add enquiry**.
- Move the stage as you go: **New → Contacted → Interested → Converted** (or **Closed** if not interested).
- Always fill **Next action** and its date, so nothing is forgotten.
- When someone becomes a buyer, press **Create & link customer**.

### Customers
- Search by name or phone. Any format works: `98765 43210`, `+91…`, `0…`.
- Each phone number is one customer. Website orders update the customer automatically.
- Two separate consents:
  - **Order updates**: messages about their order.
  - **Marketing**: offers and new launches. Only send offers if this says **Yes**.
  If someone says "stop", untick it straight away and save.
- Use **Internal notes** for things like "prefers evening delivery". Customers never see notes.

### Follow-ups
- Add from a customer or enquiry page: due date/time, who does it, what to do.
- **WhatsApp** opens WhatsApp with a prepared message. Read it, edit it, then press send yourself. The CRM never sends anything on its own and does not send reminders. Check the Follow-ups page instead.
- Press **Mark done** when finished, or **Reschedule**.

### Good habits
- Do not share your password or let others use your account. Every change records who made it.
- Do not copy customer lists into personal WhatsApp groups or spreadsheets.
- If the screen says **"Not saved"**, the change did not go through. Try again in a minute; if it keeps failing, tell the owner.
