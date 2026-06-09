import { motion, AnimatePresence } from "motion/react";
import { ExternalLink, Gift, ShoppingCart, Trash2, Check, Pencil, MoreHorizontal } from "lucide-react";
import { useState } from "react";
import type { WishItem } from "@/src/shared/types";
import { formatPrice, faviconUrl } from "@/src/shared/utils";
import { toAffiliateUrl } from "@/src/shared/affiliate";
import { cn } from "@/src/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";

type WishCardProps = {
  item: WishItem;
  reduceMotion: boolean;
  onDelete: (itemId: string) => void;
  onTogglePurchased: (itemId: string) => void;
  onEdit: (item: WishItem) => void;
};

export function WishCard({
  item,
  reduceMotion,
  onDelete,
  onTogglePurchased,
  onEdit,
}: WishCardProps) {
  const [imgError, setImgError] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const priceChange = getPriceChange(item);

  const handleBuy = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = toAffiliateUrl(item.productUrl, true);
    window.open(url, "_blank");
  };

  return (
    <motion.article
      layout
      whileHover={reduceMotion ? undefined : { y: -4, transition: { type: "spring", stiffness: 420, damping: 26 } }}
      whileTap={reduceMotion ? undefined : { scale: 0.97 }}
      className={cn(
        "group relative overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface shadow-[var(--shadow-sm)] transition-[border-color,box-shadow] duration-[var(--dur-base)] hover:border-border-strong hover:shadow-[var(--shadow-md)]",
        item.purchasedAt && "opacity-50",
      )}
    >
      {/* ── Image ───────────────────────── */}
      <div className="relative aspect-[4/3] overflow-hidden bg-chip">
        {item.imageUrl && !imgError ? (
          <motion.img
            src={item.imageUrl}
            alt={item.name}
            loading="lazy"
            onError={() => setImgError(true)}
            className={cn(
              "h-full w-full object-cover transition-transform duration-[var(--dur-slow)] ease-[var(--ease-spring)] group-hover:scale-[1.04]",
              item.purchasedAt && "grayscale",
            )}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[image:linear-gradient(135deg,var(--color-chip)_0%,var(--color-surface-subtle)_100%)] text-muted-2">
            <Gift size={24} />
          </div>
        )}

        {/* Price badge */}
        {item.price !== null && (
          <span className={cn(
            "absolute bottom-1.5 left-1.5 rounded-[var(--radius-chip)] px-1.5 py-0.5 font-mono text-[10px] font-bold backdrop-blur-sm",
            priceChange?.direction === "drop"
              ? "bg-success/90 text-white"
              : priceChange?.direction === "rise"
              ? "bg-price-rise/90 text-white"
              : "bg-ink/75 text-[#EDEBDE]",
          )}>
            {priceChange && priceChange.direction !== "same" && (
              <span className="mr-0.5">{priceChange.direction === "drop" ? "↓" : "↑"}</span>
            )}
            {formatPrice(item.price, item.currency)}
          </span>
        )}

        {/* Hover actions — fade in with spring */}
        <div className="pointer-events-none absolute right-1.5 top-1.5 flex items-center gap-0.5 opacity-0 transition-opacity duration-[var(--dur-base)] group-hover:pointer-events-auto group-hover:opacity-100">
          <Tooltip>
            <TooltipTrigger asChild>
              <motion.button
                type="button"
                aria-label="Buy"
                onClick={handleBuy}
                whileHover={{ scale: 1.18 }}
                whileTap={{ scale: 0.82 }}
                transition={{ type: "spring", stiffness: 500, damping: 22 }}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-ink/60 text-white backdrop-blur-sm transition-colors hover:bg-accent"
              >
                <ShoppingCart size={13} />
              </motion.button>
            </TooltipTrigger>
            <TooltipContent>Buy now</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <motion.button
                type="button"
                aria-label="More"
                onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
                whileHover={{ scale: 1.18 }}
                whileTap={{ scale: 0.82 }}
                transition={{ type: "spring", stiffness: 500, damping: 22 }}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-ink/60 text-white backdrop-blur-sm transition-colors hover:bg-accent"
              >
                <MoreHorizontal size={13} />
              </motion.button>
            </TooltipTrigger>
            <TooltipContent>Actions</TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* ── Body ────────────────────────── */}
      <button
        type="button"
        className="block w-full px-2.5 py-2 text-left transition-colors hover:bg-surface-subtle"
        onClick={() => window.open(item.productUrl, "_blank")}
      >
        <p className="line-clamp-2 text-[12px] font-medium leading-snug text-ink">
          {item.name}
        </p>
        <div className="mt-1 flex items-center gap-1.5">
          <img
            src={faviconUrl(item.productUrl)}
            alt=""
            className="h-3.5 w-3.5 rounded-sm"
          />
          <span className="truncate font-mono text-[10.5px] text-muted-2">
            {item.retailer}
          </span>
        </div>
      </button>

      {/* ── Context menu ────────────────── */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={(e) => { e.stopPropagation(); setMenuOpen(false); }}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
              className="absolute right-2 top-10 z-50 min-w-[140px] overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface/95 p-1 shadow-[var(--shadow-pop)] backdrop-blur-sm"
            >
              <MenuButton
                icon={<Check size={14} />}
                label={item.purchasedAt ? "Unmark" : "Mark purchased"}
                onClick={() => { onTogglePurchased(item.id); setMenuOpen(false); }}
              />
              <MenuButton
                icon={<Pencil size={14} />}
                label="Edit"
                onClick={() => { onEdit(item); setMenuOpen(false); }}
              />
              <MenuButton
                icon={<ExternalLink size={14} />}
                label="Open link"
                onClick={() => { window.open(item.productUrl, "_blank"); setMenuOpen(false); }}
              />
              <MenuButton
                icon={<Trash2 size={14} />}
                label="Remove"
                danger
                onClick={() => { onDelete(item.id); setMenuOpen(false); }}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.article>
  );
}

function MenuButton({ icon, label, danger, onClick }: {
  icon: React.ReactNode; label: string; danger?: boolean; onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left text-[13px] font-medium transition-colors",
        danger
          ? "text-danger hover:bg-danger-soft"
          : "text-ink hover:bg-surface-subtle",
      )}
    >
      <span className="text-muted-2">{icon}</span>
      {label}
    </button>
  );
}

/* ── Price change helper ────────────── */
function getPriceChange(item: WishItem) {
  if (item.priceHistory.length < 2) return null;
  const latest = item.priceHistory[item.priceHistory.length - 1];
  const previous = item.priceHistory[item.priceHistory.length - 2];
  if (latest.price === previous.price) {
    return { direction: "same" as const, oldPrice: previous.price, newPrice: latest.price };
  }
  return {
    direction: (latest.price < previous.price ? "drop" : "rise") as "drop" | "rise",
    oldPrice: previous.price,
    newPrice: latest.price,
  };
}
