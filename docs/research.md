# 3. System analysis and research

## 3.1 Current practice

No site visits are recorded in this report. The current-practice description below comes from three scenario interviews (see `interviews.md`), which describe the needs the system is designed for. They are not observations of real shops. The team has not collected counts, so this section gives no figures.

The practices the system is designed for are the usual ones for small shops: sales recorded in a notebook or cash book, stock checked by eye, credit kept in memory or on a card, and supplier prices kept on invoices. The team's observation is qualitative and this report does not present survey counts.

## 3.2 Comparable tools

FreetownPOS was compared against two kinds of tool: paper methods, and general-purpose cloud POS products. The comparison is qualitative and based on the feature sets of the tools, not on a benchmark. Cloud tools generally depend on an internet connection for sales and sync, which is a poor fit for shops that lose power or connectivity often. Cells marked as varying depend on the product and plan and were not checked one by one.

| Need | Paper | Cloud POS (general) | FreetownPOS |
|---|---|---|---|
| Works during a power or data outage | Yes | Generally no | Yes, on one laptop |
| Stock on hand from every sale | No | Yes | Yes |
| Low-stock warning | No | Usually | Yes (F2) |
| Credit ledger per customer | Manual | Varies | Yes (F4) |
| Supplier price history | Manual | Varies | Yes (F5) |
| Sales filter by cashier and CSV export | Manual | Usually | Yes (F3, F6) |
| Local-currency tax fields on receipt | Manual | Configurable | Yes, TIN and registration number (F1) |
| Recurring software fee | None | Usually yes | None for the app itself (hardware and power extra) |

## 3.3 Sierra Leone context

### 3.3.1 Sales tax

The Sierra Leone National Revenue Authority (NRA) administers the Goods and Services Tax (GST). The NRA lists a single standard GST rate of 15 per cent (NRA, `https://nra.gov.sl/dtd/1`; `http://mail.nra.gov.sl/individuals-and-partnerships/goods-and-services-tax`). The receipt design therefore prints the shop's Tax Identification Number (TIN) and company registration number, so a receipt can be matched to the registered business. The app does not calculate GST. Tax calculation is left to the owner's accountant. This is a gap to note if the shop is registered for GST.

### 3.3.2 Mobile money

Mobile money is a common payment method. The IJSSMER article on mobile money in Sierra Leone names Orange Money, Africell AfriMoney and QCell as the main operators (`https://ijssmer.com/pub/ijssmer/article/download/140/141/241`). The IGC blog on mobile money in Sierra Leone describes the wider adoption trend (`https://www.theigc.org/blogs/how-sierra-leone-can-join-west-africas-mobile-money-revolution`). FreetownPOS records mobile money as one generic method. It does not call operator APIs. Transaction references are entered by the cashier in the shop's own process.

### 3.3.3 Electricity

Electricity supply is unreliable. The national utility EDSA publishes timetables with daytime supply in some areas for only part of the day. Outside sources report partial daytime supply and occasional widespread failures in Freetown (see references). These are the reasons the system runs offline on one laptop with a local database, and the reason the setup guide asks users to back up the `local-data` folder.

The team did not verify outage statistics for this report. No hour counts are quoted here; the sources are cited for context only.

## 3.4 Requirements elicitation

Requirements came from the COMP318 brief and the feature list for round 2 (F1 to F6). Three scenario interviews were recorded on 9, 10 and 11 November 2026, one each with a shop owner, a cashier and a credit customer. They cover invented businesses and are labelled as such in `interviews.md`, which also maps each stated need to a requirement and to its code status. Two needs are not met in the build: PIN sign-in (gap) and the remaining credit limit on the receipt (partial). The full functional and non-functional list is in `requirements.md`.

## 3.5 Feasibility

- **Technical:** Bun, React, Hono and SQLite run on a standard Windows laptop. Offline setup is scripted.
- **Operational:** staff need basic computer use. Roles reduce risk.
- **Economic:** no licence fee and no hosting cost for a single shop.
- **Schedule:** the core system was built in the first round. Round 2 added F1 to F6 and the documents.

## 3.6 References

- NRA, Goods and Services Tax, Sierra Leone. https://nra.gov.sl/dtd/1
- NRA, GST for individuals and partnerships. http://mail.nra.gov.sl/individuals-and-partnerships/goods-and-services-tax
- IJSSMER, mobile money in Sierra Leone. https://ijssmer.com/pub/ijssmer/article/download/140/141/241
- IGC, How Sierra Leone can join West Africa's mobile money revolution. https://www.theigc.org/blogs/how-sierra-leone-can-join-west-africas-mobile-money-revolution
- sierraloaded.sl, EDSA timetable report. [URL TO CONFIRM from team notes before submission.]
- Forum News, Freetown power failures, 28 May 2025. [URL TO CONFIRM from team notes before submission.]
