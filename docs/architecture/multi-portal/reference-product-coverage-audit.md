# Reference Product Coverage Audit

This audit checks the requested product categories against the current
monolith, shared packages, and eight standalone portal repositories. “Covered”
means Mana has a related workflow. It does not mean Mana integrates with, or
matches the full feature set of, the named product.

| Requested reference | Local coverage | Status | Evidence and main gap |
| --- | --- | --- | --- |
| MediBuddy, Practo, Cal Buddy, Health Mitra, Smart Health | Healthcare office operations, healthguard/incident workflows, health dashboard and telehealth components | **Partial** | `src/app/routes.tsx` has `/health`, `/healthguard`, `/healthcare`, and video-room routes. The standalone Healthcare portal is office-scoped; patient/provider marketplace, clinical records, caregiver consent and telehealth parity remain open. No named service integration found. |
| ERP | Society finance, billing, procurement, audit and CPOS modules | **Partial** | `/finance/society-erp`, `/cpos`, `/erp/audit`; existing gap audit records parallel ledgers and reconciliation work. This is community ERP coverage, not a unified general-purpose ERP. |
| CRM | CPOS CRM pipeline, leads, analytics, broker, approvals, drip sequences and reports | **Partial** | `/cpos/crm/**` is present in `src/app/routes.tsx`; it is property/community sales oriented and has not been extracted to the standalone portals. |
| Vyapar | Billing, finance, vendor and ledger workflows | **Partial** | Society finance and KhataBook exist; no full small-business GST/accounting/inventory parity or Vyapar integration is established. |
| PhonePe | UPI checkout/deep-link fields and payment options in selected flows | **Partial** | Payment UI and `phone_pe_url` consumers exist. This is a payment method/intent in some flows, not a PhonePe wallet, merchant, settlement or API integration across Mana. |
| Zepto | Marketplace, food ordering, pantry and group-buying surfaces | **Partial** | The monolith has `/food/**`, marketplace and group-buy routes. No verified rapid-grocery fulfillment, store picking, delivery dispatch or live ETA system. |
| Zomato | Restaurant/food ordering and dining reservation surfaces | **Partial** | `/food/**` and food operations exist. No verified third-party restaurant network or end-to-end delivery fleet parity. |
| Eventify | Event creation, schedules, registration, access, operations, media and reports | **Partial** | The monolith has extensive `/events/**` routes. Community Admin and Resident portals extract selected event workflows; the full event suite is not yet split out. |
| CricHeroes | Tournament, player, team, schedule, scoring and sports administration workflows | **Partial** | Sports modules and `mana-sports-portal` cover substantial workflows. `docs/REMAINING_GAPS.md` explicitly records live streaming and AI highlights/clips as missing; some sports workflows remain in the monolith. |
| Flight Booking | Flight search, fare quote, passenger details and booking UI/service | **Prototype; backend required** | `src/app/components/trips/FlightSearchTab.tsx` and `src/services/trips/flightService.ts` exist. The fabricated search, fare and booking fallbacks have been removed in [PR #580](https://github.com/manacommunityapp/mana-community-app/pull/580); the UI now fails closed until a real airline-backed API is configured. Do not treat it as live booking yet. |
| Rapido | Community trips, rides/carpool and school bus workflows | **Partial** | `/trips`, `/commute/rides`, `/carpool`, and bus tracking exist. No bike-taxi dispatch, driver marketplace or Rapido integration found. |
| Khatabook | Personal/vendor party ledgers and entries | **Partial** | `src/pages/finance/KhataBook.tsx` and `khatabookService` exist. It does not establish complete standalone small-business bookkeeping, GST and collections parity. |
| Group Buying | Community deals, demand board, tiers, baskets, orders, pickup and disputes | **Partial** | `/group-buying/**` is broad in the monolith. The standalone Resident/Vendor portals do not yet provide full parity for the group-buy workflow. |
| Expense Manager | Finance expense, asset and sports expense workflows | **Partial** | Expense entry/upload and finance reporting exist in specific areas. A unified personal and business expense product with receipts, policy and approval parity is not established. |
| DiscountMitra | Deals, vouchers, festival offers and group-buy deals | **Partial** | Deals and voucher surfaces exist; no broad external coupon aggregation/redemption network or DiscountMitra integration found. |
| Power2SME | Vendor procurement, supplier RFQs and community purchasing | **Partial** | Procurement/RFQ and vendor workflows exist. No broad SME sourcing marketplace, credit or Power2SME integration found. |
| BookMyStall | Event discovery and stall booking | **Missing** | Event management exists, but no exhibitor stall inventory, stall map, organizer marketplace or stall booking/payment flow was found. BookMyStall’s site distinguishes exhibition-stall booking, ticket selling and venue listing. |
| Truein | Guard roster, duty scheduling and staff/operations workflows | **Partial** | Operations has roster and shift scheduling. The local app does not show Truein-style face-verified/geofenced clock-ins, offline attendance, timesheets or payroll integration. |
| MKit | ManaKit dashboard and tools | **Partial** | `/mkit` and public aliases exist behind the ManaKit module gate. Tool coverage and standalone access parity need a separate inventory. |
| WashCaro | Vehicle-care bookings and vendor operations | **Partial** | Vehicle-care admin/vendor pages and a WashCaro-related automation reconciler exist. Confirm live provider integration, plan/catalog ownership and end-to-end booking/payment behavior. |
| CityPins | Local discovery/pins | **Unverified / partial** | Mana has Discover, directories, community listings and location-aware workflows, but no verified CityPins-style public pin publishing, city feed, credits or moderation parity. |
| EduSys ERP | Education institution ERP | **Partial** | Education hub, applications, school routes and school-bus workflows exist. The code does not establish full SIS, fee collection, LMS, exams, library and multi-institute ERP parity. |

## Conclusion

The names cover several different product families, and many related Mana
features are already present in the monolith. Most are **partial**, not complete
equivalents, and the independent portals are further behind the monolith. The
largest concrete gaps from this list are BookMyStall-style exhibition stall
booking, full Truein attendance, EduSys-level school ERP, live flight booking,
full patient/telehealth healthcare workflows, and broad delivery/ride-hailing
integrations. These should be treated as separate product decisions and
backlog items, not assumed to be delivered by similarly named screens.

External product references checked: [BookMyStall](https://www.bookmystall.in/),
[Truein](https://truein.com/), [EduSys ERP](https://www.edusyserp.com/en-in/).
