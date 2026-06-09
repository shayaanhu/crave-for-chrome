/* ──────────────────────────────────────────────
 *  Crave — Core Types
 * ────────────────────────────────────────────── */

/** A single saved product. */
export type WishItem = {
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
  priceHistory: PricePoint[];
};

export type PricePoint = {
  price: number;
  checkedAt: number;
};

/** Occasion presets — extensible with custom strings. */
export type OccasionPreset =
  | 'general'
  | 'birthday'
  | 'christmas'
  | 'wedding'
  | 'anniversary';

export const OCCASION_LABELS: Record<OccasionPreset, string> = {
  general: 'General',
  birthday: 'Birthday',
  christmas: 'Christmas',
  wedding: 'Wedding',
  anniversary: 'Anniversary',
};

export const OCCASION_ICONS: Record<OccasionPreset, string> = {
  general: '✦',
  birthday: '🎂',
  christmas: '🎄',
  wedding: '💍',
  anniversary: '🥂',
};

/** A named list of wish items. */
export type WishList = {
  id: string;
  name: string;
  occasion: OccasionPreset | string;
  createdAt: number;
  shareToken: string | null;
  items: WishItem[];
};

/** Global extension settings. */
export type CraveSettings = {
  defaultListId: string | null;
  affiliateEnabled: boolean;
  onboardingComplete: boolean;
};

/** Data extracted from a product page by the content script. */
export type ExtractedProduct = {
  name: string;
  imageUrl: string;
  price: number | null;
  currency: string;
  retailer: string;
  productUrl: string;
};

/* ── IPC Messages ──────────────────────────── */

export type CraveMessage =
  | { type: 'EXTRACT_PRODUCT' }
  | { type: 'PRODUCT_EXTRACTED'; data: ExtractedProduct }
  | { type: 'SAVE_ITEM'; data: { product: ExtractedProduct; listId: string } }
  | { type: 'ITEM_SAVED'; data: WishItem }
  | { type: 'RECHECK_PRICE'; data: { itemId: string; url: string } }
  | { type: 'PRICE_UPDATED'; data: { itemId: string; newPrice: number | null } }
  | { type: 'GET_LISTS' }
  | { type: 'LISTS_RESPONSE'; data: WishList[] };

/** Price-change direction for UI badges. */
export type PriceChange = {
  direction: 'drop' | 'rise' | 'same';
  oldPrice: number;
  newPrice: number;
  currency: string;
};
