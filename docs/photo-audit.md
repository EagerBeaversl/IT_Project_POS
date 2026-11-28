# Product photo audit

Checked 2026-11-28 against packages/web/src/api/util/demo-catalog.ts (77 SKUs), packages/web/public/catalog/*.webp (48 files) and CREDITS-PHOTOS.md (43 credited SKUs).

| Status | Count | SKUs |
|---|---|---|
| Photo file and credit row | 27 | BABYPOW-100, BEANS-500, BISSAP-300, BLEACH-500, BOOK-A5, BRUSH-1, CHOC-200, CUBE-10, DETERG-200, GROUND-250, MATCH-1, NOOD-70, NUT-100, OATS-500G, OIL-1L, PASTE-70, PEN-BLUE, PENCIL-HB, PEPPER-50, RICE-1KG, RICE-5KG, RULER-30, TEA-25, TISSUE-1, TOM-70, WATER-500, WIPES-40 |
| Photo file, no credit row (licence unverified) | 21 | BABYSOAP-75, BATH-100, BEAN-CAN, BIS-60, COFFEE-50, FLOUR-1KG, GARRI-1KG, GINGER-300, JUICE-250, LOTION-150, MACK-155, MILK-170, MILLET-1KG, NAPPY-M-8, PALM-500, PEANUT-250, SALT-500, SARD-125, SOAP-150, SPONGE-2, SUGAR-1KG |
| Credit row, photo file missing | 16 | BABYCEREAL-200, BATTERY-AA, BOTTLE-250, CANDLE-6, CHOCBAR-40, COLA-330, CORNFLAKE-375, CRISPS-40, ENV-10, GUM-5, NOTE-A4, PINE-420, RAZOR-3, SANIT-10, SHAMPOO-200, SPRAY-300 |
| No photo at all (shows no image in app) | 29 | BABYCEREAL-200, BATTERY-AA, BOTTLE-250, BULB-9W, CANDLE-6, CHOCBAR-40, COLA-330, CORNED-340, CORNFLAKE-375, CRISPS-40, CUSTARD-300, DEODOR-150, ENV-10, GLUE-21, GUM-5, HONEY-250, KETCHUP-340, MALT-330, MILKPOW-400, NOTE-A4, PINE-420, RAZOR-3, SANIT-10, SCOUR-500, SHAMPOO-200, SPAGHETTI-500, SPRAY-300, SWEET-100, VINEGAR-500 |

Conclusion: the app does not have a real photo for every SKU. Do not claim real photos for the full catalogue. Fix by re-downloading the 16 missing files from the credited Commons pages and adding credit rows for the 21 uncredited files, or by stating coverage as partial.
