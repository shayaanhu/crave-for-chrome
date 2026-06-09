import {
  Gift, Heart, Loader2, Package, Pencil, Plus, Search, Settings, ShoppingBag,
  Sparkles, TreePine, X, Check, Share2,
} from "lucide-react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { nanoid } from "nanoid";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { Toaster } from "@/src/components/ui/toaster";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/src/components/ui/tooltip";
import { WishCard } from "@/src/components/WishCard";
import { cn } from "@/src/lib/utils";
import {
  getLists, getSettings, removeItem, togglePurchased,
  addList, removeList, addItem, watchLists, renameList, updateItem, updateItemPrice, setShareToken,
} from "@/src/shared/storage";
import { extractProduct } from "@/src/shared/extractor";
import { pushSharedList } from "@/src/shared/supabase";
import { formatPrice } from "@/src/shared/utils";
import type { WishList, WishItem, ExtractedProduct, CraveSettings, OccasionPreset } from "@/src/shared/types";
import { OCCASION_LABELS, OCCASION_ICONS } from "@/src/shared/types";

/* ── Sort ──────────────────────────────────────────────────── */
type SortBy = "date" | "price-asc" | "price-desc" | "retailer";

function sortItems(items: WishItem[], by: SortBy): WishItem[] {
  const sorted = [...items];
  switch (by) {
    case "date":       return sorted.sort((a, b) => b.addedAt - a.addedAt);
    case "price-asc":  return sorted.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    case "price-desc": return sorted.sort((a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity));
    case "retailer":   return sorted.sort((a, b) => a.retailer.localeCompare(b.retailer));
    default:           return sorted;
  }
}

/* ── Occasion icons ────────────────────────────────────────── */
const OCCASION_ICON_MAP: Record<string, React.ReactNode> = {
  general:     <Package size={14} />,
  birthday:    <Gift size={14} />,
  christmas:   <TreePine size={14} />,
  wedding:     <Heart size={14} />,
  anniversary: <Sparkles size={14} />,
};

/* ── Main ──────────────────────────────────────────────────── */
export default function PopupApp() {
  const reduceMotion = useReducedMotion();
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [lists, setLists] = useState<WishList[]>([]);
  const [settings, setSettings] = useState<CraveSettings | null>(null);
  const [activeListId, setActiveListId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortBy>("date");
  const [query, setQuery] = useState("");
  const [showNewList, setShowNewList] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [newListOccasion, setNewListOccasion] = useState<string>("general");
  const [saveProduct, setSaveProduct] = useState<ExtractedProduct | null>(null);
  const [selectedSaveList, setSelectedSaveList] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // States for editing an item
  const [editingItem, setEditingItem] = useState<WishItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editCurrency, setEditCurrency] = useState("USD");

  // States for list settings
  const [listSettingsId, setListSettingsId] = useState<string | null>(null);
  const [listSettingsName, setListSettingsName] = useState("");

  // ── Load ────────────────────────────
  const reload = useCallback(async () => {
    const [l, s] = await Promise.all([getLists(), getSettings()]);
    setLists(l);
    setSettings(s);
    setActiveListId((current) => {
      if (current && l.some((list) => list.id === current)) return current;
      return s.defaultListId || l[0]?.id || null;
    });
  }, []);

  useEffect(() => {
    void reload().then(() => setLoading(false));
    const unwatch = watchLists((newLists) => {
      setLists(newLists);
      setActiveListId((current) => {
        if (current && newLists.some((list) => list.id === current)) return current;
        return newLists[0]?.id || null;
      });
    });
    return unwatch;
  }, [reload]);

  useEffect(() => {
    if (activeListId) setSelectedSaveList(activeListId);
  }, [activeListId]);

  // ── Price Re-check on load ──────────
  useEffect(() => {
    if (loading || lists.length === 0) return;

    let active = true;

    async function checkPrices() {
      const currentList = lists.find((l) => l.id === activeListId) || lists[0];
      if (!currentList) return;

      const now = Date.now();
      const COOLDOWN = 2 * 60 * 60 * 1000; // 2 hours
      const outdatedItems = currentList.items.filter(
        (item) => !item.lastPriceCheck || now - item.lastPriceCheck > COOLDOWN,
      );

      if (outdatedItems.length === 0) return;

      for (const item of outdatedItems) {
        if (!active) break;
        try {
          const res = await fetch(item.productUrl, {
            headers: {
              "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            },
          });
          if (!res.ok) continue;
          const html = await res.text();

          const parser = new DOMParser();
          const doc = parser.parseFromString(html, "text/html");
          const extracted = extractProduct(doc, item.productUrl);

          if (extracted.price !== null) {
            await updateItemPrice(item.id, extracted.price);
          } else {
            await updateItemPrice(item.id, item.price);
          }
          await new Promise((r) => setTimeout(r, 1000));
        } catch (err) {
          console.error("[Crave] Price recheck failed for", item.name, err);
        }
      }
    }

    void checkPrices();

    return () => {
      active = false;
    };
  }, [loading, activeListId, lists]);

  // ── ⌘K search shortcut ─────────────
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ── Auto-extract from current tab ───
  useEffect(() => {
    async function tryExtract() {
      try {
        const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
        if (!tab?.id) return;
        const response = await browser.tabs.sendMessage(tab.id, { type: "EXTRACT_PRODUCT" });
        if (response?.success && response.data?.name) {
          setSaveProduct(response.data);
          setSelectedSaveList((current) => current || activeListId || lists[0]?.id || null);
        } else {
          setSaveProduct(null);
        }
      } catch {
        // No content script or no product — fine
      }
    }
    if (!loading) tryExtract();
  }, [loading]);

  // ── Derived state ───────────────────
  const activeList = lists.find((l) => l.id === activeListId) || null;
  const activeItems = activeList?.items || [];

  const filteredItems = useMemo(() => {
    if (!query.trim()) return activeItems;
    const q = query.toLowerCase();
    return activeItems.filter(
      (i) => i.name.toLowerCase().includes(q) || i.retailer.toLowerCase().includes(q),
    );
  }, [activeItems, query]);

  const sortedItems = useMemo(() => sortItems(filteredItems, sortBy), [filteredItems, sortBy]);

  const totalValue = activeItems.reduce((s, i) => s + (i.price ?? 0), 0);

  // ── Handlers ────────────────────────
  async function handleSave(product: ExtractedProduct, listId: string) {
    if (!listId) return;
    await addItem(product, listId);
    await reload();
    setSaveProduct(null);
    toast.success("Saved to your Crave!");
  }

  async function handleDelete(itemId: string) {
    if (!activeList) return;
    const item = activeList.items.find((i) => i.id === itemId);
    await removeItem(activeList.id, itemId);
    await reload();
    toast.success("Item removed.", {
      action: {
        label: "Undo",
        onClick: () => {
          if (item) {
            void addItem(
              { name: item.name, imageUrl: item.imageUrl, price: item.price, currency: item.currency, retailer: item.retailer, productUrl: item.productUrl },
              activeList.id,
            ).then(reload);
          }
        },
      },
    });
  }

  async function handleTogglePurchased(itemId: string) {
    if (!activeList) return;
    await togglePurchased(activeList.id, itemId);
    await reload();
  }

  function handleEdit(item: WishItem) {
    setEditingItem(item);
    setEditName(item.name);
    setEditPrice(item.price?.toString() ?? "");
    setEditCurrency(item.currency);
  }

  async function handleSaveEdit() {
    if (!editingItem || !activeList) return;
    const price = editPrice.trim() ? parseFloat(editPrice) : null;
    await updateItem(activeList.id, editingItem.id, {
      name: editName.trim() || editingItem.name,
      price: isNaN(price as any) ? null : price,
      currency: editCurrency,
    });
    await reload();
    setEditingItem(null);
    toast.success("Item updated.");
  }

  async function handleSaveListSettings() {
    if (!listSettingsId) return;
    const name = listSettingsName.trim();
    if (!name) {
      toast.error("List name cannot be empty");
      return;
    }
    await renameList(listSettingsId, name);
    await reload();
    setListSettingsId(null);
    toast.success("List renamed.");
  }

  async function handleShareList() {
    if (!activeList) return;
    let token = activeList.shareToken;
    if (!token) {
      token = nanoid(10);
    }

    toast.loading("Publishing wishlist...", { id: "share-toast" });
    const ok = await pushSharedList(token, activeList.name, activeList.items);

    if (ok) {
      await setShareToken(activeList.id, token);
      await reload();
      const shareUrl = `https://shayaanhu.github.io/crave-for-chrome/list/index.html?token=${token}`;
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Wishlist shared! Link copied to clipboard.", { id: "share-toast" });
    } else {
      toast.error("Failed to share list. Check Supabase credentials.", { id: "share-toast" });
    }
  }

  async function handleCreateList() {
    const name = newListName.trim() || OCCASION_LABELS[newListOccasion as OccasionPreset] || "Untitled";
    const newList = await addList(name, newListOccasion);
    await reload();
    setActiveListId(newList.id);
    setShowNewList(false);
    setNewListName("");
    setNewListOccasion("general");
    toast.success(`Created "${name}"`);
  }

  async function handleDeleteList(listId: string) {
    if (lists.length <= 1) { toast.error("Can't delete your last list"); return; }
    await removeList(listId);
    await reload();
    if (activeListId === listId) setActiveListId(lists.find((l) => l.id !== listId)?.id || null);
    toast.success("List deleted.");
  }

  // ── Render ──────────────────────────
  if (loading) {
    return (
      <main className="paper-bg flex h-[580px] w-[400px] items-center justify-center">
        <motion.div
          animate={reduceMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <Loader2 size={24} className="text-accent" />
        </motion.div>
      </main>
    );
  }

  return (
    <TooltipProvider delayDuration={400}>
      <main className="paper-bg relative flex h-[580px] w-[400px] flex-col overflow-hidden text-ink">

        {/* ── Header ─────────────────────── */}
        <header className="flex items-center justify-between px-5 pb-4 pt-5">
          <div>
            <h1 className="wordmark text-[30px] leading-none text-ink">Crave</h1>
          </div>
          <div className="flex items-center gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <motion.button
                  type="button"
                  aria-label="Settings"
                  onClick={() => browser.runtime.openOptionsPage?.()}
                  whileHover={{ y: -2, rotate: 35 }}
                  whileTap={{ scale: 0.9, y: 0 }}
                  transition={{ type: "spring", stiffness: 420, damping: 22 }}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-[image:linear-gradient(180deg,#FFFFFF_0%,var(--color-surface-subtle)_100%)] text-muted shadow-[var(--shadow-raised)] transition-[box-shadow,color] duration-[var(--dur-fast)] hover:text-ink hover:shadow-[var(--shadow-raised-hover)]"
                >
                  <Settings size={15} />
                </motion.button>
              </TooltipTrigger>
              <TooltipContent>Settings</TooltipContent>
            </Tooltip>

            {activeList && activeList.items.length > 0 && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <motion.button
                    type="button"
                    aria-label="Share wishlist"
                    onClick={handleShareList}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.9, y: 0 }}
                    transition={{ type: "spring", stiffness: 420, damping: 22 }}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-[image:linear-gradient(180deg,#FFFFFF_0%,var(--color-surface-subtle)_100%)] text-muted shadow-[var(--shadow-raised)] transition-[box-shadow,color] duration-[var(--dur-fast)] hover:text-ink hover:shadow-[var(--shadow-raised-hover)]"
                  >
                    <Share2 size={15} />
                  </motion.button>
                </TooltipTrigger>
                <TooltipContent>Share list</TooltipContent>
              </Tooltip>
            )}

            {saveProduct && (
              <motion.div
                whileHover={{ scale: 1.035 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: "spring", stiffness: 480, damping: 26 }}
              >
                <Button
                  variant="primary"
                  size="md"
                  className="gap-1.5"
                  onClick={() => {
                    if (saveProduct && selectedSaveList) {
                      void handleSave(saveProduct, selectedSaveList);
                    }
                  }}
                >
                  <ShoppingBag size={14} />
                  Save item
                </Button>
              </motion.div>
            )}
          </div>
        </header>

        {/* ── Tab bar (occasion pills) ───── */}
        <div className="space-y-2.5 px-5 pb-3 pt-1">
          <div className="max-w-full overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex w-max min-w-full items-center gap-1 rounded-full border border-border/70 bg-surface-muted p-1 shadow-[inset_0_1px_3px_rgba(27,23,22,0.14),inset_0_-1px_0_rgba(255,255,255,0.4)]">
            <LayoutGroup>
              {lists.map((list) => {
                const isActive = activeListId === list.id;
                const icon = OCCASION_ICON_MAP[list.occasion] ?? <Package size={14} />;
                return (
                  <button
                    key={list.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveListId(list.id)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setListSettingsId(list.id);
                      setListSettingsName(list.name);
                    }}
                    className={cn(
                      "relative flex min-w-[74px] shrink-0 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 font-body text-[13px] font-semibold leading-none outline-none transition-[color,transform] duration-[var(--dur-fast)] ease-[var(--ease-std)] active:scale-[0.94]",
                      isActive ? "text-ink" : "text-muted hover:text-ink",
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="crave-tab-indicator"
                        className="absolute inset-0 rounded-full bg-[image:linear-gradient(180deg,#FFFFFF_0%,var(--color-surface-subtle)_100%)] shadow-[0_1px_2px_rgba(27,23,22,0.13),0_3px_8px_-2px_rgba(27,23,22,0.17),inset_0_1px_0_rgba(255,255,255,0.9)]"
                        transition={{ type: "spring", stiffness: 520, damping: 40 }}
                      />
                    )}
                    <span className="relative z-10 flex min-w-0 items-center gap-1.5">
                      {icon}
                      <span className="max-w-[92px] truncate">{list.name}</span>
                      {list.items.length > 0 && (
                        <span className={cn(
                          "inline-flex h-[17px] min-w-[17px] items-center justify-center rounded-full px-1 font-mono text-[10px] font-semibold leading-none transition-colors duration-[var(--dur-fast)]",
                          isActive ? "bg-accent/15 text-accent-text" : "bg-ink/[0.07] text-muted-2",
                        )}>
                          {list.items.length}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </LayoutGroup>
            <Tooltip>
              <TooltipTrigger asChild>
                <motion.button
                  type="button"
                  aria-label="New list"
                  onClick={() => setShowNewList(true)}
                  whileHover={{ scale: 1.15 }}
                  whileTap={{ scale: 0.88 }}
                  transition={{ type: "spring", stiffness: 500, damping: 22 }}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-2 transition-colors hover:bg-surface-subtle hover:text-ink"
                >
                  <Plus size={15} />
                </motion.button>
              </TooltipTrigger>
              <TooltipContent>New list</TooltipContent>
            </Tooltip>
          </div>
          </div>

          {/* ── Search ────────────────────── */}
          <label className="flex h-10 items-center gap-2.5 rounded-full border border-border bg-surface px-4 shadow-[var(--shadow-sm)] transition-[border-color,box-shadow] duration-[var(--dur-fast)] focus-within:border-accent/40 focus-within:shadow-[var(--shadow-md)]">
            <Search size={15} className="shrink-0 text-muted-2" />
            <input
              ref={searchRef}
              type="text"
              placeholder="Search items, retailers..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-muted-2"
              style={{ fontFamily: "var(--font-body)" }}
            />
            {query && (
              <motion.button
                type="button"
                onClick={() => setQuery("")}
                whileTap={{ scale: 0.8 }}
                className="text-muted-2 hover:text-ink"
              >
                <X size={14} />
              </motion.button>
            )}
          </label>
        </div>

        {/* ── Sort bar ────────────────────── */}
        {activeItems.length > 0 && !showNewList && (
          <div className="flex items-center justify-between px-5 pb-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">
              {filteredItems.length} item{filteredItems.length !== 1 ? "s" : ""}
              {totalValue > 0 && (
                <> - {formatPrice(totalValue, activeItems[0]?.currency || "USD")}</>
              )}
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              className="rounded-full border border-border bg-surface-subtle px-2.5 py-1 font-mono text-[10px] text-muted-2 outline-none"
            >
              <option value="date">Newest</option>
              <option value="price-asc">Price low</option>
              <option value="price-desc">Price high</option>
              <option value="retailer">Retailer</option>
            </select>
          </div>
        )}

        {/* ── Content ─────────────────────── */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-5 pt-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${activeListId}-${query.trim() ? "q" : "all"}`}
              initial={reduceMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12, ease: [0.2, 0, 0, 1] }}
            >
              {/* New list form */}
              {showNewList ? (
                <NewListForm
                  name={newListName}
                  occasion={newListOccasion}
                  reduceMotion={Boolean(reduceMotion)}
                  onNameChange={setNewListName}
                  onOccasionChange={setNewListOccasion}
                  onSubmit={handleCreateList}
                  onCancel={() => { setShowNewList(false); setNewListName(""); }}
                />
              ) : sortedItems.length > 0 ? (
                <LayoutGroup>
                  <motion.div className="grid grid-cols-2 gap-2.5">
                    <AnimatePresence initial={false}>
                      {sortedItems.map((item, i) => (
                        <motion.div
                          key={item.id}
                          layout
                          initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.82, x: 24, transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
                          transition={{
                            layout: { duration: 0.16, ease: [0.2, 0, 0, 1] },
                            duration: 0.22,
                            delay: reduceMotion ? 0 : Math.min(i * 0.04, 0.16),
                            ease: [0.22, 1, 0.36, 1],
                          }}
                        >
                          <WishCard
                            item={item}
                            reduceMotion={Boolean(reduceMotion)}
                            onDelete={handleDelete}
                            onTogglePurchased={handleTogglePurchased}
                            onEdit={handleEdit}
                          />
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </motion.div>
                </LayoutGroup>
              ) : (
                <EmptyState
                  query={query}
                  reduceMotion={Boolean(reduceMotion)}
                  hasSaveProduct={!!saveProduct}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* ── Save product bar (bottom) ──── */}
        <AnimatePresence>
          {saveProduct && !showNewList && (
            <motion.div
              initial={{ y: 60, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 60, opacity: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
              className="border-t border-border bg-surface/95 px-4 py-3 backdrop-blur-sm"
            >
              <div className="flex items-center gap-3">
                {saveProduct.imageUrl ? (
                  <img src={saveProduct.imageUrl} alt="" className="h-10 w-10 rounded-[10px] border border-border object-cover" />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-border bg-chip text-muted-2">
                    <Gift size={17} />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-ink">{saveProduct.name}</p>
                  <p className="truncate text-[11px] text-muted-2">
                    {saveProduct.price !== null ? formatPrice(saveProduct.price, saveProduct.currency) : "No price"} - {saveProduct.retailer}
                    {activeList ? ` - ${activeList.name}` : ""}
                  </p>
                </div>
                <motion.div whileTap={{ scale: 0.92 }}>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      if (selectedSaveList) void handleSave(saveProduct, selectedSaveList);
                    }}
                  >
                    Save
                  </Button>
                </motion.div>
                <motion.button
                  type="button"
                  onClick={() => setSaveProduct(null)}
                  whileTap={{ scale: 0.82 }}
                  className="text-muted-2 hover:text-ink"
                >
                  <X size={16} />
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Edit Item Bottom Sheet ──── */}
        <AnimatePresence>
          {editingItem && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.4 }}
                exit={{ opacity: 0 }}
                onClick={() => setEditingItem(null)}
                className="absolute inset-0 z-40 bg-noir"
              />
              <motion.div
                initial={{ y: 280, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 280, opacity: 0 }}
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
                className="absolute inset-x-0 bottom-0 z-50 border-t border-border bg-surface/98 p-5 shadow-[var(--shadow-pop)] backdrop-blur-sm rounded-t-xl"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display text-base font-semibold text-ink">Edit Item Details</h3>
                  <button type="button" onClick={() => setEditingItem(null)} className="text-muted-2 hover:text-ink">
                    <X size={16} />
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block font-mono text-[9px] uppercase tracking-[0.12em] text-muted-2 mb-1.5">Product Name</label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full rounded-full border border-border bg-surface-subtle px-4 py-2 text-[13px] text-ink outline-none focus:border-accent/40"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-mono text-[9px] uppercase tracking-[0.12em] text-muted-2 mb-1.5">Price</label>
                      <input
                        type="text"
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        placeholder="e.g. 29.99"
                        className="w-full rounded-full border border-border bg-surface-subtle px-4 py-2 text-[13px] text-ink outline-none focus:border-accent/40"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[9px] uppercase tracking-[0.12em] text-muted-2 mb-1.5">Currency</label>
                      <select
                        value={editCurrency}
                        onChange={(e) => setEditCurrency(e.target.value)}
                        className="w-full rounded-full border border-border bg-surface-subtle px-3 py-2 text-[13px] text-ink outline-none focus:border-accent/40"
                      >
                        <option value="USD">USD ($)</option>
                        <option value="GBP">GBP (£)</option>
                        <option value="EUR">EUR (€)</option>
                        <option value="JPY">JPY (¥)</option>
                        <option value="CAD">CAD (C$)</option>
                        <option value="AUD">AUD (A$)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Button variant="secondary" size="sm" onClick={() => setEditingItem(null)} className="flex-1">
                      Cancel
                    </Button>
                    <motion.div whileTap={{ scale: 0.95 }} className="flex-1">
                      <Button variant="primary" size="sm" onClick={handleSaveEdit} className="w-full gap-1.5">
                        <Check size={13} /> Save
                      </Button>
                    </motion.div>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* ── List Settings Bottom Sheet ──── */}
        <AnimatePresence>
          {listSettingsId && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.4 }}
                exit={{ opacity: 0 }}
                onClick={() => setListSettingsId(null)}
                className="absolute inset-0 z-40 bg-noir"
              />
              <motion.div
                initial={{ y: 220, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 220, opacity: 0 }}
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
                className="absolute inset-x-0 bottom-0 z-50 border-t border-border bg-surface/98 p-5 shadow-[var(--shadow-pop)] backdrop-blur-sm rounded-t-xl"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display text-base font-semibold text-ink">List Options</h3>
                  <button type="button" onClick={() => setListSettingsId(null)} className="text-muted-2 hover:text-ink">
                    <X size={16} />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block font-mono text-[9px] uppercase tracking-[0.12em] text-muted-2 mb-1.5">List Name</label>
                    <input
                      type="text"
                      value={listSettingsName}
                      onChange={(e) => setListSettingsName(e.target.value)}
                      className="w-full rounded-full border border-border bg-surface-subtle px-4 py-2 text-[13px] text-ink outline-none focus:border-accent/40"
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        if (listSettingsId) {
                          if (confirm(`Are you sure you want to delete this list and all its items?`)) {
                            void handleDeleteList(listSettingsId);
                            setListSettingsId(null);
                          }
                        }
                      }}
                      className="flex-1 gap-1.5 text-danger border-danger-border hover:bg-danger-soft hover:text-danger-ink"
                    >
                      Delete List
                    </Button>
                    <motion.div whileTap={{ scale: 0.95 }} className="flex-1">
                      <Button variant="primary" size="sm" onClick={handleSaveListSettings} className="w-full gap-1.5">
                        <Check size={13} /> Rename
                      </Button>
                    </motion.div>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        <Toaster />
      </main>
    </TooltipProvider>
  );
}

/* ── Empty state ───────────────────────────────────────────── */
function EmptyState({ query, reduceMotion, hasSaveProduct }: {
  query: string; reduceMotion: boolean; hasSaveProduct: boolean;
}) {
  const isSearch = query.trim().length > 0;
  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
      className="flex min-h-[360px] flex-col items-center justify-center px-8 text-center"
    >
      {!isSearch && <EmptyPreview reduceMotion={reduceMotion} />}
      <p className="display-emphasis font-display text-[25px] leading-tight text-ink">
        {isSearch ? "No matches" : "Your Crave awaits"}
      </p>
      <p className="mt-2.5 max-w-[250px] text-[13px] leading-relaxed text-muted">
        {isSearch
          ? "Try a product name or retailer."
          : hasSaveProduct
          ? "Save the product below to start building your wishlist."
          : "Browse any online store and click the Crave icon to save products you love."}
      </p>
    </motion.section>
  );
}

/* ── Empty preview (floating card) ─────────────────────────── */
function EmptyPreview({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <motion.div
      className="relative mx-auto mb-7 h-[122px] w-[268px]"
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.div
        className="absolute inset-0"
        style={reduceMotion ? undefined : { willChange: "transform" }}
        animate={reduceMotion ? undefined : { y: [0, -5, 0], rotate: [0, 0.6, 0] }}
        transition={reduceMotion ? undefined : { duration: 6, repeat: Infinity, ease: "easeInOut" }}
      >
        {/* Ghost cards */}
        <div className="absolute left-1/2 top-2 h-[104px] w-[230px] -translate-x-1/2 -rotate-[6deg] rounded-[var(--radius-card)] border border-border bg-chip shadow-[var(--shadow-xs)]" />
        <div className="absolute left-1/2 top-1 h-[108px] w-[244px] -translate-x-1/2 rotate-[3.5deg] rounded-[var(--radius-card)] border border-border bg-surface-subtle shadow-[var(--shadow-xs)]" />

        {/* Hero card */}
        <div className="absolute left-1/2 top-0 w-[256px] -translate-x-1/2 overflow-hidden rounded-[var(--radius-card)] border border-border-strong bg-surface shadow-[var(--shadow-sm)]">
          <span className="absolute inset-y-0 left-0 w-[3px] bg-accent" />
          <div className="py-4 pl-5 pr-4 text-left">
            <p className="font-display display-title text-[15.5px] font-semibold leading-snug text-ink">
              Holiday wishlist
            </p>
            <div className="mt-2 flex items-center gap-1.5">
              <span className="inline-flex items-center rounded-full bg-surface-muted px-2 py-0.5 font-mono text-[10.5px] text-muted-2">
                4 items
              </span>
              <span className="inline-flex items-center rounded-full bg-surface-muted px-2 py-0.5 font-mono text-[10.5px] text-muted-2">
                $284
              </span>
            </div>
            <div className="mt-3 flex items-center">
              {["#810100", "#D4A574", "#5C4F4A", "#9E1A19"].map((color, i) => (
                <span
                  key={color}
                  className="-ml-1.5 inline-flex h-[18px] w-[18px] rounded-full shadow-[var(--shadow-xs)] ring-[2px] ring-white first:ml-0"
                  style={{ backgroundColor: color, zIndex: 4 - i }}
                />
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ── New list form ─────────────────────────────────────────── */
function NewListForm({ name, occasion, reduceMotion, onNameChange, onOccasionChange, onSubmit, onCancel }: {
  name: string; occasion: string; reduceMotion: boolean;
  onNameChange: (n: string) => void; onOccasionChange: (o: string) => void;
  onSubmit: () => void; onCancel: () => void;
}) {
  const occasions = Object.entries(OCCASION_LABELS) as [OccasionPreset, string][];
  const presetNames = new Set(Object.values(OCCASION_LABELS));
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-[var(--shadow-sm)]"
    >
      <p className="font-display display-title mb-4 text-[17px] font-semibold text-ink">New list</p>

      <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">Occasion</p>
      <div className="mb-4 grid grid-cols-3 gap-1.5">
        {occasions.map(([key, label]) => (
          <motion.button
            key={key}
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: "spring", stiffness: 500, damping: 26 }}
            onClick={() => {
              const currentName = name.trim();
              onOccasionChange(key);
              if (!currentName || presetNames.has(currentName)) onNameChange(label);
            }}
            className={cn(
              "flex flex-col items-center gap-1.5 rounded-[12px] border px-2 py-3 transition-[border-color,background,box-shadow] duration-[var(--dur-fast)]",
              occasion === key
                ? "border-accent bg-accent-soft shadow-[0_0_0_2px_var(--color-accent-soft)]"
                : "border-border bg-surface-subtle hover:border-border-strong",
            )}
          >
            <span className="text-lg">{OCCASION_ICONS[key]}</span>
            <span className={cn(
              "font-body text-[11px] font-medium",
              occasion === key ? "text-accent-text" : "text-muted-2",
            )}>{label}</span>
          </motion.button>
        ))}
      </div>

      <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-2">Name</p>
      <input
        value={name}
        onChange={(e) => onNameChange(e.target.value)}
        placeholder="e.g. Holiday Ideas"
        autoFocus
        onKeyDown={(e) => e.key === "Enter" && onSubmit()}
        className="mb-4 w-full rounded-full border border-border bg-surface-subtle px-4 py-2.5 text-[14px] text-ink outline-none transition-[border-color,box-shadow] duration-[var(--dur-fast)] placeholder:text-muted-2 focus:border-accent/40 focus:shadow-[var(--shadow-md)]"
        style={{ fontFamily: "var(--font-body)" }}
      />

      <div className="flex gap-2">
        <Button variant="secondary" size="sm" onClick={onCancel} className="flex-1">Cancel</Button>
        <motion.div whileTap={{ scale: 0.95 }} className="flex-1">
          <Button variant="primary" size="sm" onClick={onSubmit} className="w-full gap-1.5">
            <Sparkles size={13} />
            Create
          </Button>
        </motion.div>
      </div>
    </motion.div>
  );
}
