# 42 — Souq PDF Pixel Parity (ثيمات المتجر) · SDT-09

**Live template:** `https://souq-default.mieraf-ksa.com/` · `store-souq-default` · `theme-souq-common-retail`  
**Spec:** `docs/_incoming/store-themes-doc.txt` · `docs/37-souq-common-theme-settings-schema.md`  
**Parent:** `docs/41-souq-default-template-theme-execution.md`

**Rule:** Same colors/backgrounds/fonts as PDF refs; **images = `/images/souq-placeholder-*.svg` only** until merchant upload. All sections **dynamic** via Page Builder + Customize Themes (`store_id` isolated).

---

## SDT-09 tracker (step-by-step)

| Step | ID | PDF module | Storefront / settings | Status |
|------|-----|------------|------------------------|--------|
| 1 | SDT-09-01 | Global color + font + scrollbar | `souqStorefrontCssVars` · root `data-theme=souq-common` | **DEPLOYED · OWNER LOCK** (Fahad 28 Nov — na chheṛo) |
| 2 | SDT-09-02 | Top bar + navbar + cart/lang | `SOUQ_HEADER` defaults + flora hex remap under `.souq-common-theme-root` | **DEPLOYED · OWNER LOCK** |
| 3 | SDT-09-03 | Hero advanced slider | `MotionHeroSlider` CTA/arrows → `--souq-primary` | **DEPLOYED · OWNER LOCK** |
| 4 | SDT-09-04 | Brand logos animation | `MarqueeBanner` → Souq CSS vars | **DEPLOYED · OWNER LOCK** |
| 5 | SDT-09-05 | Categories (circle + cards + shapes) | `TopCircularCategories` · `ShopByCategorySection` Souq tokens + shapes | **DEPLOYED · OWNER LOCK** |
| 6 | SDT-09-06 | Product cards 3 designs + slider 3-wide | `ProductCard` · mixed 3-wide · Souq overlay | **DEPLOYED · OWNER LOCK** |
| 7 | SDT-09-07 | Featured / trending / best selling | Souq → `ProductSectionSlider` mixed 3-wide | **DEPLOYED · OWNER LOCK** |
| 8 | SDT-09-08 | Detailed + custom products showcase | `SouqDetailedProductsSection` + `SouqProductTabsSection` wired for Souq; flowers CuratedShowcase untouched | **CODE DONE** (2026-11-28) · live after Owner `deploy:fast:central` + SDT-08 blocks re-apply if published_blocks empty |
| 9 | SDT-09-09 | Videos / reels advanced | `SocialReelsSection` | PARTIAL |
| 10 | SDT-09-10 | Offer banner + countdown timer | `PromoCountdownBanner` · `PromoBannersPair` | PARTIAL |
| 11 | SDT-09-11 | Metrics / trust / better shopping | `StoreFeaturesBar` · `MetricsSection` | PARTIAL |
| 12 | SDT-09-12 | Customer reviews | `TestimonialsSection` (API `reviews` per store) | PARTIAL |
| 13 | SDT-09-13 | Blog / articles advanced | `MagazineSection` | PARTIAL |
| 14 | SDT-09-14 | FAQ advanced | `FaqSection` | PARTIAL |
| 15 | SDT-09-15 | Custom links / shapes | Builder custom blocks (links module) | PENDING |
| 16 | SDT-09-16 | Footer + newsletter once | `Footer` · `NewsletterSection` (no duplicate) | **NEXT** |
| 17 | SDT-09-17 | Product details card (PDP) | `ProductDetailPage` + `productPage` settings | PENDING |
| 18 | SDT-09-18 | Page Builder ↔ Customize full matrix | `souqSectionStyleVariants` + smoke | PARTIAL |

---

## Live check gate (every SDT-09 step)

1. `GET /api/health` → `active_live_mysql`
2. `GET /api/storefront/theme?store_id=store-souq-default` → block count + no unsplash
3. Open `https://souq-default.mieraf-ksa.com/` — hero, marquee, all sections scroll, 0 chunk 404
4. `node scripts/smoke-predeploy-souq-default.mjs` + `node scripts/smoke-sdt-atoz-final.mjs`
5. Deploy **only when owner says** `deploy:fast:central`

---

## Apply pack to live MySQL (after code merge)

```bash
node scripts/apply-sdt08-souq-default.mjs
```

Updates `published_blocks` + product placeholders for `store-souq-default`.

---

**Roman Urdu:** SDT-08 = 21 blocks on API. SDT-09 = **100% PDF look** (colors/layout/motion), same dynamic settings — step table above.