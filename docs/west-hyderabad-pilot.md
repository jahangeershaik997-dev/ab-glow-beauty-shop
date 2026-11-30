# West Hyderabad 30-day pilot — Kukatpally · KPHB · Miyapur · Gachibowli · Kondapur

Status: **draft for owner review**. Nothing here has been sent, bought or published.
Rules for all copy: no claims of fairness, whitening, cure or guaranteed results; no invented reviews or endorsements; say "same-day delivery" only for pincodes with a confirmed serving branch.

---

## 0. Gate checks before Day 1 (must all be "yes")
- [ ] Villa checks passed (see `villa-pickup-checklist.md`), or pilot runs delivery/enquiry-only
- [ ] Decided which branch (if any) delivers to these pincodes; entered in /admin → Pincode coverage
- [ ] Pincodes confirmed: Kukatpally 500072, KPHB 500085, Miyapur 500049, Gachibowli 500032, Kondapur 500084
- [ ] Fees decided: delivery fee for West Hyderabad, pickup charge, cold-pack on pickup (yes/no)
- [ ] Cost worksheet filled with real numbers (`pilot-cost-worksheet.csv`); offer passes the margin check
- [ ] GA4 + Meta Pixel IDs added in Vercel (optional but needed to measure ads)

Until coverage is confirmed, every message uses **enquiry wording**: "Tell us where you are — we'll confirm what's possible for your address."

---

## 1. Audiences and angles
| Audience | Where they are | What they care about | Angle (no medical/fairness claims) |
|---|---|---|---|
| IT professionals (Gachibowli, Kondapur, Madhapur edge) | Office commutes, gated communities | Time, low effort, quality | "A 1-minute night routine that fits a 10-hour day" |
| Adult students (KPHB, JNTU area) | Instagram, college groups | Price, trends, friends' picks | Entry product (Glow Classic), share-with-a-friend offer |
| Young families (Kukatpally, Miyapur) | Apartment WhatsApp groups | Trust, safety, convenience | Patch-test guidance, cold-packed freshness, local pickup |

## 2. Instagram content (4 posts/week for 4 weeks)
| Week | Reels | Stories |
|---|---|---|
| 1 | "Fresh, packed cold": packing a jar with an ice pack · Brand story: 7 stores, now asking West Hyderabad | Poll: "Which area are you in?" (5 areas) · link sticker to /pickup/west-hyderabad |
| 2 | 20-second night routine (Cleanse → Apply → Glow) · "Which cream is for me?" (Classic vs Plus vs Gold) | Q&A box: questions about routine and storage |
| 3 | Behind the scenes at a store · customer unboxing (with written permission only) | Countdown/update on West Hyderabad availability |
| 4 | Recap of what's available in each area (only confirmed facts) · creator collab (if agreed) | Reminder of offer expiry date |

Every link uses the campaign builder (/admin → Campaign links), e.g. `utm_source=instagram&utm_medium=social&utm_campaign=west_hyderabad_pilot&area=Kukatpally`.

## 3. Local creator & community account types (no names; approach only with owner approval)
- Hyderabad lifestyle/food creators with 5k–50k followers who post from Kukatpally / KPHB / Gachibowli
- Skincare-routine creators who already disclose ads (#ad / Paid partnership)
- Apartment-community pages and resident-association Instagram/WhatsApp admins
- College club pages near JNTU (events, fests) — only for age-appropriate (18+) promotion
- Women's professional networks / office wellness groups in the IT corridor

Terms for any creator: free product + personal code; disclosure required; no scripted claims; they share only their honest experience.

## 4. Outreach drafts (owner sends personally after approval)

**Apartment association / community admin**
> Hello! I'm [name] from AB Glow and Beauty Cream™, a Hyderabad skincare brand with 7 stores. We're looking at how to serve [community name] residents in West Hyderabad more easily. Would you be open to sharing a short note with residents? Anyone interested can leave their details here: [tagged link]. We won't message anyone who hasn't asked us to. Thank you!

**Office / HR wellness contact**
> Hi [name], I run AB Glow, a Hyderabad skincare brand. We're piloting easier access for people working around [area]. If it suits your team, we'd be happy to share a short note your colleagues can opt into: [tagged link]. No obligation, and no messages unless someone asks us to get in touch.

## 5. Offers (every offer needs eligibility, expiry and a margin check in the worksheet)
| Offer | Eligibility | Expiry | Check before using |
|---|---|---|---|
| ₹100 off first order (existing ABWEB100) | First order per mobile number, subtotal ≥ ₹500 | End of pilot (Day 30) | Margin after ₹100 + fees stays positive on Glow Classic |
| Free pickup charge for first 2 weeks | Pickup orders only, once pickup is operational | Day 14 | Pickup cost per order covered by margin |
| Refer-a-friend: both get ₹100 off | Friend's first order, referrer's next order | Day 30 | Two discounts on one sale — check combined margin |

Never stack more than one discount per order. Do not advertise an offer for pickup before pickup is operational.

## 6. Kukatpally landing page
Draft built at `/areas/kukatpally` (noindex, not in sitemap). It automatically switches its headline to "Same-day delivery in Kukatpally" **only** when 500072 and 500085 have a serving branch in Pincode coverage. Publish by setting `published: true` in `data/areas.ts` after you review the copy.

## 7. Risks and mitigations
| Risk | What could go wrong | Mitigation |
|---|---|---|
| Traffic | Old City → West Hyderabad can take 60–90 min at peak | Promise delivery only after a test run at peak hours; prefer pickup or a West-side branch |
| Refrigeration | Cream kept warm > 7–8 hours can spoil | Fridge with thermometer at the villa; ice packs on every handover; daily temperature log |
| Stock | Wrong or empty stock at the villa | Small fixed stock list; staff confirm stock before "Ready for pickup" (the CRM enforces this tick) |
| Spoilage | Uncollected orders sit too long | Collection window (e.g. 48 h); reminder message; return to fridge stock or cancel |
| Collection | Strangers at a residential gate; safety | Confirmed-orders-only; fixed hours; order number check; never share exact address publicly until approved |
| Payment | Cash handling at the gate | UPI preferred; staff mark "Collected" payment only when money is received |
| Claims | Over-promising in ads | Use only confirmed facts; no skin-colour or medical claims |

## 8. What to measure (weekly, in /admin)
- Enquiries by area and campaign (Enquiries list shows area + campaign)
- Orders by campaign (dashboard "Orders by campaign"), delivery vs pickup
- Conversion: enquiries → orders; cost per order vs worksheet
- Uncollected or cancelled pickup orders
