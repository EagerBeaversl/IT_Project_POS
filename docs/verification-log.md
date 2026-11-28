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
| V11 | Sign-in with a 4-digit PIN; wrong PIN refused; 5 wrong attempts lock the username for 15 minutes | `routes/auth.ts` (`PIN_RULE`, `failedLogins`, `TOO_MANY_REQUESTS`); `pages/login.tsx`; tested by `docs/qa/auth_flow.py` (12 checks, 12/12 PASS on 28 Nov 2026, log `docs/qa/logs/auth_flow.log`) and `docs/qa/staff_flow.py` (6 checks, 6/6 PASS, log `docs/qa/logs/staff_flow.log`), Playwright on Chrome | Verified. Throttle is per username, in memory, cleared on restart; 4 digits is a weak PIN (brute force across usernames is not blocked). |
| V12 | Sign-in with username and password; passwords hashed | `auth.ts` line 42 uses `verifyPassword`; `util/password.ts` | Verified |
| V13 | Session tokens stored as issued (not hashed) | `auth.ts` lines 44–45 store the raw random token | Verified. Stated as a known gap in `requirements.md`. |
| V14 | Mobile money recorded as one generic method | `sales.ts` payment enum: cash, mobile_money, credit | Verified. No operator API. |
| V15 | One payment method per sale | `sales.ts` input has a single `paymentMethod` | Verified. Split payment not built. |
| V16 | Chip-and-PIN terminal, bank clearinghouse, and other claims in the old deck | Not in the app. Found in `deliverables/generate_deck.py` line 236 | **To be removed in the deck rebuild.** |
| V17 | Interview quotes and 88% and 15–20% statistics in the old deck | Quotes match `docs/interviews.md` (interview 1 to 3, verbal consent). The 88% and 15–20% statistics are not in the rebuilt deck | **Decision 28 Nov 2026: quotes kept with names, because they have a source in `interviews.md`; statistics removed. Consent is verbal only.** |
| V18 | Outage hours and news reports on power | External sources; not verified by team | Stated as cited context only. Two references still need URL confirmation. |
| V19 | Anyone can open a shop; the signer becomes its owner and the shop gets its own database | `routes/auth.ts` `signUp`; `database/tenant.ts` `createShop` (one SQLite file per shop in `shops/`); `docs/qa/auth_flow.py` creates shops A and B | Verified on the local (offline) install, 28 Nov 2026. Not verified on the hosted deploy (see V24). |
| V20 | Usernames are unique across all shops; a duplicate in another shop is refused | `tenant.ts` `claimUsername` (global `accounts` table in the registry) → CONFLICT; `auth_flow.py` duplicate check | Verified. Design choice: a username cannot be reused by a second shop. |
| V21 | Each shop has its own staff list and its own sign-in; another shop's PIN or staff are not visible or accepted | `tenant.ts` `inShop` scope; `docs/qa/auth_flow.py` (staff lists separated, shop B password sign-in); `docs/qa/staff_flow.py` (create cashier, PIN sign-in, PIN change) | Verified. |
| V22 | PIN is the default sign-in; password sign-in works only when a password was set at sign-up or later; an account without a password is refused | `routes/auth.ts` `checkCredentials`; `auth_flow.py` (no-password account refused password sign-in) | Verified. |
| V23 | A single-shop database from before multi-shop is adopted as shop `legacy` on first start | `tenant.ts` `adoptLegacyDatabase`; reproduced with `docs/qa/seed_legacy.ts` on port 4800, 28 Nov 2026: PIN sign-in OK, wrong PIN 401, adopted token returns the user from `auth/me` | Verified on the local install only. |
| V24 | Multi-shop works on the hosted deploy (Vercel, read-only file system) | Shop databases are local files; no hosted test run | **Not verified. Not claimed.** Needs a shop-database strategy for hosting (for example Turso). |

## Open items from this check

- V10 is a gap. V11 is verified with the per-username throttle limit stated.
- V24 is not verified. Multi-shop is claimed for the offline install only.
- V10 is stated as a gap in the interview traceability table and the charter.
- V13 is a security gap for a single-laptop tool. It is stated, not hidden.
- Two references in `research.md` still have "URL TO CONFIRM" markers.
