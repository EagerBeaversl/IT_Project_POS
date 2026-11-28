# FreetownPOS — Design

A point-of-sale and stock-control app for a small provisions shop in Freetown, Sierra Leone. Runs in a browser on the shop counter PC (Windows). Job: ring up a sale in a few taps, and let the owner see stock, cash and discrepancies without a paper ledger.

Direction: bold, dark-first, high contrast, one bright accent. Black page, white ink, heavy type, hard rules, and a single lime accent that marks the thing you can press or the thing that is selected. Light mode is a full mode with the same hierarchy: white page, black ink, same accent.

## Color

Defined as CSS variables in `packages/web/src/web/styles.css`. Two token sets: `:root` (light) and `.dark`. Dark is the default. Switch via a `dark` class on `<html>`.

| Token | Light | Dark | Use |
|-------|-------|------|-----|
| background | #FFFFFF | #000000 | Page |
| surface | #F2F2EE | #121212 | Cards, table, cart panel |
| surface-raised | #FFFFFF | #1C1C1C | Popovers, hover on surface |
| sunken | #E6E6E0 | #0A0A0A | Sidebar, inputs, table header |
| foreground | #0A0A0A | #FFFFFF | Primary text, headings |
| muted | #4D4D4D | #B3B3B3 | Labels, helper text |
| border | #0A0A0A | #3A3A3A | Strong rules (2px) |
| border-soft | #CFCFC8 | #242424 | Card edges |
| accent | #C6F432 | #C6F432 | Primary buttons, active nav, selected states, focus ring (dark) |
| accent-foreground | #0A0A0A | #0A0A0A | Text on accent |
| ring | #0A0A0A | #C6F432 | Focus outline |
| success | #166534 | #4ADE80 | Stock in, matched cash-up |
| warning | #92400E | #FBBF24 | Low stock |
| danger | #B91C1C | #FF6B6B | Out of stock, discrepancy, errors |

Rules:
- One accent colour. Lime is a fill, never text on a light background, because lime text on white fails. Lime always carries black text.
- Status colours are for meaning, never decoration.
- Measured contrast (WCAG): dark body 21:1, dark muted on surface 8.9:1, accent text 15.5:1, dark danger 6.8:1. Light body 19.8:1, light muted 7.5:1, light success 6.4:1 on surface (7.1:1 on page) after darkening, light danger 5.8:1, light warning 6.3:1.

## Typography

- Single family: **Archivo Variable** (self-hosted via `@fontsource-variable/archivo`, so it works with no internet at the shop).
- Headings: 800 weight, tight tracking (-0.02em to -0.03em). Page title 32px. Card titles 16px uppercase, 700, 0.06em tracking.
- Body 15px / 400. Labels 12px / 600 muted. Buttons 700.
- Numbers: `font-variant-numeric: tabular-nums` everywhere money or quantity appears.
- Money: `Le 12,500`, whole Leones, no decimals.

## Layout

- Desktop-first (1280px+), usable down to 960px. Counter PCs are often 1366×768, so the sales screen fits without page scroll.
- Left sidebar 232px on the `sunken` colour with a 2px right border. Nav items 40px tall, lucide icons, active item filled with the accent.
- Bottom of sidebar: user name and role, theme toggle (Dark / Light / System, dark default), sign out.
- Main area: page header (32px title, one line of subtitle, 2px rule underneath), then content.
- Sales screen: product grid and a sale panel. The total is the largest type on the screen.

## Components

- Button: primary (accent fill, black text, 700), outline (2px ink border, fills on hover), ghost, danger (text). Heights 36px default, 44px for the main action.
- Input: 44px height, 2px border, `sunken` fill, focus outline in `ring`. Inputs keep a visible label above them, never placeholder-only.
- Table: header on `sunken`, 13px text, row hairlines, numbers right aligned. Columns keep padding so values never run together.
- Badge: pill, 12px. Ok (success), Low (warning), Out (danger), Neutral (muted).
- Product tile: name, category, price, stock badge. Tap to add. Out-of-stock disabled with the reason shown.
- Theme toggle: segmented control in the sidebar footer. Stored in localStorage as `freetownpos.theme`. Default: Dark.
- Icons: lucide-react only. No emoji.

## States (every page)

- Loading: skeleton blocks shaped like the content, shown only after 150ms.
- Empty: one sentence, one action. No illustrations.
- Error: plain-language message, the technical detail in muted text, and a Retry button.
- Pending action: the button shows its pending label and is disabled; the form stays filled if the request fails.
- Success: inline confirmation near the action, not a modal.
- First run: with no accounts, sign-in is replaced by a setup form that creates the owner account.

## COMP318 expansion
- Extend the current interface, preserving its contrast, spacing and sidebar groups. Restock goes in Buying. Photos are compact catalog cues with a consistent border and a placeholder for missing images. Bundled fictional pack illustrations are labeled as samples in the editor.

## COMP318 submission release
- Public home uses Archivo, the existing black/white/lime tokens, an editorial hero, a fictional receipt preview, and a three-step quick start. Keep all shop data behind sign-in; offer desktop and mobile-friendly entry links.
- Settings adds business email, website, receipt header and a short store code. Show the changes in the receipt preview and on printed receipts. Demo tools are separate from business details and explicitly offline-only.
- Retain bundled illustrations where no licensed representative product photo is available; distinguish them at the product editor.
