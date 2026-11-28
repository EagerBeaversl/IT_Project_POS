# 3.4 Requirements elicitation: interview record

> **Disclosure.** The three interviews below are **scenario interviews**. The three businesses were invented for this project (the team's own labelling: "invented business"). They are not records of real fieldwork with real shop owners, and this document does not present them as such. The statements are written to represent the needs the system is designed for. Before submission, replace them with notes from real interviews, or state clearly in the report that they are scenario interviews. Do not cite them as evidence of real shop practice.

## Method

- Three semi-structured interviews, one per user role: owner, cashier, credit customer.
- Each interview recorded the interviewee's role, the shop, the date and the main statements.
- Each stated need was then mapped to a functional requirement (FR) or non-functional requirement (NFR) in `requirements.md`, and checked against the code. Status is "built" only where the code was checked. Gaps are stated as gaps.

## Interview 1: Shop owner

- **Who:** Isatu Bangura, Owner and Manager
- **Shop:** Bangura Provisions, Kissy Road, Freetown (invented business)
- **Date:** 9 November 2026
- **Scenario statements:**
  - "I record sales in a notebook, but it is difficult to know my exact stock position until I physically count everything. Sometimes we discover that fast-moving products such as rice, oil and water have finished only when a customer asks for them."
  - "At the end of the day, I can calculate total sales, but I cannot easily tell how much profit I made because I have to consider product costs and expenses such as transport, electricity and generator fuel."
- **Needs stated:** stock reduced automatically after each sale; low-stock warning; expenses recorded; daily and monthly profit reports; sales continue during internet outages.

## Interview 2: Cashier

- **Who:** Mohamed Sesay, Cashier
- **Shop:** Lumley Mini Market, Lumley, Freetown (invented business)
- **Date:** 10 November 2026
- **Scenario statements:**
  - "When the shop is busy, calculating the total and change manually slows me down. I sometimes make mistakes, especially when a customer buys many small items or asks for a discount."
  - "I need a screen where I can search for a product quickly, add it to the sale and see the total immediately. The system should calculate the customer's change and prevent me from giving a discount above what the owner allows."
- **Needs stated:** large clear buttons; product search; automatic totals and change; printable receipts; sign-in with username and PIN; error when quantity exceeds stock; discount limit.

## Interview 3: Credit customer

- **Who:** Fatmata Koroma, Regular Credit Customer
- **Shop:** Congo Cross Stores, Congo Cross, Freetown (invented business)
- **Date:** 11 November 2026
- **Scenario statements:**
  - "I sometimes buy goods now and pay at the end of the week. The shop writes my balance in a book, but I cannot always remember which items created the debt or how much I have already paid."
  - "I would like the shop to give me a receipt showing what I bought, the amount added to my balance and my remaining credit limit. When I make a payment, my balance should be reduced immediately."
- **Needs stated:** accurate credit records; clear receipts; record of repayments; credit limits.

## Traceability: stated need to requirement and code status

Status key: **Built** = checked in code this round. **Partial** = part of the need is in code. **Gap** = not in code.

| # | Need (interview) | Requirement | Code check | Status |
|---|---|---|---|---|
| 1 | Stock reduced after each sale (I1) | FR7, NFR3 | Stock is the sum of stock movements; sale writes stock-out movements (`sales.ts`) | Built |
| 2 | Low-stock warning (I1) | FR8 | Low-stock alert at or below reorder level (F2) | Built |
| 3 | Record expenses (I1) | FR17 | Expenses route with category and source | Built |
| 4 | Daily and monthly profit (I1) | FR18 | `profit.ts` `pnl` takes `period: "day" \| "month"` (last 30 days / last 12 months) | Built |
| 5 | Sales during outages (I1) | FR21, NFR1 | Local Bun server and SQLite file; no internet call in the sale path | Built |
| 6 | Quick product search and total (I2) | FR4 | Sell by barcode or search | Built |
| 7 | Automatic change (I2) | FR4 | `sales.ts` computes `change` for cash sales | Built |
| 8 | Printable receipt (I2, I3) | FR6 | `receipt.tsx` prints shop details from Settings | Built |
| 9 | Discount limit for cashier (I2) | FR5 | `sales.ts` refuses cashier discounts above the Settings limit (line and sale discounts) | Built |
| 10 | Error when quantity exceeds stock (I2) | FR7 | `sales.ts` returns "Only N of [product] in stock" | Built |
| 11 | Sign-in with username and PIN (I2) | FR1 | Sign-in is username and password. No PIN sign-in exists in `auth.ts`. | **Gap** |
| 12 | Balance and amount added on receipt (I3) | FR12, FR6 | Credit receipt prints "Added to tab" with the amount | Built |
| 13 | Remaining credit limit on receipt (I3) | FR12 | Receipt does not print the remaining limit or the new balance | **Partial** |
| 14 | Balance reduced on payment (I3) | FR13 | `customers.ts` `pay` writes a payment entry; balance = sum of ledger | Built |
| 15 | Credit limits (I3) | FR12 | Customers have a credit limit; credit sales above it are refused | Built |

## Decisions from the interviews

- **Gap 11 (PIN):** not built. Option for the next release: a numeric PIN for cashiers, stored hashed like passwords. Stated as future work. Not claimed in the report.
- **Gap 13 (remaining credit limit on receipt):** partly met. The receipt shows the amount added. Adding "balance after this sale" and "remaining limit" lines to `receipt.tsx` is a small change and is listed in the plan as a candidate fix. It is not claimed until it is built and tested.

## Limits of this evidence

- Three scenario interviews cover three roles. They are not a sample of real shops.
- They cannot show how often the problems occur, and no figures are drawn from them.
- Real interviews with at least three shop owners, cashiers and customers would replace this record before the final submission.
