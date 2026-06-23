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
    <article
      className={cn(
        "group relative flex items-center gap-3 rounded-[14px] border border-border bg-surface p-2 pr-2.5 shadow-[var(--shadow-sm)] transition-[border-color,box-shadow,transform] duration-[var(--dur-base)] hover:-translate-y-px hover:border-border-strong hover:shadow-[var(--shadow-md)]",
        item.purchasedAt && "opacity-55",
      )}
    >
      {/* ── Thumbnail ───────────────────── */}
      <button
        type="button"
        aria-label={`Open ${item.name}`}
        onClick={() => window.open(item.productUrl, "_blank")}
        className="relative h-[52px] w-[52px] shrink-0 overflow-hidden rounded-[9px] bg-chip"
      >
        {item.imageUrl && !imgError ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            loading="lazy"
            onError={() => setImgError(true)}
            className={cn("h-full w-full object-cover", item.purchasedAt && "grayscale")}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-accent" style={{ backgroundColor: "rgba(129,1,0,0.07)" }}>
            <Gift size={18} />
          </div>
        )}
      </button>

      {/* ── Body ────────────────────────── */}
      <button
        type="button"
        className="flex min-w-0 flex-1 flex-col gap-1 py-0.5 text-left"
        onClick={() => window.open(item.productUrl, "_blank")}
      >
        <p className={cn(
          "line-clamp-2 text-[13px] font-medium leading-snug text-ink",
          item.purchasedAt && "line-through decoration-muted-2",
        )}>
          {item.name}
        </p>
        <div className="flex items-center gap-1.5">
          {item.price !== null && (
            <span className={cn(
              "font-mono text-[12px] font-semibold tabular-nums",
              priceChange?.direction === "drop" ? "text-price-drop"
                : priceChange?.direction === "rise" ? "text-price-rise"
                : "text-accent-text",
            )}>
              {priceChange && priceChange.direction !== "same" && (
                <span className="mr-0.5">{priceChange.direction === "drop" ? "↓" : "↑"}</span>
              )}
              {formatPrice(item.price, item.currency)}
            </span>
          )}
          {item.price !== null && <span className="text-muted-2">·</span>}
          <img src={faviconUrl(item.productUrl)} alt="" className="h-3.5 w-3.5 shrink-0 rounded-sm" />
          <span className="truncate text-[11px] text-muted-2">{item.retailer}</span>
        </div>
      </button>

      {/* ── Actions ─────────────────────── */}
      <div className="flex shrink-0 items-center gap-0.5">
        <Tooltip>
          <TooltipTrigger asChild>
            <motion.button
              type="button"
              aria-label="Buy"
              onClick={handleBuy}
              whileTap={{ scale: 0.85 }}
              transition={{ type: "spring", stiffness: 500, damping: 22 }}
              className="flex h-8 w-8 items-center justify-center rounded-full text-muted-2 transition-colors hover:bg-accent-soft hover:text-accent"
            >
              <ShoppingCart size={15} />
            </motion.button>
          </TooltipTrigger>
          <TooltipContent>Buy now</TooltipContent>
        </Tooltip>
        <div className="relative">
          <motion.button
            type="button"
            aria-label="More"
            onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
            whileTap={{ scale: 0.85 }}
            transition={{ type: "spring", stiffness: 500, damping: 22 }}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-full text-muted-2 transition-colors hover:bg-surface-subtle hover:text-ink",
              menuOpen && "bg-surface-subtle text-ink",
            )}
          >
            <MoreHorizontal size={15} />
          </motion.button>

          {/* ── Context menu ──────────────── */}
          <AnimatePresence>
            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={(e) => { e.stopPropagation(); setMenuOpen(false); }}
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ type: "spring", stiffness: 520, damping: 32 }}
                  className="absolute right-0 top-9 z-50 min-w-[152px] origin-top-right overflow-hidden rounded-[12px] border border-border bg-surface p-1 shadow-[var(--shadow-pop)]"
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
        </div>
      </div>
    </article>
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
        "flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-left text-[13px] font-medium transition-colors",
        danger
          ? "text-danger hover:bg-danger-soft"
          : "text-ink hover:bg-surface-subtle",
      )}
    >
      <span className={danger ? "text-danger" : "text-muted-2"}>{icon}</span>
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
