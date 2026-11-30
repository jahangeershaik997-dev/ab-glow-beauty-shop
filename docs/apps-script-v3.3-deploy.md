# Apps Script v3.3 — review, deployment order, backup and rollback

**Do not deploy to production until the owner approves.** Test on a copy first.

## What changes from v3.2
- Orders: new columns `fulfilment`, `pickupFee`, `latestUtm`, `interestedArea` (appended at the right; existing columns untouched).
- Leads/Enquiries: new `area`, `utm`, `latestUtm`.
- New tab **PickupPoints** (created automatically on first use) and action `savePickupPoints`.
- Order statuses gain `Ready for pickup` and `Collected`.
- `getStore` / `getAll` also return `pickupPoints` (empty list if the tab is missing).

## Compatibility
- `sheet_()` only **adds** missing header columns; it never removes or reorders. Old rows simply have blanks in new columns.
- Old orders with no `fulfilment` are read as **delivery** by the website; blanks become 0/"" — readable and editable.
- An older website (before this branch) ignores the extra fields and keeps working with v3.3.
- The new website against the **old** v3.2 script: reads work; saving pickup points shows "update the Apps Script to v3.3 first"; pickup checkout is impossible anyway because no pickup point is Ready.
- Safe order: **script first, website second**.

## Steps
1. **Backup**: Google Sheet → File → Make a copy (name it `AB Glow backup YYYY-MM-DD`). Also in Apps Script → Project history note the current version number.
2. **Preview test**: make a second copy of the Sheet for preview, open Extensions → Apps Script on the copy, paste `docs/google-sheet-webhook.gs`, set its own `SECRET`, Deploy → New deployment → Web app. Put that URL/secret in Vercel as `GOOGLE_SHEET_WEBHOOK_URL_PREVIEW` / `GOOGLE_SHEET_WEBHOOK_SECRET_PREVIEW` (**Preview** environment only). Test the preview site.
3. **Production (after approval)**: on the live Sheet's Apps Script, paste the file → Deploy → Manage deployments → pencil → Version: **New version** → Deploy. The URL stays the same.
4. Merge the website to main (separate approval).

## Rollback
- Script: Deploy → Manage deployments → pencil → choose the previous version → Deploy. Extra columns/tab can stay; old code ignores them.
- Data: restore from the copy made in step 1 only if rows were damaged (they are never deleted by v3.3).
- Website: Vercel → Deployments → previous production deployment → Promote (Instant Rollback).
