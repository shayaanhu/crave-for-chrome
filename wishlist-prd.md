# Wishlist Extension — Product Requirements Document

**Working title:** Crave (siblings with Stash — both about saving things you value)
**Alternative names:** Covet, Pluck, Keep, Wishful
**Version:** 0.1 draft
**Date:** June 2026

---

## 1. The Problem

Amazon removed external wishlist items in March 2023. Before that, Amazon Assistant let you add products from any website to your Amazon wishlist. That product is dead. Nobody has filled the gap at scale.

The result: when you want something from H&M, IKEA, Etsy, and Amazon all at once, you have no single place to keep the list. You bookmark things, send yourself links, or write notes. When someone asks what you want for your birthday, you scramble. When two people buy the same gift, everyone feels awkward.

**The specific pains:**
1. No universal save-from-anywhere tool that actually works in the browser
2. Gift coordination is painful — duplicate gifts, unwanted gifts, $9.5B wasted annually in the US
3. Price drops go unnoticed — you saved something, forgot about it, it went on sale, you missed it

---

## 2. The Solution

A Chrome extension that lets you save any product from any website with one click, organize items into occasion-based lists, share lists with family and friends, and let people claim items privately so there are no duplicates.

**One-line pitch:** Save anything you want from anywhere on the web. Share with family. Never get a duplicate gift again.

---

## 3. Target Personas

### The Gift Receiver (primary)
Sarah, 28, living with her partner. Birthday coming up. She browses across Amazon, ASOS, Sephora, and a local pottery shop's website. She wants to send one link to her mum with everything she actually wants. She doesn't want to manage a spreadsheet. She wants something that looks good when she shares it.

### The Gift Giver (secondary)
Tom, 55, dad buying a Christmas gift. Gets a shared list link from his daughter. Wants to see what's left, claim something without his daughter knowing, and then buy it. Has never installed a Chrome extension before.

### The Deal Seeker (secondary)
Priya, 32, freelancer. Saves products she wants to buy eventually. Wants to know when the price drops so she doesn't have to keep checking. Has 40 browser bookmarks that are all shopping links.

---

## 4. Market Context

- US gifting market: **$107B/year** (2024), growing
- 26% of Americans use wishlists as gift guidance (NRF)
- $9.5B in unwanted gifts given annually
- **GoWish** (mobile app, no Chrome extension): 13.6M users, profitable, hit #2 US App Store Nov 2025
- **Moonsift** (best Chrome extension): only 40K users, 4.9 stars — no gift coordination features
- Amazon's 2023 removal of external wishlist items left an unfilled gap
- No Chrome extension has broken 100K users in this category

---

## 5. Business Model

### Primary: Affiliate commissions
When a user clicks "Buy" on a saved item, the extension redirects through an affiliate link. Transparent to the user — the price is identical, we earn a small commission.

- Amazon Associates: 1–10% depending on category
- ShareASale / CJ Affiliate: access to thousands of retailers at 5–15%
- Skimlinks: catch-all for retailers not directly partnered (takes 25% of commission)

**Revenue math at 100K users:**
- Assume 5K monthly purchases at avg $50 order × 7% avg commission = **$17,500/mo**
- This is the primary revenue engine. No subscription required to get here.

### Secondary: Premium subscription ($4.99/mo)
Unlocks: unlimited lists, price history graphs, price drop alerts via email, priority re-check frequency, family group (up to 6 people, shared claiming).

Free tier: 3 lists, basic price check on page visit, shareable links.

---

## 6. Core Features — MVP (v1.0)

### 6.1 One-click save from any product page
- Content script runs on every page
- When user clicks the extension icon (or a floating button), extract product data
- Extraction priority stack:
  1. JSON-LD `Product` schema (structured data)
  2. Open Graph tags (`og:title`, `og:image`, `og:price`)
  3. DOM heuristics (title tag, largest image, price patterns)
  4. Fallback: show form with pre-filled guesses, let user edit
- Extracted fields: product name, image URL, price, currency, retailer name, product URL
- User picks which list to add to (or creates new one)
- Confirmation toast with undo

### 6.2 Wishlist popup UI
- Visual card grid (product image + name + price + retailer)
- Multiple lists with occasion labels: General, Birthday, Christmas, Wedding, Anniversary, or custom
- Sort by: date added, price (low→high), retailer
- Mark item as purchased (grey it out, keep in list)
- Delete item
- Edit name/price manually (for when extraction fails)
- Search across all items

### 6.3 Share a list
- One-click "Share" generates a public URL (e.g. `crave.app/list/abc123`)
- Recipient can view the list in a browser — no extension required, no account required
- Each item shows claim status: Available / Claimed
- Recipient can claim an item — this is hidden from the list owner
- List owner sees their list normally; claimed items look normal to them
- Sharing requires our backend (Supabase) — this is the only server-side feature in v1.0

### 6.4 Buy button with affiliate links
- Each item card has a "Buy" button
- Clicking it opens the product URL via affiliate redirect
- Affiliate tag injected based on retailer detection
- Fallback to direct URL if no affiliate relationship exists

### 6.5 Price re-check on popup open
- When popup opens, re-fetch the saved product URL and re-extract the price
- If price changed: show diff badge ("Was £45, now £38") in green/red
- No background polling in MVP — only on popup open (avoids service worker complexity)

---

## 7. Core Features — v1.1 (Post-MVP)

### 7.1 Price drop alerts
- Background alarm (like Stash's trash-purge alarm) checks prices every 12h
- Sends Chrome notification when a tracked item drops in price
- Shows price history sparkline on item card

### 7.2 Mobile companion
- A simple PWA (Progressive Web App) at `crave.app`
- Lets gift givers view and claim from phone — key for the "Mum got the link, she's on her phone" use case
- Not a full mobile app, just a responsive web view of shared lists

### 7.3 Onboarding improvements
- Post-install page walks through saving first item
- Prompts user to save something from a current shopping tab they have open
- Shows share flow demo

---

## 8. Features Explicitly Out of Scope (v1.0)

- Browser sync across devices (would require accounts for all users)
- Import from Amazon wishlist
- Group buying / contribution pools
- Price comparison across retailers
- In-extension checkout
- Native mobile app

---

## 9. Design Direction

Sibling to Stash — same warm aesthetic, same Fraunces wordmark energy, same Tailwind v4 token system — but with its own palette.

Stash is **ink-and-buttermilk** (focused, productive, archival). Crave is **warm rose and cream** (desirable, celebratory, gifty).

- Background: warm cream `#FAF7F2`
- Surface: `#FFFEFB`
- Accent: a terracotta-rose like `#C0614A` or a deep plum `#7C3D6A`
- Product cards: slightly elevated, drop shadow, image-forward
- Animations: items "drop in" when saved, card lifts on hover
- Empty state: illustrated open box (not the squirrel — that's Stash's)

Popup dimensions: same 400px wide, taller scrollable list.

---

## 10. Technical Architecture

### What's reused from Stash (60%)
| Component | Reuse level | Notes |
|---|---|---|
| WXT framework setup | 100% | Same wxt.config.ts structure, change name/perms |
| TypeScript + Tailwind v4 | 100% | Same tsconfig, same CSS variable pattern |
| shadcn/ui components | 100% | Button, Card, Input, Tooltip, Toaster — all reused |
| Motion + Sonner | 100% | Animation and toast system identical |
| Background SW pattern | 80% | IPC message bus, alarm system — gut the tab logic |
| Storage mutation layer | 70% | `mutate()` pattern reused, schema completely replaced |
| Vitest test setup | 100% | Same vitest.config.ts and test helpers |
| ASO scripts | 100% | render_icons.mjs, render_screenshots.mjs, run_keywords.py |
| Popup + Options entrypoints | 80% | Same HTML shell + React mount, replace App component |
| docs/privacy.html | 70% | Same template, update data collection section |

### What's built fresh
| Component | Notes |
|---|---|
| `WishItem`, `WishList` types | Completely new schema |
| Content script (product extractor) | New entrypoint — `entrypoints/content.ts` |
| Affiliate link manager | New module — retailer detection + link injection |
| Sharing backend | Supabase project — lists table, claims table, public read API |
| PopupApp.tsx | Visual grid UI, occasion tabs, share button |
| OnboardingApp.tsx | Different flow — prompt to save first item |
| Branding / icons | New palette, new wordmark |
| Landing page | New docs/index.html |

### New permissions needed
```
"storage", "unlimitedStorage"  — same as Stash
"alarms"                        — same (for price check polling in v1.1)  
"activeTab"                     — read current tab for extraction
"scripting"                     — inject content script on demand
```
Drop from Stash: `tabs`, `contextMenus` (not needed — extension icon triggers save)

### Data schema
```ts
type WishItem = {
  id: string;
  listId: string;
  name: string;
  imageUrl: string;
  price: number | null;
  currency: string;
  retailer: string;
  productUrl: string;
  affiliateUrl: string | null;
  addedAt: number;
  purchasedAt: number | null;
  lastPriceCheck: number | null;
  priceHistory: { price: number; checkedAt: number }[];
};

type WishList = {
  id: string;
  name: string;
  occasion: "general" | "birthday" | "christmas" | "wedding" | "anniversary" | string;
  createdAt: number;
  shareToken: string | null; // null = not shared; set = sharing enabled
  items: WishItem[];
};

type CraveSettings = {
  defaultListId: string | null;
  affiliateEnabled: boolean; // default true, user can opt out
};
```

### Backend (Supabase — sharing only)
```sql
-- Public read, write via extension only (anon key + RLS)
create table shared_lists (
  share_token  text primary key,
  list_data    jsonb not null,       -- snapshot of list at share time
  updated_at   timestamptz not null
);

create table claims (
  id           uuid primary key,
  share_token  text not null,
  item_id      text not null,
  claimed_at   timestamptz not null,
  unique (share_token, item_id)
);
```
No user accounts. Share tokens are unguessable UUIDs. List owner pushes snapshots; claimants write to claims table; both read claims.

---

## 11. Affiliate Implementation

### Retailer detection
```ts
const AFFILIATE_RULES: Record<string, (url: string) => string> = {
  "amazon.com": (url) => url + (url.includes("?") ? "&" : "?") + "tag=YOUR_ASSOCIATE_TAG",
  "amazon.co.uk": (url) => url + "?tag=YOUR_UK_TAG",
  // ... other direct partners
};

function toAffiliateUrl(productUrl: string): string {
  const hostname = new URL(productUrl).hostname.replace("www.", "");
  const transform = AFFILIATE_RULES[hostname];
  if (transform) return transform(productUrl);
  return toSkimlinksUrl(productUrl); // catch-all
}
```

Skimlinks as catch-all: insert their redirect wrapper for any retailer not directly partnered. Covers 48,500+ merchants automatically.

---

## 12. MVP Build Order

### Phase 1 — Scaffold (week 1)
- Clone Stash, strip to skeleton
- New types, storage schema, manifest permissions
- Content script stub (logs extracted data to console)
- Basic popup shell (list of cards, hardcoded)

### Phase 2 — Core save flow (week 2)
- Product extraction working on top 20 retailers
- Save to local storage
- Popup shows real saved items
- Delete, edit, mark purchased

### Phase 3 — Lists + affiliate (week 3)
- Multiple lists with occasion labels
- Buy button with affiliate link injection
- Affiliate rules for Amazon + Skimlinks catch-all
- Price re-check on popup open

### Phase 4 — Sharing (week 4)
- Supabase project setup
- Share token generation + list push
- Public shared list view (simple HTML page on crave.app)
- Claiming — write to claims table, hidden from owner

### Phase 5 — Polish + ASO (week 5)
- Onboarding flow
- Icons + branding
- Landing page
- Store screenshots
- Submit to Chrome Web Store

---

## 13. Success Metrics

| Milestone | Target | Timeline |
|---|---|---|
| Chrome Web Store live | — | Week 6 |
| 1,000 installs | — | Month 2 |
| First affiliate commission | $1 | Month 1 |
| 10K installs | — | Month 4 |
| $500/mo affiliate revenue | — | Month 6 |
| 50K installs | — | Month 10 |
| $5K/mo combined revenue | — | Month 12 |
| Micro-exit ready | $3K+ MRR | Month 18 |

---

## 14. Risks

| Risk | Severity | Mitigation |
|---|---|---|
| Amazon changes affiliate TOS | High | Diversify via Skimlinks + direct retailer partnerships early |
| GoWish builds Chrome extension | High | Speed to market; build brand before they arrive |
| Product extraction fails on many sites | Medium | Graceful manual fallback; improve extraction over time |
| Supabase costs spike at scale | Low | $25/mo handles millions of rows; sharing is lightweight |
| Seasonality (holiday spike, Jan drop) | Low | Affiliate commissions spike in Nov/Dec — plan marketing calendar |
