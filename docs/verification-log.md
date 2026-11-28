# Verification log: claims checked against code

Each claim below was checked by reading the code on 28 November 2026. The file and line give the evidence. A claim that is not in this list is not made in the documents.

| # | Claim | Evidence | Result |
|---|---|---|---|
| V1 | Sale refused when quantity exceeds stock, with count shown | `packages/web/src/api/routes/sales.ts` line 55: "Only N of [product] in stock" | Verified |
| V2 | Cashier discount above Settings limit refused | `sales.ts` lines 68–72: non-admin discount above `cashierMaxDiscountPct` throws | Verified |
| V3 | Credit sale refused above customer credit limit | `sales.ts` lines 82–91 | Verified |
| V4 | Customer with no credit limit cannot buy on credit | `sales.ts` lines 84–86 | Verified |
| V5 | Change calculated for cash sales | `sales.ts` line 97 | Verified |
| V6 | Repayment reduces balance; cannot overpay | `customers.ts` `pay`, lines 95–121 | Verified |
| V7 | Profit and loss by day (30 days) and month (12 months) | `profit.ts` lines 23–41; `pages/profit.tsx` | Verified |
| V8 | Receipt prints shop details from Settings | `receipt.tsx`; `settings.ts` (commit `ceb4362`) | Verified |
| V9 | Receipt on credit sale shows amount added to tab | `receipt.tsx` line 97: "Added to tab" | Verified |
| V10 | Receipt shows remaining credit limit | Not present in `receipt.tsx` | **Not supported. Not claimed.** |
| V11 | Sign-in with a 4-digit PIN; wrong PIN refused; 5 wrong attempts lock the username for 15 minutes | `routes/auth.ts` (`PIN_RULE`, `failedLogins`, `TOO_MANY_REQUESTS`); `pages/login.tsx`; tested by `docs/qa/auth_flow.py` (8 checks) and `docs/qa/staff_flow.py` (6 checks), Playwright on Chrome | Verified. Throttle is per username, in memory; 4 digits is a weak PIN (brute force across usernames is not blocked). |
| V12 | Sign-in with username and password; passwords hashed | `auth.ts` line 42 uses `verifyPassword`; `util/password.ts` | Verified |
| V13 | Session tokens stored as issued (not hashed) | `auth.ts` lines 44–45 store the raw random token | Verified. Stated as a known gap in `requirements.md`. |
| V14 | Mobile money recorded as one generic method | `sales.ts` payment enum: cash, mobile_money, credit | Verified. No operator API. |
| V15 | One payment method per sale | `sales.ts` input has a single `paymentMethod` | Verified. Split payment not built. |
| V16 | Chip-and-PIN terminal, bank clearinghouse, and other claims in the old deck | Not in the app. Found in `deliverables/generate_deck.py` line 236 | **To be removed in the deck rebuild.** |
| V17 | Interview quotes and 88% and 15–20% statistics in the old deck | No data source in repo | **To be removed in the deck rebuild.** Interviews are face-to-face records (see `interviews.md`). |
| V18 | Outage hours and news reports on power | External sources; not verified by team | Stated as cited context only. Two references still need URL confirmation. |

## Open items from this check

- V10 and V11 are gaps. They are stated in the interview traceability table and the charter.
- V13 is a security gap for a single-laptop tool. It is stated, not hidden.
- Two references in `research.md` still have "URL TO CONFIRM" markers.
