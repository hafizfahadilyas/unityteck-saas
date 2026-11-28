# 41 — Souq Default Template Theme · Step Execution

**Parent:** `docs/38` · Settings: `docs/37` · Rule: `.cursor/rules/souq-default-template-theme-lock.mdc`  
**Spec:** ثيمات المتجر.docx (`docs/_incoming/store-themes-doc.txt`)

Build order: **`store-souq-default`** on central → then every new merchant inherits the same pack.

---

## Status tracker

| Step | ID | Status | Gate |
|------|-----|--------|------|
| 1 | SDT-01 | **DONE** | `store-souq-default` + `ProvisionNewStoreService` + `theme-souq-common-retail` |
| 2 | SDT-02 | **DONE** | 17 home blocks TS + PHP synced (`defaultHomeBlocks.ts` ↔ `SouqCommonSettingsDefaults.php`) |
| 3 | SDT-03 | **DONE** | Placeholder media `/images/souq-placeholder-hero.svg` (no stock URLs on provision) |
| 4 | SDT-04 | **DONE** | MySQL retail + 17 blocks + placeholders; resolve retail; deploy ultra completes live SVG/gateway |
| 5 | SDT-05 | **DONE** | Bridge docs/37 ↔ Customize UI · `SOUQ_PAGE_SECTIONS` · coffee leak hidden · منصة سوق toggles |
| 6 | SDT-06 | **DONE** | Page Builder Souq variants wired (`getTemplatesForSection(..., 'souq')`) |
| 7 | SDT-07 | **DONE** | Isolation smoke PASSED · provision asserts · flora builder fallback fixed |
| 8 | SDT-08 | **DONE** | Full PDF home pack live on `souq-default.mieraf-ksa.com`: 21 blocks · placeholders (all 7 SVGs 200) · products clean · Customize/Page Builder chunks live · A-Z smoke CLEAR (2026-11-28). Central UI delta 258 files + API hotfiles. |
| 9 | SDT-09 | **IN PROGRESS** | PDF pixel parity — see `docs/42`. **09-01…07 DEPLOYED · OWNER LOCK**. **09-08 CODE DONE** (wire Detailed/Tabs). Next open: **09-09** videos/reels (after Owner deploy 09-08). |

---

## Testing before every step (LOCKED)

1. `GET /api/health` → `active_live_mysql`
2. `GET /api/storefront/resolve-domain?domain=souq-default.mieraf-ksa.com` → `store-souq-default` + `theme-souq-common-retail`
3. `GET /api/storefront/theme?store_id=store-souq-default` → 21 blocks after SDT-08 reset, hero = `/images/souq-placeholder-*.svg` (no unsplash)
4. `GET /api/products?store_id=store-souq-default` → real rows or empty; images = placeholders (no stock CDN)
5. Secrets scan on changed paths · `npm run lint` / build when code touched

## SDT-04 — Live template domain (ops)

1. Central MySQL apply: `node scripts/apply-sdt04-souq-default.mjs` (theme + 17 blocks + product placeholders)
2. Optional ensure store: `php apps/api/scripts/ensure-souq-default-store.php`
3. **User asks deploy** → `npm run deploy:fast:central` (placeholders SVG + UI) + API/gateway hotfile (`public/api/index.php`, `SouqCommonSettingsDefaults.php`, `ProvisionNewStoreService.php`)
4. Re-probe checklist above + open `https://souq-default.mieraf-ksa.com/`

---

## Merchant lifecycle (after SDT-04)

1. Master creates store → `POST /api/stores` → bootstrap common theme + starter catalog
2. Merchant `/admin` → Customize Themes (logos, colors, WhatsApp, product card, header/footer)
3. Page Builder → enable/order sections → change `templateStyle` per section → Publish
4. Buy extra theme → Activate → catalog/orders **unchanged**; only design swap + `by_theme` archive

---

## Code map

| Area | Path |
|------|------|
| Default blocks (UI) | `src/themes/souqCommon/defaultHomeBlocks.ts` |
| Default blocks (API provision) | `apps/api/app/Support/SouqCommonSettingsDefaults.php` |
| Placeholders | `src/themes/souqCommon/souqMediaPlaceholders.ts` · `public/images/souq-placeholder-*.svg` |
| Section variants catalog | `src/themes/souqCommon/souqSectionStyleVariants.ts` |
| New store install | `apps/api/app/Services/Store/ProvisionNewStoreService.php` |
| Storefront shell | `src/themes/souqCommon/theme.config.ts` → `MeccaGiftsThemeView` (generic retail) |

---

## After SDT-07 — before deploy (owner gate)

1. Local code complete for SDT-01…07 (Customize + Builder variants + provision).
2. Live MySQL for `store-souq-default` already has retail + 17 blocks + placeholders.
3. Pre-deploy smoke: `node scripts/smoke-predeploy-souq-default.mjs` (+ `smoke-sdt07-provision.mjs`).
4. **Deployed (central full A→Z):** fresh `vite build` + resilient assets upload (`index-C1Yfmzwc.js` live) + placeholders HTTP 200. Browser storefront OK (hero + sections, 0 Unsplash, 0 chunk 404). A-Z / SDT-07 / predeploy **CLEAR**.
5. Lifetime fixes shipped: hero slide normalize (`imageUrl`→`image`), Souq Unsplash removed (Curated/Promo/Magazine), null `activeStore` guards, theme error message visible.

### Deploy pack (when owner asks)

```bash
npm run deploy:fast:central
# + API/gateway hotfiles: public/api/index.php, SouqCommonSettingsDefaults.php, ProvisionNewStoreService.php
```

## Roman Urdu status line

Har step ke baad: **Ho gaya** / **Baqi** + agla `SDT-xx`.