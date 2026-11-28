# Project Charter: FreetownPOS

**Student name:** [STUDENT NAME: to complete]  **Student ID:** [STUDENT ID: to complete]
**Programme:** [PROGRAMME: to complete]  **Class:** [CLASS: to complete]
**Module:** COMP318 Major Project  **Document status:** Draft for submission review

## 1. Project purpose and background

Small shops in Freetown record sales in notebooks, check stock by eye and keep credit in a book. The owner cannot easily tell what is about to run out, what each credit customer owes or how much profit was made after costs. Power cuts and unreliable internet make cloud tools a poor fit for many shops.

FreetownPOS is a point-of-sale and back-office system for one shop. It runs on one laptop, keeps its data in a local database and works without internet. The project delivers the working system, the analysis and design documents, the test evidence and the user documentation.

The background and the comparison with other tools are in `research.md`. The needs come from three scenario interviews recorded in `interviews.md`. Those interviews cover invented businesses and are not evidence of real shop practice.

## 2. Problem statement

Shop owners and cashiers in a small Freetown shop need to:

1. Record a sale quickly and give correct change.
2. Know stock on hand, and be warned before a product runs out.
3. Track credit sales and repayments for each customer.
4. See sales, expenses and profit by day and by month.
5. Keep working during power or internet outages.

The current paper-based methods fail on at least some of these. Records are lost, and stock and credit are hard to check.

## 3. Objectives and success criteria

| # | Objective | Measure of success | Status at this review |
|---|---|---|---|
| O1 | Record a sale from barcode or search, with a printable receipt | Sale created with receipt number and stock reduced | Built (sales screen, receipt component) |
| O2 | Keep stock correct from a movement ledger | Stock equals the sum of movements; low-stock alert at reorder level | Built |
| O3 | Track credit per customer with repayments | Balance equals ledger sum; credit sales refused above limit; payments reduce balance | Built |
| O4 | Give cashiers a limited discount right | Cashier discount above the Settings limit is refused | Built |
| O5 | Show profit and loss by day and by month | Reports for last 30 days and last 12 months | Built |
| O6 | Run offline on one machine | No internet call in the sale path; data in a local SQLite file | Built |
| O7 | Sign in with a PIN for cashiers | PIN sign-in available | **Not built.** Sign-in uses username and password. |
| O8 | Show remaining credit limit on credit receipts | Receipt shows balance after sale and remaining limit | **Partly built.** Receipt shows the amount added to the tab only. |

Success for the project is measured by O1 to O6 working in the demo and covered by test evidence, and by O7 and O8 being either built or stated as future work. The report does not claim O7 or O8 as built.

## 4. Scope

### 4.1 In scope

- Sign-in with username and password, and two roles (admin and cashier). Admin-only screens redirect cashiers.
- Product catalogue with SKU, barcode, category, cost, price, reorder level and photo.
- Sales at the counter: cash, mobile money or credit (one method per sale). Change calculation. Discounts within the cashier limit.
- Receipts with shop name, address, phone, TIN and registration number taken from Settings.
- Stock movements, receiving, adjustments and stocktake.
- Low-stock alerts and a Restock Center that drafts purchase orders.
- Purchase orders (order, receive, cancel) and supplier price history.
- Customers with credit limits, credit ledger and repayments.
- Expenses, daily cash-up with discrepancy, reports, profit and loss with CSV export.
- Audit log of changes by area.
- Local installation on Windows, with a XAMPP route and setup guides.

### 4.2 Out of scope for this release

- Split payments within one sale.
- Live mobile money API integration. Mobile money is recorded as one generic method.
- Online sync between branches.
- A customer-facing app.
- Tax calculation and filing. The app prints TIN and registration number but does not calculate GST.
- Payroll.
- Hosted deployment on the internet. A Vercel entry point exists in the repository, but no hosted database or live deployment has been set up for this submission.

### 4.3 Scope control

Changes to scope go through the team lead and are recorded in the plan. A change is accepted only if it fits the schedule in section 7 or replaces an item of equal size.

## 5. Stakeholders

| Stakeholder | Role | Interest | Influence | How they are engaged |
|---|---|---|---|---|
| Shop owner / manager | Primary user (admin) | Stock, profit, credit, control of discounts | High | Interview 1 (scenario); review of reports and settings screens |
| Cashier | Primary user (counter) | Speed, correct totals and change, simple screens | High | Interview 2 (scenario); usability check of sales screen |
| Credit customer | Affected party | Accurate balance, clear receipts, repayment record | Medium | Interview 3 (scenario); receipt design review |
| Supplier | External | Clear purchase orders and payment | Low | No system access. Purchase orders are recorded by the owner. |
| Project supervisor / assessor | Assessment | Meets the COMP318 brief and rubric | High | Charter, plan, report, demo |
| Project team | Build and documentation | Feasible scope and schedule | High | Plan and weekly review |

## 6. Risks

Likelihood (L) and impact (I) are rated High, Medium or Low. Each risk has an owner and a response.

| ID | Risk | L | I | Response | Owner |
|---|---|---|---|---|---|
| R1 | Interviews are scenario records, not real fieldwork, and the assessor rejects them | High | High | Disclose clearly in the report. Replace with real interviews where time allows. Do not present scenario notes as real. | Team lead |
| R2 | Power or internet failure during demo | Medium | High | Demo runs on local server with no internet. Backup video and screenshots in the deck. | Demo lead |
| R3 | Data loss on the laptop | Medium | High | Back up the `local-data` folder. Setup guide explains backup. | Developer |
| R4 | Claims in documents go beyond what the code does | High | High | Every claim checked against code (`verification-log.md`). Gaps stated. | Documentation lead |
| R5 | Schedule slip before the DOCX is written | Medium | High | DOCX scheduled last, but its inputs are frozen by day 13 of the plan. | Team lead |
| R6 | Hosting not set up (Vercel team access blocked) | Realised | Low | Hosting is out of scope for this release, as agreed. Local install is the delivery route. | Team lead |
| R7 | Missing PIN sign-in is seen as a failed requirement | Medium | Medium | State it as a gap with reasons and future work. Do not claim it. | Team lead |
| R8 | GST or tax rules change, or the shop is GST-registered and needs tax calculation | Medium | Medium | App prints TIN and registration number. Tax calculation is left to the accountant and listed as future work. | Analyst |
| R9 | Test evidence is incomplete for some features | Medium | Medium | Playwright test run covers the main flows. Untested features are listed as untested. | Tester |
| R10 | Scope creep from new features | Medium | Medium | Scope control in section 4.3. | Team lead |

## 7. Schedule and milestones

The detailed WBS, dependencies and critical path are in `project-plan.md`. The proposed milestones are:

| Milestone | Proposed date | Exit criterion |
|---|---|---|
| M1 Analysis complete | 3 Dec 2026 | Requirements and interview record approved |
| M2 Charter and plan approved | 10 Dec 2026 | Charter and plan in repository |
| M3 Test evidence and manuals ready | 10 Dec 2026 | Test run recorded; user and technical docs reviewed |
| M4 Deck and script ready | 16 Dec 2026 | Deck and script reviewed against the marking brief |
| M5 Final report pushed | 23 Dec 2026 | DOCX in repository; `git ls-remote` shows the commit |

The submission deadline is not stated in the brief used for this charter. The dates are proposed and must be checked against the actual deadline. Late submission loses 10 marks.

## 8. Resources, cost and constraints

- **People:** team of five. Roles are in `project-plan.md`.
- **Hardware:** one ordinary Windows laptop for the system. Development in a Linux sandbox.
- **Software:** Bun, React, TypeScript, Hono, Drizzle and SQLite. Open-source components.
- **Cost:** no licence fee. No hosting cost for a single shop in this release. Hardware, power and printing are the shop's own costs.
- **Constraints:** one academic term; no real customer data in the repository; demo catalogue is fictional.

## 9. Assumptions

- One till and one shop per install.
- Staff share one laptop and sign in with their own accounts.
- Prices are whole Leones.
- The shop enters its own business details in Settings before printing receipts.

## 10. Feasibility

- **Technical:** the core system is built and runs locally. Checks are in `verification-log.md`.
- **Operational:** staff need basic computer use. Roles limit risk.
- **Economic:** no licence or hosting cost for one shop.
- **Schedule:** the core build is complete. Remaining work is documentation, evidence and presentation, covered by the plan.

## 11. Approval

| Role | Name | Date | Signature |
|---|---|---|---|
| Project lead | [TO COMPLETE] | [TO COMPLETE] | |
| Supervisor | [TO COMPLETE] | [TO COMPLETE] | |
