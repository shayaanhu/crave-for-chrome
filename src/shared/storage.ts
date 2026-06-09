/* ──────────────────────────────────────────────
 *  Crave — Storage Layer
 *
 *  Wraps WXT's storage API with typed helpers and
 *  an atomic mutate() pattern for safe read-modify-write.
 * ────────────────────────────────────────────── */

import { storage } from 'wxt/utils/storage';
import { nanoid } from 'nanoid';
import type { WishList, WishItem, CraveSettings, ExtractedProduct } from './types';

/* ── Storage Keys ──────────────────────────── */

const LISTS_KEY = 'local:crave_lists';
const SETTINGS_KEY = 'local:crave_settings';

/* ── Default Values ────────────────────────── */

const DEFAULT_SETTINGS: CraveSettings = {
  defaultListId: null,
  affiliateEnabled: true,
  onboardingComplete: false,
};

function createDefaultList(): WishList {
  const id = nanoid(10);
  return {
    id,
    name: 'General',
    occasion: 'general',
    createdAt: Date.now(),
    shareToken: null,
    items: [],
  };
}

/* ── Read Helpers ──────────────────────────── */

export async function getLists(): Promise<WishList[]> {
  const raw = await storage.getItem<WishList[]>(LISTS_KEY);
  if (!raw || raw.length === 0) {
    const defaultList = createDefaultList();
    await storage.setItem(LISTS_KEY, [defaultList]);
    return [defaultList];
  }
  return raw;
}

export async function getSettings(): Promise<CraveSettings> {
  const raw = await storage.getItem<CraveSettings>(SETTINGS_KEY);
  return raw ?? { ...DEFAULT_SETTINGS };
}

/* ── Atomic Mutate ─────────────────────────── */

async function mutateLists(
  fn: (lists: WishList[]) => WishList[]
): Promise<WishList[]> {
  const current = await getLists();
  const next = fn(current);
  await storage.setItem(LISTS_KEY, next);
  return next;
}

async function mutateSettings(
  fn: (s: CraveSettings) => CraveSettings
): Promise<CraveSettings> {
  const current = await getSettings();
  const next = fn(current);
  await storage.setItem(SETTINGS_KEY, next);
  return next;
}

/* ── List Operations ───────────────────────── */

export async function addList(
  name: string,
  occasion: string = 'general'
): Promise<WishList> {
  const newList: WishList = {
    id: nanoid(10),
    name,
    occasion,
    createdAt: Date.now(),
    shareToken: null,
    items: [],
  };
  await mutateLists((lists) => [...lists, newList]);
  return newList;
}

export async function removeList(listId: string): Promise<void> {
  await mutateLists((lists) => lists.filter((l) => l.id !== listId));
}

export async function renameList(
  listId: string,
  name: string
): Promise<void> {
  await mutateLists((lists) =>
    lists.map((l) => (l.id === listId ? { ...l, name } : l))
  );
}

export async function setShareToken(
  listId: string,
  token: string | null
): Promise<void> {
  await mutateLists((lists) =>
    lists.map((l) => (l.id === listId ? { ...l, shareToken: token } : l))
  );
}

/* ── Item Operations ───────────────────────── */

export async function addItem(
  product: ExtractedProduct,
  listId: string
): Promise<WishItem> {
  const current = await getLists();
  const existing = current
    .find((list) => list.id === listId)
    ?.items.find((item) => item.productUrl === product.productUrl);

  if (existing) return existing;

  const now = Date.now();
  const item: WishItem = {
    id: nanoid(10),
    listId,
    name: product.name,
    imageUrl: product.imageUrl,
    price: product.price,
    currency: product.currency,
    retailer: product.retailer,
    productUrl: product.productUrl,
    affiliateUrl: null, // set later by affiliate module
    addedAt: now,
    purchasedAt: null,
    lastPriceCheck: now,
    priceHistory: product.price
      ? [{ price: product.price, checkedAt: now }]
      : [],
  };

  await mutateLists((lists) =>
    lists.map((l) =>
      l.id === listId ? { ...l, items: [...l.items, item] } : l
    )
  );

  return item;
}

export async function removeItem(
  listId: string,
  itemId: string
): Promise<void> {
  await mutateLists((lists) =>
    lists.map((l) =>
      l.id === listId
        ? { ...l, items: l.items.filter((i) => i.id !== itemId) }
        : l
    )
  );
}

export async function updateItem(
  listId: string,
  itemId: string,
  patch: Partial<Pick<WishItem, 'name' | 'price' | 'currency' | 'imageUrl'>>
): Promise<void> {
  await mutateLists((lists) =>
    lists.map((l) =>
      l.id === listId
        ? {
            ...l,
            items: l.items.map((i) =>
              i.id === itemId ? { ...i, ...patch } : i
            ),
          }
        : l
    )
  );
}

export async function togglePurchased(
  listId: string,
  itemId: string
): Promise<void> {
  await mutateLists((lists) =>
    lists.map((l) =>
      l.id === listId
        ? {
            ...l,
            items: l.items.map((i) =>
              i.id === itemId
                ? { ...i, purchasedAt: i.purchasedAt ? null : Date.now() }
                : i
            ),
          }
        : l
    )
  );
}

export async function updateItemPrice(
  itemId: string,
  newPrice: number | null
): Promise<void> {
  const now = Date.now();
  await mutateLists((lists) =>
    lists.map((l) => ({
      ...l,
      items: l.items.map((i) =>
        i.id === itemId
          ? {
              ...i,
              price: newPrice,
              lastPriceCheck: now,
              priceHistory:
                newPrice !== null
                  ? [...i.priceHistory, { price: newPrice, checkedAt: now }]
                  : i.priceHistory,
            }
          : i
      ),
    }))
  );
}

/* ── Settings Operations ───────────────────── */

export async function setDefaultList(listId: string | null): Promise<void> {
  await mutateSettings((s) => ({ ...s, defaultListId: listId }));
}

export async function setAffiliateEnabled(enabled: boolean): Promise<void> {
  await mutateSettings((s) => ({ ...s, affiliateEnabled: enabled }));
}

export async function setOnboardingComplete(): Promise<void> {
  await mutateSettings((s) => ({ ...s, onboardingComplete: true }));
}

/* ── Storage Change Watcher ────────────────── */

export function watchLists(
  callback: (lists: WishList[]) => void
): () => void {
  const unwatch = storage.watch<WishList[]>(LISTS_KEY, (newVal) => {
    callback(newVal ?? []);
  });
  return unwatch;
}
