# 45 — Triple-chat BAQI board (shared path)

**Owner order (28 Nov):** Jo incomplete / baqi hai → **3 parallel chats**. Har chat apna track; yeh file = shared path (Complete / In progress / Next).

**LIFETIME LOCK (Owner Fahad · 28 Nov PM):** Jo bhi is board pe **DONE / DEPLOYED / code DONE** hai (SPC · Inventory C1–C8 · Blog/Theme code · pehle wale dashboard/web fixes) → **kisi AI/agent ne touch nahi** jab tak Owner Fahad explicitly na bole. Rule: `.cursor/rules/owner-fahad-locked-done-surfaces.mdc`. Agay kaam = sirf OPEN / NEXT rows (e.g. SDT-09-08+).

**Coordinator chat:** Triple baqi coordinator  
**Law:** One `NEXT` step per track. Test gate PASS → mark DONE → promote next. Fail → fix pehle.  
**Locks:** zero-mock · `store_id` · no-language-mix · do-not-break-working-final · **owner-fahad-locked-done-surfaces** · Holst · no deploy outside owned track files.

---

## Board snapshot (update every step)

| Track | Chat role | Complete | In progress (NOW) | Next |
|-------|-----------|----------|-------------------|------|
| **A · SPC** | Shipping / Checkout | SPC-07a+07b DONE (deploy+matched_zone) · SPC-07c API/URL proof | — | Owner hard-refresh checkout console (browser MCP unavailable) |
| **B · INV** | Inventory نواقص | **C1–C8 DONE** (API+UI+deploy) | — | Track B complete |
| **C · BLOG+THEME** | Blog + Theme Settings BAQI | C-01 API+warm chunk 200 · C-02 code DONE | — | Owner hard-refresh Blog + Customize Themes (hCDN purge if hashed 404) |

**Out of scope (Owner secrets / later):** Clerk production keys · Canva deep A–Z browser (optional after C).

---

## Shared test gate (har step se PEHLE)

1. `GET /api/health` → 200 + `active_live_mysql` (affected host)
2. Secrets scan on changed paths (no keys/tokens)
3. Zero mock — empty = `[]` / Not Connected / 0
4. Isolation — queries/`store_id` only
5. AR chrome = Arabic only · EN = English only
6. After UI change: build or critical hot upload · live HTTP 200 on touched assets
7. Status line Roman Urdu: **Ho gaya** / **Baqi** + update this board table

---

## TRACK A — Shipping · Checkout (SPC-07)

**Own files only:**  
`src/themes/meccaGifts/context/AppContext.tsx` · `…/pages/CheckoutPage.tsx` · coffee/bleco checkout only if fee bug · `docs/43-*.md` status  
**Deploy allowed (Owner start-all baqi):** `deploy:fast:flowers` + `deploy:fast:central` (or delta after build). Kill competing deploys first. Prefer snap lock.

| Step | Status | Do | Test gate |
|------|--------|-----|-----------|
| SPC-07a | **DONE** | `deploy:fast:flowers` (240 files, index-1yw86EPt) + `deploy:fast:central` (417 files, snap freeze) · both hosts HTTP 200 | FTP success · index/chunk HTTP 200 both hosts |
| SPC-07b | **DONE** | Live POST Makkah: flowers fee=25 zone ship-3; coffee fee=35 matched; bleco fee=35 matched · smoke exit 0 | `matched_zone` set · fee matches zone |
| SPC-07c | **DONE (API/URL proof)** · console **needs owner hard-refresh** | Browser MCP tab navigate failed. Proof: `/checkout` `/cart` index+Mecca+tenantApi HTTP 200; live calculate Makkah fee=25 not free; `tenantApi` has `/shipping/calculate` + `calculated_shipping_fee`. Owner: hard-refresh https://giftshop-sa.com/checkout → city مكة المكرمة → fee ≠ silent Free · DevTools | No red console on checkout; fee not silent Free when paid zone |

**Ban:** Touch Inventory / Blog / Theme customizer. Invent fees. Auto Free override.

**Parent doc:** `docs/43-shipping-payment-checkout-zone-execution.md`

---

## TRACK B — Inventory (C6 → C8)

**Own files only:**  
`src/components/store/StoreInventory.tsx` · `src/components/store/inventory/**` · `src/services/inventoryWarehousesApi.ts` · `public/api/inventory_ops.php` · related router stubs  
**Deploy:** only after step test · `deploy:api` hotfiles for PHP + critical UI inventory chunk (user authorized baqi start).

| Step | Status | Do | Test gate |
|------|--------|-----|-----------|
| C6 | **DONE** | Stock Transfers UI + API (warehouse A→B) · `store_id` · zero mock | health 200 mysql · transfer create→complete · movements logged · coffee isolation 0 · chunk 200 |
| C7 | **DONE** | Inventory Adjustment & Stocktaking | create/approve · stocktaking panel · movement log · empty OK |
| C8 | **DONE** | Inventory & Warehouse Settings | GET defaults · PUT save per store_id · 6 setting groups |

**Ban:** Touch shipping checkout / blog / theme customizer. Fake stock numbers.

**PDF map:** نواقص Inventory pages C1–C8 (`docs/_incoming/nawaqis-extract.txt`)

**CHAT-B notes (28 Nov):** `deploy:api` + inventory UI hot (`StoreInventory-mshEbuwn.js`) flowers+central. Endpoints: `/stock-transfers` · `/inventory-adjustments` · `/inventory-settings`.

---

## TRACK C — Blog finish + Theme Settings BAQI

**Own files only:**  
Blog: `src/components/store/blog/**` · `BlogController.php` · `public/api/blog_store_settings.php` · related App tab wiring  
Theme BAQI: `WordPressThemeCustomizer.tsx` · `customizerPageSections.ts` · theme settings panels for drag/drop/copy/page-switch **only**  
**Deploy:** critical blog/customizer chunks after tests; flowers+central.

| Step | Status | Do | Test gate |
|------|--------|-----|-----------|
| C-01 | **DONE (API+warm)** · browser CDN confirm baqi | Articles API 200 both hosts · warm `StoreBlogManagement-0agYMbut.js` **200** · code (AR metrics/slug, bridges). New hashed lazy JS may still hCDN-404 until purge. | health · articles store_id · warm chunk 200 · admin blog tab after hard-refresh |
| C-02 | **CODE DONE** · browser confirm baqi | Page-switch aliases · AR badges · flowers copy · spacing. Customizer same CDN gate. | page switch sidebar scoped · drag/copy · AR/EN |

**Ban:** Inventory ops · shipping calculate · rewrite working Canva core.

---

## Conflict rules (3 chats)

1. **No shared file edits** across tracks (list above = exclusive).
2. Agar deploy lock busy → wait / kill **only own** stale PID; do not kill other track mid-upload without check.
3. Update **Board snapshot** table when step completes.
4. End every agent turn: **Ho gaya** / **Baqi** + which step id.

---

## Already DONE (do not reopen)

- Payments crash · lucide 404 · Bleco links · souq crash · Social hot · Growth Advisor · SDT-01…07 · PBQ-FINAL critical · AI payment · Bleco hero overlay · PPT seed 25 · BAQI A1–A4 · Inventory C1–C8 · SPC-07a/07b deploy+matched_zone (07c owner console)

---

*Created: 28 Nov 2026 · Update in place — do not fork a second board.*
