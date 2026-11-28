# 3.4 Requirements elicitation: interview record

> **Disclosure.** The three interviews below are **scenario interviews**. The three businesses were invented for this project (the team's own labelling: "invented business"). They are not records of real fieldwork with real shop owners, and this document does not present them as such. The statements are written to represent the needs the system is designed for. Before submission, replace them with notes from real interviews, or state clearly in the report that they are scenario interviews. Do not cite them as evidence of real shop practice.

## Method

- Three semi-structured interviews, one per user role: owner, cashier, credit customer.
- Each interview recorded the interviewee's role, the shop, the date and the main statements.
- Each stated need was then mapped to a functional requirement (FR) or non-functional requirement (NFR) in `requirements.md`, and checked against the code. Status is "built" only where the code was checked. Gaps are stated as gaps.

## Source

The transcripts are in the attachment `pasted-1_eH1i_A.txt`, which the team marks "sample transcript". They replace the earlier paraphrased quotes. The attachment also says "face-to-face interview". That conflicts with the disclosure above, so the report must not describe these as real interviews unless they were held.

## Interview 1: Shop owner

- **Who:** Isatu Bangura, Shop Owner and Manager
- **Shop:** Bangura Provisions, Kissy Road, Freetown (invented business)
- **Date:** 9 November 2026
- **Key statements:**
  - Q1 (sales and stock): "I normally use an exercise book to write down the things we sell and the goods we receive... it is difficult to know exactly what is left in the shop. Sometimes rice, cooking oil, sugar and other fast-selling items finish before we even realise it."
  - Q2 (profit): "I can calculate the money we have made, but knowing the actual profit is another problem. You have to remove the money we used to buy the goods and other expenses like transportation, electricity and fuel for the generator."
  - Q4 (offline): "I don't want the business to stop just because there is no internet. The system should still allow us to sell and record transactions offline."
- **Needs stated:** stock reduced automatically after each sale; low-stock alert; expenses recorded; daily and monthly sales reports; profit; sales offline.

## Interview 2: Cashier

- **Who:** Mohamed Sesay, Cashier
- **Shop:** Lumley Mini Market, Lumley, Freetown (invented business)
- **Date:** 10 November 2026
- **Key statements:**
  - Q1 (calculation): "I calculate the prices using a calculator... Sometimes, especially when the shop is crowded, mistakes can happen when calculating the total or giving customers their balance."
  - Q2 (discounts): "Others may ask for discounts, so you have to confirm whether the owner has allowed it."
  - Q4 (security): "The cashier should have their own username and PIN... I should not be able to change product prices or give a big discount without the owner's permission."
  - Q5 (receipts and stock): "It should print receipts for customers and show an error if somebody tries to sell more items than what is available in the shop."
- **Needs stated:** product search; automatic total and change; discount control by role; printed receipts; error when stock is short; clear buttons; sign-in with username and PIN.

## Interview 3: Credit customer

- **Who:** Fatmata Koroma, Regular Customer
- **Shop:** Congo Cross Stores, Congo Cross, Freetown (invented business)
- **Date:** 11 November 2026
- **Key statements:**
  - Q2 (records): "They write everything in a book... sometimes I forget the exact amount I owe."
  - Q3 (repayments): "It can be difficult to remember how much I have already paid and how much is still remaining."
  - Q4 (receipt): "A receipt showing the things I collected, the total amount and my remaining balance. When I make a payment, the amount should be removed from what I owe immediately."
  - Q5 (limits): "Having a limit will help customers understand how much credit they can take."
- **Needs stated:** per-customer credit account; receipt for credit purchases showing remaining balance; repayments reduce balance immediately; credit limits.

## Traceability: stated need to requirement and code status

Status key: **Built** = checked in code this round. **Partial** = part of the need is in code. **Gap** = not in code.

| # | Need (interview) | Requirement | Code check | Status |
|---|---|---|---|---|
| 1 | Stock reduced after each sale (I1) | FR7, NFR3 | Stock is the sum of stock movements; sale writes stock-out movements (`sales.ts`) | Built |
| 2 | Low-stock warning (I1) | FR8 | Low-stock alert at or below reorder level (F2) | Built |
| 3 | Record expenses (I1) | FR17 | Expenses route with category and source | Built |
| 4 | Daily and monthly sales and profit (I1) | FR18 | `profit.ts` `pnl` takes `period: "day" \| "month"` (last 30 days / last 12 months) | Built |
| 5 | Sales during outages (I1) | FR21, NFR1 | Local Bun server and SQLite file; no internet call in the sale path | Built |
| 6 | Quick product search and total (I2) | FR4 | Sell by barcode or search | Built |
| 7 | Automatic change (I2) | FR4 | `sales.ts` computes `change` for cash sales | Built |
| 8 | Printable receipt (I2, I3) | FR6 | `receipt.tsx` prints shop details from Settings | Built |
| 9 | Discount control by role (I2) | FR5 | `sales.ts` refuses cashier discounts above the Settings limit (line and sale discounts) | Built |
| 10 | Error when quantity exceeds stock (I2) | FR7 | `sales.ts` returns "Only N of [product] in stock" | Built |
| 11 | Sign-in with username and PIN (I2) | FR1 | Sign-in is username and password. No PIN sign-in exists in `auth.ts`. | **Gap** |
| 12 | Balance and amount added on receipt (I3) | FR12, FR6 | Credit receipt prints "Added to tab" with the amount | Built |
| 13 | Remaining balance and credit limit on receipt (I3) | FR12 | Receipt does not print the remaining limit or the new balance | **Partial** |
| 14 | Balance reduced on payment (I3) | FR13 | `customers.ts` `pay` writes a payment entry; balance = sum of ledger | Built |
| 15 | Credit limits (I3) | FR12 | Customers have a credit limit; credit sales above it are refused | Built |

## Decisions from the interviews

- **Gap 11 (PIN):** not built. Option for the next release: a numeric PIN for cashiers, stored hashed like passwords. Stated as future work. Not claimed in the report.
- **Gap 13 (remaining credit limit on receipt):** partly met. The receipt shows the amount added. Adding "balance after this sale" and "remaining limit" lines to `receipt.tsx` is a small change and is listed in the plan as a candidate fix. It is not claimed until it is built and tested.

## Limits of this evidence

- Three scenario interviews cover three roles. They are not a sample of real shops.
- They cannot show how often the problems occur, and no figures are drawn from them.
- Real interviews with at least three shop owners, cashiers and customers would replace this record before the final submission.
