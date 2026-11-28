# Lifetime fix · Vite hashed chunk 404 (vendor-lucide & lazy JS)

**Date:** 2026-11-28  
**Scope:** ALL stores · Flowers + Central (coffee / bleco / new tenants)  
**Symptom:** `vendor-lucide-XXXX.js: Failed to load resource: 404` → SPA freeze after partial FTP / stale HTML.

## Root cause

1. `index.html` / entry bundle preload `vendor-lucide-{hash}.js`.
2. Delta FTP race or incomplete upload left hash missing on Hostinger.
3. `.htaccess` only auto-refreshed missing `index-*.js` — other hashed JS got hard **404**.

## Lifetime fix (do not revert)

| Layer | Change |
|-------|--------|
| `public/assets/vite-chunk-resolve.php` | Missing `{prefix}-{hash}.js` → newest `{prefix}-*.js` on disk; else `stale-bundle-fallback.js`; **rewrites nested `./Chunk-hash.js` → resolver** |
| `public/spa-bundle.php` | Main index + `?chunk=` bodies rewrite hashed imports → `vite-chunk-resolve.php?f=` (bypasses hCDN poisoned static 404) |
| `public/.htaccess` + `public/assets/.htaccess` | **ALWAYS** route Vite hashed `/assets/{Name}-{hash}.js` (not only `!-f`) through resolver — hCDN skips missing-file rewrites |
| `public/api/router.php` + `index.php` | `souq_chunk` also prefix-resolves stale hashes |
| `scripts/deploy-delta.js` | Force-critical: `vendor-*.js`, `vite-chunk-resolve.php`, `spa-bundle.php` |
| `scripts/deploy-az-hot.mjs` | Gate + priority upload `vendor-lucide-*` + resolver + `.htaccess` |

### 2026-11-28 follow-up (DynamicThemeRenderer / themeSettingsStore)

**Symptom:** `DynamicThemeRenderer-*.js` + `themeSettingsStore-*.js` hard **404** (HTML) on `giftshop-sa.com` while `vite-chunk-resolve.php?f=…` returned **200** (`prefix:`). Root cause: hCDN HTML-404 on missing/poisoned static hash; `!-f` rewrite never ran; entry still imported stale hashes.

**Fix shipped:**
1. `spa-bundle.php` + `vite-chunk-resolve.php` rewrite nested `./Chunk-hash.js` / `assets/Chunk-hash.js` → `/assets/vite-chunk-resolve.php?f=…`
2. `.htaccess` ALWAYS routes Vite hashed JS through resolver (not only `!-f`)
3. **FTP web root = `/`** — nested `/public_html` is a decoy; hot uploads there never reach Apache (`FTP_FLOWERS_DIR=/`)

**Live verify (flowers + central):** `X-Souq-Spa-Ver: c02-chunk-resolve-rewrite`, spa body contains `vite-chunk-resolve.php?f=DynamicThemeRenderer`, admin shell uses `/assets/spa-bundle.php`.

## Test gate

1. Request a **wrong** lucide hash → HTTP 200 from resolver (prefix match or stale refresh), not raw 404.
2. Live `GET /assets/vendor-lucide-{current}.js` → 200 after deploy.
3. `/bleco` + coffee + flowers admin open without lucide console 404.
