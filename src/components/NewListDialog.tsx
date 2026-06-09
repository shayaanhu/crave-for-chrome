/* ──────────────────────────────────────────────
 *  Crave — NewListDialog Component
 *
 *  Inline form to create a new list with a name
 *  and occasion type.
 * ────────────────────────────────────────────── */

import { useState } from 'react';
import { OCCASION_LABELS, OCCASION_ICONS } from '@/src/shared/types';
import type { OccasionPreset } from '@/src/shared/types';

type NewListDialogProps = {
  onConfirm: (name: string, occasion: string) => void;
  onCancel: () => void;
};

const OCCASIONS = Object.entries(OCCASION_LABELS) as [OccasionPreset, string][];

export default function NewListDialog({ onConfirm, onCancel }: NewListDialogProps) {
  const [name, setName] = useState('');
  const [occasion, setOccasion] = useState<string>('general');

  const handleSubmit = () => {
    const finalName =
      name.trim() || OCCASION_LABELS[occasion as OccasionPreset] || 'Untitled';
    onConfirm(finalName, occasion);
  };

  return (
    <div className="new-list-dialog">
      <div className="new-list-dialog-title">New List</div>

      <div className="field-label">Occasion</div>
      <div className="occasion-grid">
        {OCCASIONS.map(([key, label]) => (
          <button
            key={key}
            className={`occasion-btn ${occasion === key ? 'selected' : ''}`}
            onClick={() => {
              setOccasion(key);
              if (!name.trim()) setName(label);
            }}
          >
            <span className="occasion-emoji">{OCCASION_ICONS[key]}</span>
            <span className="occasion-label">{label}</span>
          </button>
        ))}
        <button
          className={`occasion-btn ${!OCCASION_LABELS[occasion as OccasionPreset] ? 'selected' : ''}`}
          onClick={() => setOccasion('custom')}
        >
          <span className="occasion-emoji">✨</span>
          <span className="occasion-label">Custom</span>
        </button>
      </div>

      <div className="field-label">List Name</div>
      <input
        className="field-input"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. Holiday Ideas"
        autoFocus
        onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
        style={{ marginBottom: 14 }}
      />

      <div className="modal-actions">
        <button className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button className="btn-primary" onClick={handleSubmit}>
          ✦ Create List
        </button>
      </div>
    </div>
  );
}
