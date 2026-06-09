/* ──────────────────────────────────────────────
 *  Crave — SaveModal Component
 *
 *  Bottom-sheet modal that appears when saving
 *  a product. Shows extracted product preview and
 *  lets user pick a list.
 * ────────────────────────────────────────────── */

import { useState } from 'react';
import type { ExtractedProduct, WishList } from '@/src/shared/types';
import { formatPrice, faviconUrl } from '@/src/shared/utils';
import { OCCASION_ICONS } from '@/src/shared/types';

type SaveModalProps = {
  product: ExtractedProduct;
  lists: WishList[];
  defaultListId: string | null;
  onSave: (product: ExtractedProduct, listId: string) => void;
  onCancel: () => void;
};

export default function SaveModal({
  product,
  lists,
  defaultListId,
  onSave,
  onCancel,
}: SaveModalProps) {
  const [selectedListId, setSelectedListId] = useState(
    defaultListId || lists[0]?.id || ''
  );
  const [editedName, setEditedName] = useState(product.name);
  const [editedPrice, setEditedPrice] = useState(
    product.price?.toString() ?? ''
  );
  const [isEditing, setIsEditing] = useState(false);

  const handleSave = () => {
    const finalProduct: ExtractedProduct = {
      ...product,
      name: editedName || product.name,
      price: editedPrice ? parseFloat(editedPrice) : product.price,
    };
    onSave(finalProduct, selectedListId);
  };

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-handle" />

        <div className="modal-title">Save to Crave</div>

        {/* Product Preview */}
        <div className="modal-product-preview">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="modal-product-image"
            />
          ) : (
            <div
              className="modal-product-image"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.5rem',
              }}
            >
              🎁
            </div>
          )}
          <div className="modal-product-info">
            {isEditing ? (
              <>
                <input
                  className="field-input"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  placeholder="Product name"
                  style={{ marginBottom: 6 }}
                />
                <input
                  className="field-input"
                  value={editedPrice}
                  onChange={(e) => setEditedPrice(e.target.value)}
                  placeholder="Price"
                  type="number"
                  step="0.01"
                />
              </>
            ) : (
              <>
                <div className="modal-product-name">{product.name}</div>
                {product.price !== null && (
                  <div className="modal-product-price">
                    {formatPrice(product.price, product.currency)}
                  </div>
                )}
                <div className="modal-product-retailer">
                  <img
                    src={faviconUrl(product.productUrl)}
                    alt=""
                    style={{ width: 12, height: 12, borderRadius: 2 }}
                  />
                  {product.retailer}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Edit toggle */}
        <button
          className="btn-ghost"
          onClick={() => setIsEditing(!isEditing)}
          style={{ marginBottom: 12 }}
        >
          {isEditing ? '✓ Done editing' : '✏️ Edit details'}
        </button>

        {/* List Picker */}
        <div className="field-label">Add to list</div>
        <div className="modal-list-picker">
          {lists.map((list) => {
            const icon =
              OCCASION_ICONS[list.occasion as keyof typeof OCCASION_ICONS] ?? '✦';
            return (
              <button
                key={list.id}
                className={`tab-pill ${selectedListId === list.id ? 'active' : ''}`}
                onClick={() => setSelectedListId(list.id)}
              >
                <span>{icon}</span>
                {list.name}
                {list.items.length > 0 && (
                  <span className="tab-count">{list.items.length}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Actions */}
        <div className="modal-actions">
          <button className="btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button className="btn-primary" onClick={handleSave}>
            ✦ Save Item
          </button>
        </div>
      </div>
    </div>
  );
}
