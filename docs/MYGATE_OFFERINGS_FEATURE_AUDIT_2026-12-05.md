# Mygate offerings vs Mana: feature-by-feature audit

**Date:** 5 December 2026
**Reference:** [mygate.com/offerings](https://mygate.com/offerings/), all 19 table-of-contents areas, each item with its description.

## What was checked

| Code base | Commit | Note |
|---|---|---|
| Web (`mana-community-app`) | `f4f4b136` | Level with `origin/main` |
| Backend (`mana-community-service`) | `c77fc98d` | Local `origin/main` (`e260fe89`) differs in main code only in `SecurityConfig.java` |
| Mobile (`mana-community-mobile`) | `8e03661` | Branch `feat/erp-p2-contract-alignment`, 1 ahead and 2 behind local `origin/main` |

This is a **reading of the source code**. Nothing was run, no staging or production system was checked, and no provider credentials were tested. A finding marked as a bug is what the code says will happen; confirm it with a test before and after fixing. "Missing" means searches and reading found no implementation.

## Status key

| Mark | Meaning |
|---|---|
| ✅ Built | Server logic exists and a web or mobile screen is connected to it |
| 🟡 Partial | Covers only part of Mygate's description |
| ⚠️ Hollow | A screen, API or model exists but the promised effect does not happen (simulated, log-only, broken connection or bug) |
| ❌ Missing | No implementation found |
| ➖ Not code | Needs contracts, operations, infrastructure evidence or certificates |

## Scorecard

| Area | Items | ✅ | 🟡 | ⚠️ | ❌ | ➖ |
|---|---|---|---|---|---|---|
| 1. Accounting ERP | 62 | 8 | 40 | 2 | 11 | 1 |
| 2. Payment infrastructure | 8 | 3 | 1 | 1 | 0 | 3 |
| 3. Communications | 14 | 6 | 6 | 0 | 2 | 0 |
| 4. Amenities | 23 | 7 | 9 | 1 | 6 | 0 |
| 5. Digital helpdesk | 14 | 3 | 8 | 0 | 3 | 0 |
| 6. Asset and inventory management | 18 | 3 | 10 | 2 | 3 | 0 |
| 7. Security features for residents | 16 | 4 | 6 | 3 | 3 | 0 |
| 8. Security features for admins | 6 | 1 | 2 | 1 | 2 | 0 |
| 9. Security features for guards | 15 | 2 | 5 | 5 | 3 | 0 |
| 10. Vehicle and parking | 6 | 2 | 3 | 1 | 0 | 0 |
| 11. Admin dashboard | 17 | 6 | 7 | 2 | 2 | 0 |
| 12. Admin roles and access control | 10 | 1 | 6 | 0 | 3 | 0 |
| 13. Pet directory | 5 | 1 | 3 | 0 | 1 | 0 |
| 14. Marketplace and eCommerce | 10 | 5 | 3 | 0 | 2 | 0 |
| 15. Integrations and partnerships | 6 | 1 | 4 | 0 | 1 | 0 |
| 16. Data security and privacy | 10 | 0 | 4 | 0 | 1 | 5 |
| 17. Interfaces | 4 | 2 | 2 | 0 | 0 | 0 |
| 18. Services and training | 3 | 0 | 0 | 0 | 0 | 3 |
| 19. COVID safety features (legacy, treat as optional) | 9 | 1 | 1 | 0 | 7 | 0 |
| **Total** | **256** | **56** | **120** | **18** | **50** | **12** |

## Fix status for the 20 faults (5 December 2026)

Fixes are committed locally, not pushed: backend and mobile on `claude/mygate-audit-fixes` (worktrees under `.claude/worktrees/mygate-audit-fixes`), web on `claude/mygate-offerings-audit-239256`. The scorecard and tables below describe the code **before** these fixes.

| # | Fault | Result | What still needs doing |
|---|---|---|---|
| 1 | Child exit alerts never sent | Fixed: app, push and SMS to the guardian; timed escalation; only that guardian or an admin can answer; failures are recorded | No guardian approval screen, so the alert asks them to call the gate |
| 2 | SOS reached only a live socket | Fixed: guards and admins, the household and emergency contacts are alerted; escalate now re-alerts; guard SOS too | Web still does not subscribe to the live topic |
| 3 | Phone calls simulated | Fixed for masked calls and child exit: real Exotel request when configured, honest status otherwise | Needs Exotel credentials and a live test; no IVR fallback for visitor approval; the cascade "probe" endpoint is still a simulation |
| 4 | WhatsApp mock only | Fixed: Meta Cloud API provider; the mock now reports failure. Also added the missing SMS templates (every general SMS had been failing) | Set `WHATSAPP_PROVIDER=META`, `SMS_ENABLED=true`, `SMS_PROVIDER=TWILIO` and approve templates |
| 5 | Bills per user, not per flat | Fixed: one per flat, to the owner; staff without a flat are not billed; migration `V647` | Vacant flats with no linked member are not billed; flats known only by number use the default area |
| 6 | Billing button broken | Fixed: the admin screen has a charges form on the working endpoint | The CFBOS run endpoint is still unused |
| 7 | Bank match by amount alone | Fixed: needs the cheque or invoice number; never reuses a record | |
| 8 | In-memory billing engine | Disabled by default; competitor link removed | Decide whether to delete it |
| 9 | Running dues twice billed twice | Fixed: a month is billed once unless an extra levy reference is given | |
| 10 | Bill reminders not sent | Fixed | |
| 11 | AMC reminder only logged | Fixed: weekly to managers; migration `V648` | |
| 12 | Waitlist not notified | Fixed; booking approve and reject also notify | |
| 13 | Broadcasts not sent | Fixed, including scheduled ones and the mobile admin broadcast | |
| 14 | "Delivered" recorded on submit | Fixed: recorded as queued; disabled SMS is a failure | Provider delivery callbacks are not applied to the log |
| 15 | Escalation told only the resident | Fixed | |
| 16 | Parking assigned to the admin | Fixed, with a community check | |
| 17 | Notice targeting | Fixed push **and** in-app list. Correction to the finding below: the list was also wrong (tenant-only and block notices were hidden from everyone). Scheduled notices now publish | |
| 18 | Selfie attendance took no selfie | Fixed: photo taken, uploaded and stored (`V650`). The old mobile endpoint did not exist, and a fake "inside the zone" fallback is gone | No face matching and no server-side geofence |
| 19 | Move-out dues from a stored number | Fixed: read from unpaid invoices | |
| 20 | Calls to missing endpoints | Fixed: marketplace, guard roster, patrol rounds, guest passes, vehicle stickers, mobile appliance contracts (`V649`). Community migration backend brought in from commit `ad23ab09` (`V651`) | Mobile intercom (needs intercom hardware or telephony). 5 of 14 migration calls (engagements, handover issues, apply units and dues) exist only as uncommitted work in the Codex worktree. Other unmatched calls outside this list remain |

### Startup

Untouched `main` failed a local startup check: six queries in the fresh-produce inventory and community pins repositories assigned `CURRENT_TIMESTAMP` to `Instant` fields. They are fixed, and the application then started against an in-memory database. It has not been started against PostgreSQL.

### Migration numbers

New migrations are `V646`-`V651`. The uncommitted Codex work uses `V645`-`V650`; `V645` is already taken on `main`, so those files need renumbering from `V652` before they are merged.

### Verification

| Check | Result |
|---|---|
| Backend default test run (88 classes in the build's include list) | 267 run, 0 failed |
| Backend, every test class, with fixes | 1,720 results, 63 failing |
| Backend, every test class, untouched `main` | 1,689 results, 63 failing: the same tests, none new and none resolved |
| Application startup (temporary test, in-memory database) | Starts with fixes; fails on untouched `main` |
| Web type check / finance tests | No errors in changed files / 8 of 8 pass |
| Mobile type check | No errors in changed files |

Not verified: startup or migrations on PostgreSQL, live SMS, WhatsApp or Exotel, and manual testing of the web and mobile screens.

### Found while fixing, not yet fixed

- The child-security dashboard lists children from every community.
- SOS ETA and some SOS list endpoints return placeholders.
- 63 backend tests fail on untouched `main` when every class is run (see Verification).
- The web type check reports 45 errors and the mobile one 73, none in files changed here.

## Fix first: things that look finished but are not

### Safety

1. **Child exit alerts are never sent.** `ExitEscalationStateMachine.notifyGuardian` only writes an escalation log row. `triggerIvr` invents a call ID (`IVR-xxxxxxxx`) and places no call.
2. **Panic / SOS reaches only a live socket.** `SosIncidentService` publishes to `/topic/community/{id}/emergency/sos`. It sends no push, SMS or call, and does not contact the resident's emergency contacts. The mobile app subscribes to the topic; I found no web subscriber.
3. **Phone calls (IVR, masked calling) are simulated.** `ExotelTelephonyService` generates a call SID locally and saves a row; there is no request to Exotel. The call cascade decides its outcome from values passed in.
4. **WhatsApp has only a mock provider** (`MockWhatsAppProvider`). SMS defaults to a mock unless `app.sms.provider=TWILIO`.

### Money

5. **Maintenance bills go to every active user, not every flat.** Both working billing paths (`/finance/maintenance/dues/generate` and `/society-erp/billing/run`) loop over `findByCommunityIdAndIsActiveTrue`. Family members, tenants, staff and admins with active accounts each get an invoice, and accounts without a flat area are billed on a default area.
6. **The "generate monthly cycle" button on the admin billing screen cannot work.** The web sends `{communityId, month, year}` to `/cfbos/billing/runs/generate`; the backend expects `billingPeriodStart` / `billingPeriodEnd` and takes the property list as query parameters. With no start date the run fails.
7. **Bank auto-match can mark the wrong invoice.** `BrsController.autoMatch` falls back to *any* cleared cheque or paid invoice with the same amount, and does not exclude ones already matched. Societies have many identical maintenance amounts.
8. **A second billing engine keeps invoices in memory.** `SocietyBillingEngine` (`/api/v1/society-erp`) stores invoices and receipts in a `ConcurrentHashMap`, so a restart loses them. Its receipt link points to `https://cdn.mygate.com/receipts/...`, a competitor's domain. I found no web or mobile caller; remove it or rebuild it.
9. **`/finance/maintenance/dues/generate` has no duplicate protection**; running it twice bills twice.

### Promised actions that only set a flag or write a log

10. Bill reminder job marks reminders as sent without sending (`BillReminderService.sendDueReminders`).
11. AMC renewal reminder only writes to the server log (`AssetService.processAmcExpiryAlerts`).
12. Amenity waitlist "notify next" only changes status (`WaitlistService.notifyNextInWaitlist`); resource booking sends no notifications at all.
13. Web broadcast API saves a record and sends nothing; "scheduled" broadcasts are never picked up. The mobile admin broadcast saves an announcement without publishing the push event.
14. Notification delivery log records `DELIVERED` when a message is only queued or submitted.
15. Helpdesk auto-escalation tells the resident who raised the ticket, not the person it escalates to.

### Other bugs and broken connections

16. **Parking slot assignment ignores the chosen resident.** `ParkingSlotService.assignSlot` receives `userId` but runs `slot.setAssignedTo(caller)`, so the slot goes to the admin. Present on backend `main` too.
17. **Notice push ignores targeting.** The in-app list respects owner / tenant / block / committee filters, but the push goes to the whole community, including for committee-only notices.
18. **Selfie attendance takes no selfie.** The mobile punch screen sends only location and punch type, with `societyId: 1` hard-coded.
19. **Move-out dues check reads a stored field** (`TenantRecord.pendingDues`) that I found set only by demo seed data, never from invoices.
20. **Web or mobile calls with no matching backend endpoint** (static comparison):

| Screen / service | Unmatched calls | Examples |
|---|---|---|
| Web community migration | 13 | `/admin/communities/*/migration-projects` (exists only on branch `codex/community-migration-onboarding`) |
| Web marketplace listing service | 19 | offers, moderation, wishlist add/remove, review stats, lost-and-found, order cancel and OTP |
| Web security service | 15 | guard patrol and roster, guest pass, vehicle stickers |
| Web vendor procurement service | 8 | requests, quotations, orders, GRN, 3-way match |
| Mobile guard service | 6 | patrol start, end, skip |
| Mobile intercom service | 6 | devices, recent and active calls, answer, unlock |
| Mobile AMC service | 4 | `/amc` list, create, update, delete |

## 1. Accounting ERP

| # | Mygate feature | Status | What Mana has | What is missing or wrong |
|---|---|---|---|---|
| 1.1 | Multiple charge types (area or fixed) | ✅ | Area rate, flat rate, sinking fund, water and parking heads in dues generation and billing run | Billed per user, not per flat (fix #5) |
| 1.2 | Customisable accounting with templates | 🟡 | Chart of accounts, ledger initialisation, billing configuration | No ready-made society billing templates |
| 1.3 | Interest and penalties | 🟡 | Fixed, percentage and daily-interest penalty with grace and cap; flat 2% option in society billing run | Penalty engine works on a separate invoice table from resident dues; assessed one invoice at a time; no scheduler; no web screen saves the config |
| 1.4 | Group invoicing with per-item GST | 🟡 | Billing run line items; generic finance invoices have lines with tax | Resident maintenance invoice stores only totals, CGST, SGST |
| 1.5 | Targeted invoicing (tower, tenant/owner, flat type) | ⚠️ | Rule engine filters by property type, occupancy and property IDs | Reachable only through the broken run (fix #6); working runs bill everyone; no tower filter |
| 1.6 | Offline payment intimation (app, email, SMS) | 🟡 | Staff can mark dues paid by a mode; cheque register | No resident "I paid offline" submission with proof and verification queue; no email or SMS intake |
| 1.7 | Automatic scheduled invoicing | ❌ | Billing schedule table | No job generates invoices on a date |
| 1.8 | Auto charge calculation (consumption, type, size) | 🟡 | Fixed, area, unit, consumption, occupancy, slab and formula calculators | Not fed automatically from meters into the working billing run |
| 1.9 | Custom invoice format (logo, header, footer, pages) | ❌ | Fixed PDF generator | No society invoice template settings |
| 1.10 | Custom invoice numbering and prefixes | 🟡 | Persistent sequence per document type and year | Prefixes hard-coded; dues path numbers by invoice count |
| 1.11 | E-invoicing with dynamic UPI QR and auto receipt | 🟡 | UPI intent string only in the in-memory engine | No QR on the real invoice PDF; no IRN e-invoicing found |
| 1.12 | Credit notes with reporting | 🟡 | Credit note create, edit, apply to invoice; web screen | Not tied to maintenance charge heads; no credit note report |
| 1.13 | Fixed deposit tracker | ❌ | Fixed-deposit balance in chart of accounts; a personal FD booking portal | No society FD register with rate, maturity and bank |
| 1.14 | Bank account per bill type | 🟡 | Treasury fund accounts API | No bill-type to bank-account mapping; no screen found |
| 1.15 | Bulk upload of invoices or credits | 🟡 | Invoice import screens, bulk expense invoice generation | No bulk credit upload for maintenance |
| 1.16 | GST toggle per line | 🟡 | `isTaxable` per billing rule; apply-GST switch per run; ₹7,500 rule | No per-line toggle on resident invoices |
| 1.17 | Item-wise credit and GST by head, resident type, area | ❌ | | No such rules |
| 1.18 | Fine options (rate, amount, percent, custom) | 🟡 | Fixed, percentage, daily interest | No custom fine rules or manual fine catalogue |
| 1.19 | Advance account, multiple advance types | 🟡 | Persistent community wallet | One balance; no advance types |
| 1.20 | Settlement from advance automatically | 🟡 | Pay a bill from wallet on request | No automatic set-off when a bill is raised |
| 1.21 | Arrears carried into new invoices | ❌ | Only in the in-memory engine | Working invoices do not carry arrears |
| 1.22 | Multiple app payment options | ✅ | Razorpay and Cashfree checkout on web and mobile | Methods depend on gateway account settings |
| 1.23 | Least transaction charges | ➖ | | Commercial term |
| 1.24 | App dues statement | ✅ | My bills, pending and history | |
| 1.25 | Prepaid meters: recharge and balance in app | 🟡 | Backend prepaid accounts, telemetry, recharge, low-balance alerts; web service | No resident recharge screen found; nothing in mobile |
| 1.26 | App account statement (invoices, receipts, dues, deposits, advances) | 🟡 | Maintenance statement CSV, history, wallet | No single combined statement with deposits and advances |
| 1.27 | Offline payment recording and verification (EFT, cheque, cash) | 🟡 | Staff mark-paid, cheque deposit/clear/bounce API | Web has no cheque screen; no verification step for cash or EFT |
| 1.28 | Auto receipts | 🟡 | Receipt PDF on download | Not automatically generated and sent on payment |
| 1.29 | Partial payments | ❌ | | Dues are paid in full only |
| 1.30 | Credit note on past, discount on upcoming invoice | 🟡 | Credit note apply | No scheduled discount for upcoming bills |
| 1.31 | Auto reconciliation of online payments | 🟡 | Gateway verification and webhooks mark orders paid | See fix #7 for bank-side matching |
| 1.32 | Reconciliation exception report | 🟡 | Unmatched and suspense lines in bank reconciliation | No consolidated exception report across gateway and bank |
| 1.33 | General ledger | ✅ | Chart of accounts, journal, ledger screens | Three parallel ledgers (finance, CFBOS, society-ERP) need one source of truth |
| 1.34 | General (petty) payments | 🟡 | Expenses | No petty-cash book |
| 1.35 | General (sundry) receipts | ✅ | Receipts and "other income" screens | |
| 1.36 | Chart of accounts with hierarchy | ✅ | Chart of accounts screen and APIs | |
| 1.37 | Journal vouchers | ✅ | Journal entry and reversal | |
| 1.38 | Cash and bank transfers | 🟡 | Journal entries can record them | No contra / transfer screen |
| 1.39 | Bulk upload and download of transactions | 🟡 | Bank statement upload; some CSV exports | No bulk daily-transaction upload |
| 1.40 | Accounting reports (BS, P&L, GST, TDS) | 🟡 | Backend balance sheet, P&L, cash book, bank book, GST summary, TDS liability | Web shows trial balance and expense/invoice exports; most reports have no web screen (mobile covers some) |
| 1.41 | Defaulters list | 🟡 | Overdue status; aging optimiser class | Aging report has no caller; no defaulter screen found |
| 1.42 | Dues reports (society, bill, account head) | 🟡 | Dues summary and list | No bill-wise or head-wise report |
| 1.43 | Collection reports | 🟡 | Collection summary, CSV export | No flat / bill / head breakdown |
| 1.44 | Advance collection report | ❌ | | |
| 1.45 | Dues, advance and security deposit report | ❌ | | |
| 1.46 | Income and expense reports with charts | 🟡 | Backend income-expenditure and cash-flow | No web screen; mobile only |
| 1.47 | Trial balance as of date | ✅ | Trial balance screen | By fiscal year; accrual and provisions handling not verified |
| 1.48 | Balance sheet in Schedule VI / N | 🟡 | Balance sheet APIs | No statutory formats; no web screen |
| 1.49 | Day book | 🟡 | Cash book and bank book APIs | No combined day book with journals |
| 1.50 | TDS report | 🟡 | TDS challans, liability by section, statutory tax page | TDS collected report and challan screen absent on web |
| 1.51 | GST input and output report | 🟡 | GST summary and tax engine | Input credit and return formats not verified |
| 1.52 | Accounts migration | ⚠️ | Web migration workspace | Its backend is not on backend `main` (fix #20) |
| 1.53 | Security deposits | 🟡 | CFBOS deposit API; booking deposit flag | No web or mobile caller for the deposit register; no refund workflow |
| 1.54 | Recurring invoices | ❌ | | No repeat schedule that creates invoices |
| 1.55 | Invoice customisation (logo, GST details) | ❌ | Email branding only | Not applied to invoices |
| 1.56 | Reminders by SMS, email, push | 🟡 | Manual "remind" sends in-app/push to all unpaid | Ignores selected dues; counts failures as sent; scheduled job sends nothing (fix #10) |
| 1.57 | Cash payment reconciliation | 🟡 | Mark paid with mode | No cash-in-hand reconciliation |
| 1.58 | Tally export | 🟡 | Tally XML vouchers, outbox, acknowledge, conflicts; web sync page | Needs a connector tested against a real Tally company |
| 1.59 | Scheduled reports | 🟡 | Monthly compliance reports generated and stored | Not delivered to anyone; fixed set; no schedule chooser |
| 1.60 | Purchases (requisition, RFQ, PO, expense, receipt, delivery) | 🟡 | RFQ, quotes, PO, GRN, 3-way match across two procurement stacks | See section 6 |
| 1.61 | Budget with variance | 🟡 | Budget screens and event/tournament budgets | Monthly/quarterly/annual tracking against ledger actuals not verified |
| 1.62 | Auto-reversal of fines | ❌ | `WAIVED` penalty status exists | No endpoint or rule sets it |

## 2. Payment infrastructure

| # | Mygate feature | Status | What Mana has | What is missing or wrong |
|---|---|---|---|---|
| 2.1 | Payment modes (UPI, net banking, cards, RuPay, Diners, Amex) | ✅ | Razorpay and Cashfree, plus wallet | Card networks depend on merchant account |
| 2.2 | Razorpay and Cashfree integrations | ✅ | Orders, verification, webhooks, refunds, retry inbox | Live certification not verified |
| 2.3 | Foreign cards | ➖ | | Gateway setting; no code evidence either way |
| 2.4 | App and web payments | ✅ | Both clients | |
| 2.5 | Auto bank reconciliation with custom fields | ⚠️ | Statement upload and auto-match | Amount-only fallback (fix #7); no custom statement field mapping |
| 2.6 | Financial operations team | ➖ | Dispute records | Operational commitment |
| 2.7 | All payment types (maintenance, deposits, funds, salaries) | 🟡 | Unified payment orders, wallet, vendor payments | Staff salary payout through a gateway not found |
| 2.8 | Settlement timelines | ➖ | Gateway settlement records with manual reconcile | Timelines are a provider contract |

## 3. Communications

| # | Mygate feature | Status | What Mana has | What is missing or wrong |
|---|---|---|---|---|
| 3.1 | Custom group creation | ✅ | Community and committee groups | |
| 3.2 | Email and SMS to groups or all | 🟡 | Orchestrator with email (Brevo/SMTP) and SMS | No admin screen that bulk-sends to a chosen group on both channels; broadcast sends nothing (fix #13) |
| 3.3 | Opinion polls | ✅ | Polls with eligibility rules | |
| 3.4 | Secret polls | ✅ | Anonymous ballot with voter roll and receipt | |
| 3.5 | Meetings and minutes | 🟡 | Meetings, RSVP, proxy, quorum, check-in; AI minutes helper | Minutes are only a URL field; no recorded-minutes workflow |
| 3.6 | Email and SMS delivery reports | 🟡 | Email delivery log with resend; SMS webhook and admin dashboard | Orchestrator marks queued as delivered (fix #14); no per-notice delivery report |
| 3.7 | Personal documents | ✅ | Owner-only access level, access grants, download log | |
| 3.8 | Society documents | ✅ | Community access level, versions | |
| 3.9 | Management (RWA-only) documents | 🟡 | Community-admin access level | No committee-member level distinct from admin |
| 3.10 | Flat-wise and society-wise documents | 🟡 | Documents can attach to an entity | No flat-level access level, so co-residents need individual grants |
| 3.11 | Group email IDs | ❌ | | |
| 3.12 | Surveys | ❌ | Polls only (single question) | No multi-question survey |
| 3.13 | Election polls | ✅ | Elections, candidates, secret ballot, lifecycle scheduler | |
| 3.14 | Recurring and one-time staff tasks | 🟡 | Home-services staff tasks with due date | No recurrence; no society staff task screen on web |

## 4. Amenities

| # | Mygate feature | Status | What Mana has | What is missing or wrong |
|---|---|---|---|---|
| 4.1 | Free and paid amenities | ✅ | Resources, pricing, payment orders, web and mobile | Two booking systems (resource booking, amenity slots) |
| 4.2 | Usage control per flat | 🟡 | Maximum active bookings per **user** | Not per flat; no per-week or per-month quota |
| 4.3 | Capacity control | ✅ | Guest capacity check; concurrent booking limit with locking | |
| 4.4 | Group-wise usage limit | 🟡 | Booking group key makes grouped resources share availability | No shared usage quota across similar amenities |
| 4.5 | Start time customisation | ✅ | Open time and duration per resource | |
| 4.6 | Slot addition with timings and pricing | 🟡 | Generated slots; time-window pricing rules | No hand-defined list of arbitrary slots per resource verified |
| 4.7 | Cool-down period | 🟡 | Cleaning time enforced on booking | Buffer time shapes the slot list but is not enforced on create |
| 4.8 | Companion management (terms per amenity) | ❌ | Allow-guest flag | No terms and conditions field or acceptance |
| 4.9 | Block booking (weekly, monthly, yearly) | 🟡 | Daily, weekly, biweekly, monthly recurrence | No yearly or long-term pass |
| 4.10 | Differential pricing | ✅ | Weekend, peak-hour and date-range rules; admin screen | |
| 4.11 | Check-in/out with clubhouse guard device | 🟡 | QR, check-in, check-out, no-show endpoints | No guard-app amenity scan found |
| 4.12 | Cancellation limits | ❌ | | No cap on number of cancellations |
| 4.13 | Cancellation charges | 🟡 | Late fee percentage after cutoff, refund | Late only; nothing for frequent cancellers |
| 4.14 | Invite friends or co-players | ❌ | | |
| 4.15 | Notify when a cancelled slot reopens | ⚠️ | Waitlist positions and status | Nothing is sent (fix #12) |
| 4.16 | Add-ons (tables, chairs) | 🟡 | Booking equipment model used by service | Resident selection and pricing of add-ons not found in screens |
| 4.17 | Maintenance closure | ✅ | Maintenance windows block booking | |
| 4.18 | Amenity holiday calendar | ✅ | Per-resource holidays and blackout dates | |
| 4.19 | User or group blacklisting | ❌ | | Visitor and vehicle blacklists only |
| 4.20 | Defaulter blocking | ❌ | | Booking never checks dues |
| 4.21 | Location-based grouping | 🟡 | Location, building, floor fields | Not offered as a grouped booking view (not verified on screen) |
| 4.22 | Approval process for free amenities | ✅ | Approval flag, approve and reject | |
| 4.23 | Book now, pay later | ❌ | | |

Note: of the configurable rule types, only `MAX_BOOKINGS` and `CAPACITY_LIMIT` are enforced when booking. Others such as members-only or age restriction can be configured and have no effect in that check.

## 5. Digital helpdesk

| # | Mygate feature | Status | What Mana has | What is missing or wrong |
|---|---|---|---|---|
| 5.1 | Service requests with category, description, photos | ✅ | Tickets with attachments, AI classification | |
| 5.2 | Status tracking incl. on hold and reopened | 🟡 | Open, in progress, resolved, closed, rejected; reopen count | No "on hold" or "reopened" status |
| 5.3 | Defaulter flag and block on requests | ❌ | | |
| 5.4 | Department control | ❌ | Fixed category list; technician skill | No departments |
| 5.5 | Admin categories, sub-categories, downloads | 🟡 | 10 fixed categories; free-text sub-category | Admins cannot create categories |
| 5.6 | Staff roster per category or department | 🟡 | Technicians with skill and load | No shift roster tied to categories |
| 5.7 | Manual or automatic assignment | 🟡 | Manual assign; scored auto-dispatch (distance, load, skill) | Auto-dispatch is on the second ticket system; not run on creation |
| 5.8 | Resolution confirmed by resident and manager | 🟡 | Resident sign-off and closure OTP | |
| 5.9 | Reopen ticket | ✅ | Reopen endpoint and screen | |
| 5.10 | Average closure time by category, tower, area | 🟡 | One overall average, SLA compliance, CSAT | No breakdown of closure time |
| 5.11 | Category-wise report | 🟡 | Counts by category and priority | No downloadable report with resolution metrics |
| 5.12 | Tower-wise report | ❌ | Location field | |
| 5.13 | Ratings and comments | ✅ | 1–5 rating, feedback, comments | |
| 5.14 | Escalation matrix up to four levels | 🟡 | Two timed levels run every 5 minutes; a rules table with more levels on the second ticket system | Four-level matrix is not what the scheduler runs; wrong recipient (fix #15) |

## 6. Asset and inventory management

| # | Mygate feature | Status | What Mana has | What is missing or wrong |
|---|---|---|---|---|
| 6.1 | RWA member management | 🟡 | Committee groups, community leaders and designations | No term-based membership that controls RWA-only information |
| 6.2 | General and member ledger | 🟡 | General ledger; customer records | No per-member ledger report by bill type |
| 6.3 | Staff management with departments | ✅ | HRM, staff and shift modules | |
| 6.4 | Vendor master (department, bank, contact) | 🟡 | Vendor contact, GSTIN, PAN, address | No bank details or department on society vendor |
| 6.5 | Expense booking with GST, TDS, approval, paid/unpaid | ✅ | Verify, approve, disburse; vendor bills with TDS | Paid/unpaid vendor download not verified |
| 6.6 | Purchase requisition | ❌ | Starts at RFQ or PO | No requisition document |
| 6.7 | Multi-level purchase approval by department or amount | 🟡 | Estate manager, treasurer, secretary chain for vendor invoices over ₹50,000 | Fixed threshold, invoice stage only; RFQ award creates a PO with no approval; no department rule |
| 6.8 | Purchase order with approval, sent to vendor | ⚠️ | PO created and marked `SENT` | Nothing is sent to the vendor |
| 6.9 | Vendor reporting and categorisation | 🟡 | Supplier performance and reliability | Not a society vendor report by service category |
| 6.10 | Non-member master and income | ❌ | | |
| 6.11 | Non-member dues and alerts | ❌ | | |
| 6.12 | Asset master | ✅ | Assets with location, make, model, serial, cost, warranty | Several overlapping asset models |
| 6.13 | Asset categories with assigned staff or provider | 🟡 | Category field | No category management or assignment by category |
| 6.14 | AMC reminders | ⚠️ | AMC contracts and expiry alert lists | Reminder is a log line (fix #11); mobile AMC calls unmatched |
| 6.15 | Asset reports | 🟡 | Dashboards and audit views | No export with quantity, price, year |
| 6.16 | Inventory master (location, stock, price, custodian) | 🟡 | Warehouses, locations, products, lots, stock | No custodian or department |
| 6.17 | Stock updates, usage, minimum-level replenishment | 🟡 | Moves, picking, scrap; low-stock logic | Society reorder alerting not verified end to end; two web stock calls unmatched |
| 6.18 | Inventory reports at society and tower level | 🟡 | Stock overview | No tower-level report |

## 7. Security features for residents

| # | Mygate feature | Status | What Mana has | What is missing or wrong |
|---|---|---|---|---|
| 7.1 | Pre-approvals (guest, delivery, cab, child exit) | ✅ | Pass types incl. guest, delivery, cab; web and mobile | Child exit is a separate module (7.9) |
| 7.2 | Spot entry approvals with notify or IVR, call back | 🟡 | Walk-in request notifies all flat residents; approve or deny | No working IVR (fix #3); no call-back from the notification |
| 7.3 | Visitor overstay alert | 🟡 | Job every 15 minutes with type-based rules | Alerts the resident; no multi-flat delivery tracking; no guard acknowledge step found |
| 7.4 | Guest invitations via contacts, SMS, WhatsApp, entry card | ✅ | QR pass; share sheet and WhatsApp link | No phonebook picker or server-sent SMS found |
| 7.5 | Recurring invite with a new OTP daily | ❌ | `RECURRING` pass type and trusted list | No daily OTP rotation |
| 7.6 | Leave-at-gate with photo and OTP | ✅ | Creates parcel record with 24-hour pickup OTP and visitor photo | Photo of the parcel itself not enforced |
| 7.7 | Request an invite from a friend in another community | ❌ | | |
| 7.8 | Request a visit code from another community | ❌ | | |
| 7.9 | Child safety alert on leaving campus | ⚠️ | Exit requests, guardians, escalation states | Nothing is sent (fix #1) |
| 7.10 | Daily help passcode and in/out notification | 🟡 | OTP verification at gate; residents notified on entry and exit | No permanent per-helper passcode; two daily-help implementations |
| 7.11 | Daily help attendance, monthly view, punctuality rating | 🟡 | Attendance history and monthly salary calculation | Punctuality rating and resident monthly view not verified |
| 7.12 | Search daily help by timing | 🟡 | Ranking search accepts a time slot; mobile daily-help service | No web screen |
| 7.13 | Daily help advances and salary via UPI | 🟡 | Salary ledger and settle endpoint | No UPI payment; no advances here |
| 7.14 | Panic button alerting guards and family | ⚠️ | SOS trigger on web and mobile, incident workflow | Socket only (fix #2) |
| 7.15 | Verified local services with ratings | ✅ | Home services and service-provider directory with ratings | Verification process not audited |
| 7.16 | Up to three emergency contacts notified | ⚠️ | Emergency contacts stored | Not notified on SOS |

## 8. Security features for admins

| # | Mygate feature | Status | What Mana has | What is missing or wrong |
|---|---|---|---|---|
| 8.1 | Visitor overstay alert | 🟡 | Same job as 7.3, audit log | No guard acknowledgement |
| 8.2 | Utility vehicle tracking (tanker, diesel, garbage) | ❌ | Water tanker records in maintenance; a test dashboard | No gate log for utility vehicles |
| 8.3 | Material gate pass, voice assisted | ❌ | Move-slot and worker gate passes | No item-in/item-out gate pass |
| 8.4 | Guard patrolling with QR or NFC | 🟡 | Checkpoints, scan logs, geofence verification service | Mobile sends a checkpoint tap, no QR or NFC read found; start/end/skip unmatched |
| 8.5 | App authentication of visitors | ✅ | Push approval request, pending list, approve or deny | |
| 8.6 | IVR fallback authentication | ⚠️ | Cascade state machine | Simulated (fix #3) |

## 9. Security features for guards

| # | Mygate feature | Status | What Mana has | What is missing or wrong |
|---|---|---|---|---|
| 9.1 | Group entry with each person photographed | 🟡 | Group invites with per-guest check-in | No photo per person |
| 9.2 | Frequent visitor category | ✅ | Whitelist with category; mobile screen | |
| 9.3 | Vendor spot approval by notification or IVR | 🟡 | Walk-in approval | No working IVR |
| 9.4 | Visitor photo capture | ✅ | Guard scan screen captures photo at check-in | Society policy to force it not found |
| 9.5 | Resident and family unique ID code | ⚠️ | Resident pass card in mobile | Its QR is a drawn placeholder; no verifiable code found |
| 9.6 | Utility vehicle tracking | ❌ | | As 8.2 |
| 9.7 | Multi-tier check-in (gate then tower) | ❌ | Gate-in and gate-out fields | No second-checkpoint flow |
| 9.8 | Guard patrolling | 🟡 | As 8.4 | As 8.4 |
| 9.9 | Guard-to-guard calling | ⚠️ | Intercom call records; mobile intercom screens | No audio path (no WebRTC found); mobile calls unmatched |
| 9.10 | Temperature and mask capture | ❌ | | |
| 9.11 | Voice command entry | ⚠️ | Mobile voice screen and backend lexicon parser | No audio is recorded or transcribed; sends a text hint with hard-coded society and guard IDs |
| 9.12 | Parallel processing of visitors | 🟡 | Pending approvals list | Guard walk-in screens track one pending request at a time |
| 9.13 | E-intercom, primary and secondary numbers, offline IVR | ⚠️ | Telephony cascade | Simulated; no offline IVR |
| 9.14 | Offline guard mode with sync | 🟡 | Backend sync, mobile request queue, offline gate roster | Needs device testing; used by only part of the guard screens |
| 9.15 | Multilingual guard app | ⚠️ | Locale files for hi, kn, mr, ta, te | No mobile screen imports the translation helper |

## 10. Vehicle and parking

| # | Mygate feature | Status | What Mana has | What is missing or wrong |
|---|---|---|---|---|
| 10.1 | Visitor vehicle logging | ✅ | Vehicle number on visitor pass | |
| 10.2 | Vehicle owner lookup | 🟡 | Resident vehicle register; plate history; fuzzy gate search API | Fuzzy search has no web or mobile caller |
| 10.3 | Resident parking allocation within society limits | ⚠️ | Slots, assign and release | Assigns to the admin (fix #16); no per-flat limit |
| 10.4 | Visitor parking capacity and free count | 🟡 | Visitor bays with locked allocation and free count; web service | No guard-app view |
| 10.5 | Residents update vehicles themselves | ✅ | Register, edit, delete on web and mobile | |
| 10.6 | Boom barrier and ANPR integrations | 🟡 | ANPR webhook, events, override; barrier adapter with network calls | No named vendor certification; ANPR adapter command side not a device integration |

## 11. Admin dashboard

| # | Mygate feature | Status | What Mana has | What is missing or wrong |
|---|---|---|---|---|
| 11.1 | Society management in one platform | ✅ | Communities, blocks, flats, modules | |
| 11.2 | Resident management (owners, tenants, family) | ✅ | Members, family, flat memberships, directory | |
| 11.3 | Service provider management | ✅ | Daily help, staff, vendors, providers | Several overlapping modules |
| 11.4 | Staff attendance with multiple shifts and reports | ✅ | Shifts, clock in/out, reports, leave | Unmatched `/staff/attendance/today` call in community ops |
| 11.5 | Tenant management with agreements and report download | 🟡 | Tenant records, lease dates, documents, expiry alerts | Screen looks demo-oriented; no report download |
| 11.6 | Digital move-in/out with dues, rules, approvals | 🟡 | Move requests with checklist, approval, NOC; move-out saga | Dues check not from invoices (fix #19) |
| 11.7 | Custom dashboard | ❌ | | No widget or module layout configuration |
| 11.8 | Reporting suite (visitor, vehicle, gate pass, investigation, empty flats) | 🟡 | Visitor analytics and audit logs, ANPR logs | No investigation page or empty-flat visit report |
| 11.9 | Admin app: approve registrations | ✅ | Mobile admin member approve, reject, suspend | |
| 11.10 | Selfie attendance with proxy detection | ⚠️ | Mobile punch screen, liveness threshold, anomaly detector | No selfie sent (fix #18); no face matching found |
| 11.11 | Masked directory calling | ⚠️ | Number-masking pool service; phone masking in responses | Masking pool has no caller; calls simulated |
| 11.12 | Multi-flat management in one login | 🟡 | Flat memberships; society switch API used by ERP dashboard | No resident flat switcher |
| 11.13 | Notice board targeting all, towers or flats | 🟡 | Web and mobile notices, acknowledge, stats | One block only, no flat list; push ignores target (fix #17) |
| 11.14 | Move-in/out with charges and deposits | 🟡 | Move request and slot booking | No charge or deposit fields on the request |
| 11.15 | Resident-to-resident calling in app | ❌ | Chat only | |
| 11.16 | Email campaigns | 🟡 | Custom email send and templates; builder CRM campaigns | No resident newsletter campaign with audience and results |
| 11.17 | Push notifications | ✅ | Expo push with preferences | |

## 12. Admin roles and access control

Roles in code are mostly checked by name (`hasAnyRole`, about 650 annotations) as well as by permission (`hasAuthority`, about 750). A new custom role passes permission checks but not name checks.

| # | Mygate role | Status | What Mana has | What is missing or wrong |
|---|---|---|---|---|
| 12.1 | Cluster admin | 🟡 | Organisations with communities; per-society role switch | No consolidated multi-society dashboard |
| 12.2 | Society admin | ✅ | `COMMUNITY_ADMIN`, role and permission management | |
| 12.3 | View-only admin (no edit, no download) | ❌ | View permissions exist | No preset; no general download block |
| 12.4 | Manager (masked fields, no downloads) | 🟡 | Manager roles | No role-based field masking or download block verified |
| 12.5 | Accountant | 🟡 | `ACCOUNTANT` | Finance-only restriction not proven per endpoint |
| 12.6 | Helpdesk manager | 🟡 | `HELPDESK_ADMIN` mapped to estate manager persona | Broader than helpdesk |
| 12.7 | Treasurer (accounting, assets, inventory) | 🟡 | `TREASURER` | Asset and inventory access not verified for this role |
| 12.8 | Utility manager (communications) | ❌ | | |
| 12.9 | Auditor (read-only accounting) | ❌ | Audit log screens | No auditor role |
| 12.10 | Custom role | 🟡 | Create role and assign permissions, web screen | Limited by name-based checks |

## 13. Pet directory

| # | Mygate feature | Status | What Mana has | What is missing or wrong |
|---|---|---|---|---|
| 13.1 | Pet profile (name, gender, breed, vaccination) | 🟡 | Name, species, breed, age, weight, microchip, photo | No gender |
| 13.2 | Vaccination status | 🟡 | Vaccinated flag and expiry date | No vaccine history |
| 13.3 | Vaccination reminders | ❌ | | No job or notification |
| 13.4 | Pet directory | ✅ | List and search; web and mobile | Pet service booking calls unmatched |
| 13.5 | Admin view of pet logs | 🟡 | Same registry | No admin vaccination dashboard |

## 14. Marketplace and eCommerce

| # | Mygate feature | Status | What Mana has | What is missing or wrong |
|---|---|---|---|---|
| 14.1 | Buy/sell marketplace | ✅ | Listings, offers, orders, reviews, seller KYC | Broken calls (fix #20) |
| 14.2 | Classifieds with description, images, price | ✅ | Listings with images | |
| 14.3 | Search with price and item-age filters | 🟡 | Server search and category; price filter in browser | No item-age filter; price filter applies only to the loaded page |
| 14.4 | In-platform chat | ✅ | Chat started from product page | |
| 14.5 | Real estate marketplace (rent, PG, sale) | ❌ | Builder broker portal only | No resident property listings |
| 14.6 | Real estate search and filters | ❌ | | |
| 14.7 | Resident e-commerce store | ✅ | Seller registration and commerce vendor profile | |
| 14.8 | Catalogue with stock | ✅ | Products, quantities | |
| 14.9 | Orders with auto invoice and status updates | 🟡 | Commerce and marketplace orders with status history | Automatic invoice and buyer notification not shown in marketplace order service |
| 14.10 | Built-in payment gateway | 🟡 | Commerce orders pay through Razorpay | Classified marketplace orders stay `PENDING`; no gateway step found |

## 15. Integrations and partnerships

| # | Mygate feature | Status | What Mana has | What is missing or wrong |
|---|---|---|---|---|
| 15.1 | Boom barriers | 🟡 | Adapter and edge access sync | No named provider tested |
| 15.2 | Prepaid meters (El-Measure, Secure, WaterOn, Radius, WeGot) | 🟡 | Generic telemetry and Modbus batch ingest | No brand-specific connector |
| 15.3 | Tally sync | 🟡 | See 1.58 | |
| 15.4 | Cab services | ❌ | Carpool only | No cab partner |
| 15.5 | Diagnostics and medicines | 🟡 | Internal health and diagnostics modules | No external partner integration |
| 15.6 | Home services | ✅ | In-house home-services marketplace | Partner supply is a business task |

## 16. Data security and privacy

| # | Mygate claim | Status | What Mana has | What is missing |
|---|---|---|---|---|
| 16.1 | Virtual private cloud | ➖ | Deploy scripts only | Network design evidence |
| 16.2 | Encryption in transit, private servers, VPN with 2FA | 🟡 | HTTPS enforcement switch; nginx config | No operator 2FA or VPN evidence; no user MFA in backend |
| 16.3 | Gate privacy (guard cannot read resident data) | 🟡 | Phone masking in delivery OTP and gate search | No systematic proof guard roles cannot read resident data |
| 16.4 | OTP for dashboard downloads; configurable masking | ❌ | Masking utilities and privacy settings | No OTP step before export |
| 16.5 | Security (encryption) | 🟡 | Field encryption on emergency contacts, health profiles, seller profiles, bank mandates; encrypted config | Resident phone and email not field-encrypted |
| 16.6 | ISO 27001, GDPR, DPDP, user-level privacy logs | 🟡 | Consent, data requests, retention, deletion screens and logs | No certification evidence |
| 16.7 | Legal (NDA, privacy policy) | ➖ | Privacy notice feature | Company documents |
| 16.8 | Compliance, no third-party sharing | ➖ | | Legal review |
| 16.9 | Penetration testing | ➖ | | No report found |
| 16.10 | Disaster recovery | ➖ | Deploy keeps previous application builds | No database backup or restore drill found in the backend repo |

## 17. Interfaces

| # | Mygate interface | Status | What Mana has | What is missing |
|---|---|---|---|---|
| 17.1 | Guard app on locked phone | 🟡 | Guard area in the mobile app (scan, visitors, parcels, patrol, SOS, handover, vehicles) | Not a separate locked-down app; gaps in section 9 |
| 17.2 | Resident app | ✅ | Expo app with wide coverage | Store release not verified |
| 17.3 | Admin app | 🟡 | Admin area inside the same app | |
| 17.4 | MC / FM web dashboard | ✅ | Web app | |

## 18. Services and training

| # | Mygate offering | Status | Note |
|---|---|---|---|
| 18.1 | Guard training | ➖ | Operations to define |
| 18.2 | On-ground support and account management | ➖ | Operations to define |
| 18.3 | Customer support and relationship managers | ➖ | Ticketing exists; the team and response times do not come from code |

## 19. COVID safety features (legacy, treat as optional)

| # | Mygate feature | Status | What Mana has |
|---|---|---|---|
| 19.1 | Smart eye (face) attendance | ❌ | No face matching |
| 19.2 | Temperature and mask info | ❌ | Wearable health readings are unrelated to gate screening |
| 19.3 | Resident entry/exit tracking and restriction | ❌ | Access logs only, no restriction rules |
| 19.4 | Vendor-at-gate alerts | 🟡 | Walk-in approval notification |
| 19.5 | Leave-at-gate | ✅ | As 7.6 |
| 19.6 | Mandatory leave-at-gate | ❌ | |
| 19.7 | Covid protect and city health updates | ❌ | |
| 19.8 | Quarantine flat tagging | ❌ | |
| 19.9 | SpO2 at entry | ❌ | |

## Where this differs from the 4 December area-level audit

That audit read only the web checkout and rated whole areas. Reading the backend and mobile code changes several conclusions:

- Child safety, panic/SOS and emergency contacts were counted as present. Their alerts do not reach people (fixes #1, #2).
- Waitlists and booking notifications were counted as present. Nothing is sent (fix #12).
- Broadcasts were counted as present. They are saved, not sent (fix #13).
- The mobile and guard clients were "not audited". They exist, with the gaps in sections 9 and 17.
- Multilingual tooling was listed. The mobile screens do not use it.
- Several billing and parking problems (fixes #5–#9, #16) were not reported.

## Suggested order of work

1. **Stop harm:** fixes #1–#3 (alerts and calls), #5–#7 and #9 (billing and matching), #16 (parking), #17 (notice push). Until alerts work, hide or label the child-safety, panic and IVR features.
2. **Make promises true:** fixes #8, #10–#15, #18–#20.
3. **Close core society gaps:** scheduled and recurring invoices, arrears, partial payments, defaulter reports and blocking (amenities and helpdesk), report screens for APIs that already exist, per-flat amenity limits, helpdesk categories and four-level escalation, purchase requisition and approval.
4. **Gate depth:** material gate pass, utility vehicle log, QR/NFC patrol, resident ID code, daily-OTP recurring invite, guard app translations.
5. **New scope, if wanted:** surveys, group email, non-member ledger, fixed deposit register, real estate listings, view-only, auditor and utility-manager roles, custom dashboard, partner integrations.
6. **Outside code:** certifications, penetration test, backup and restore drills, support and training operations.
