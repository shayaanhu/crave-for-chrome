# From Stash → Crave: Scaffold Migration Plan

## What you do once (30 minutes)

```
# 1. Copy the repo to a new folder
cp -r stash-for-chrome crave-for-chrome
cd crave-for-chrome

# 2. Fresh git history
rm -rf .git
git init
git add .
git commit -m "init: scaffold from stash-for-chrome"

# 3. Install deps (same lockfile works)
npm install
```

---

## Files to keep unchanged

| File | Why |
|---|---|
| `tsconfig.json` | Identical config works |
| `vitest.config.ts` | Identical |
| `tailwind.config.ts` | Identical — change tokens in app.css, not here |
| `.gitignore` | Identical |
| `src/lib/utils.ts` | `cn()` helper is universal |
| `src/components/ui/*` | All shadcn components reused as-is |
| `.aso/render_icons.mjs` | Just change input SVG |
| `.aso/render_screenshots.mjs` | Just change HTML templates in .aso/shots/ |
| `.aso/run_keywords.py` | Just change seed keywords |
| `test/setup.ts` | Identical chrome mock setup |

---

## Files to update (not rewrite)

### `package.json`
```diff
- "name": "stash-for-chrome",
+ "name": "crave-for-chrome",
```
Scripts stay identical: `dev`, `build`, `typecheck`, `test`, `zip`, `screenshots`, `icons`.

### `wxt.config.ts`
```diff
  manifest: {
-   name: "Stash - Tab Manager, Save & Restore Tabs",
+   name: "Crave - Wishlist & Gift Planner",
-   description: "Save all your tabs in one click...",
+   description: "Save products from any website. Share wishlists with family. Never get a duplicate gift again.",
-   version: "1.0.2",
+   version: "1.0.0",
-   permissions: ["contextMenus", "storage", "unlimitedStorage", "tabs", "alarms"],
+   permissions: ["storage", "unlimitedStorage", "alarms", "activeTab", "scripting"],
  }
```

### `src/styles/app.css`
Change the `@theme` tokens. Keep the Tailwind imports, font setup, scrollbar styles, animation utilities. Just swap the palette:
```css
/* Stash: ink + buttermilk */
/* Crave: plum + warm cream */
--color-bg: #FAF7F2;
--color-surface: #FFFEFB;
--color-ink: #3D1F2E;      /* deep plum */
--color-accent: #C0614A;   /* terracotta */
```

### `docs/privacy.html`
- Replace "Stash" with "Crave" throughout
- Update the data collection table (add: product URLs, prices, images; remove: tab session data)
- Update contact email

---

## Files to delete

```
entrypoints/background.ts     → delete, rewrite from scratch
src/shared/storage.ts         → delete, rewrite with new schema
src/shared/types.ts           → delete, rewrite with WishItem/WishList
src/shared/messages.ts        → delete, rewrite with new message types
src/shared/session-utils.ts   → delete entirely (tab-specific logic)
src/popup/PopupApp.tsx        → delete, build new UI
src/options/OptionsApp.tsx    → delete, build new settings
src/onboarding/OnboardingApp.tsx → delete, build new flow
src/components/empty/         → delete both empty state components
test/session-utils.test.ts    → delete
test/storage.test.ts          → delete (rewrite for new schema)
stash-prd.md                  → delete
stash-design-spec.md          → delete
ASO.md                        → delete, rewrite for Crave
STORE-SUBMISSION.md           → delete, rewrite for Crave
.aso/shots/*.html             → delete all, build new screenshot templates
```

---

## New files to create

```
entrypoints/content.ts         → product extraction content script (NEW)
entrypoints/background.ts      → price check alarm, message bus (NEW)
src/shared/types.ts            → WishItem, WishList, CraveSettings (NEW)
src/shared/storage.ts          → mutate() pattern kept, new schema (NEW)
src/shared/messages.ts         → SAVE_ITEM, DELETE_ITEM, etc. (NEW)
src/shared/extractor.ts        → OG + JSON-LD + DOM extraction logic (NEW)
src/shared/affiliate.ts        → retailer detection + link injection (NEW)
src/popup/PopupApp.tsx         → visual grid UI (NEW)
src/options/OptionsApp.tsx     → affiliate opt-out, list management (NEW)
src/onboarding/OnboardingApp.tsx → first-save walkthrough (NEW)
src/components/WishCard.tsx    → product card component (NEW)
src/components/ListSelector.tsx → occasion tab picker (NEW)
src/components/empty/EmptyList.tsx → empty state for new list (NEW)
test/extractor.test.ts         → extraction logic unit tests (NEW)
test/storage.test.ts           → new schema storage tests (NEW)
```

---

## The content script (biggest new piece)

Stash had no content script — it read tabs from the background SW. Crave needs one to read the current page's product data.

```ts
// entrypoints/content.ts
export default defineContentScript({
  matches: ["<all_urls>"],
  runAt: "document_idle",
  main() {
    chrome.runtime.onMessage.addListener((msg, _sender, respond) => {
      if (msg.type === "EXTRACT_PRODUCT") {
        respond(extractProduct());
      }
    });
  }
});

function extractProduct(): ExtractedProduct {
  // 1. Try JSON-LD
  const jsonld = extractJsonLd();
  if (jsonld) return jsonld;
  // 2. Try Open Graph
  const og = extractOpenGraph();
  if (og) return og;
  // 3. DOM heuristics
  return extractFromDom();
}
```

---

## Supabase setup (for sharing — week 4)

1. Create free Supabase project at supabase.com
2. Run the two-table SQL from the PRD
3. Add `SUPABASE_URL` and `SUPABASE_ANON_KEY` to wxt.config.ts as env vars
4. Use `@supabase/supabase-js` (add to package.json)
5. The sharing module reads/writes via anon key — no user accounts needed

---

## Build order (5 weeks)

| Week | Focus | Done when |
|---|---|---|
| 1 | Scaffold + types + extraction stub | `npm run build` succeeds, popup renders empty list |
| 2 | Save flow works end-to-end | Click icon on Amazon, item appears in popup |
| 3 | Lists + affiliate + price check | Multiple lists, Buy button works, price updates on open |
| 4 | Sharing + claiming | Share link opens in browser, family can claim |
| 5 | Polish + ASO + store submit | Icons, screenshots, landing page, store listing live |
