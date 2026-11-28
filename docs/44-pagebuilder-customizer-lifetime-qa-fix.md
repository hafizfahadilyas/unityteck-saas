# 44 — Page Builder + Customize Themes · Lifetime QA Fix

**Status:** LOCKED · 2026-11-27  
**Next step:** `CLOSED` (deploy may need re-run if Hostinger race left stale bundles)  
**Hosts:** Flowers `giftshop-sa.com` · Central `mieraf-ksa.com` (coffee / bleco)  
**Related:** `docs/31` · zero-mock · coffee UI lock · no-language-mix · no-deploy-without-ask (owner asked deploy after final gate)

## Protocol

1. One `NEXT` row only. Implement that id. Run its **Test**. Then mark `DONE`, promote next to `NEXT`.
2. Empty → empty. No fake KPIs, Unsplash on live path, invented FAQ/testimonials.
3. Builder change that claims “live apply” must reach storefront for that `store_id` after Publish — or the control must be removed/disabled with honest empty state.
4. Deploy **only** after `PBQ-FINAL` passes (owner asked).

## Steps

| ID | Status | Work | Test |
|----|--------|------|------|
| PBQ-01 | DONE | Zero-mock: Metrics invent KPIs off; FAQ/testimonials empty when no API; strip Unsplash luxury presets from builder image picker (local `/images/` or media only) | Grep clean on Metrics/FAQ/Testimonials/InspectorImageUpload |
| PBQ-02 | DONE | Flowers live: pass `b.settings` into hero + FAQ + testimonials + metrics; wrapper bg/padding/minHeight; hero block slides win | `wrapPublishedBlock` + `MotionHeroSlider slides=` |
| PBQ-03 | DONE | Bleco: builder canvas honest compact — no Mecca floral paint for car blocks | `data-car-builder-honest` |
| PBQ-04 | DONE | Coffee inspector note: HiBrew bg/padding not painted; Customize path clear | CoffeeBuilderSectionInspector copy |
| PBQ-05 | DONE | Height: `minHeight` in UniversalSectionInspector + canvas wrap + live flowers wrapper | minHeight wired |
| PBQ-06 | DONE | Reset default toast theme-aware + Save Draft/Publish reminder (no fake “24 sections”) | handleResetAllBlocksToDefault |
| PBQ-FINAL | DONE | Secrets clean · build OK · health MySQL · critical ultra upload (index + VisualThemeBuilder + MeccaGifts + Customizer) both hosts — full 300-file delta kept failing mid-FTP races; live entry `index-Ddtu7dEo.js` HTTP 200 | Live critical assets 200 flowers+central |

## Ban

- Fake metrics / Unsplash on storefront
- Claiming builder→live for coffee home order without wiring `HomePage` (out of scope unless PBQ-04 expands)
- Deploy before PBQ-FINAL
