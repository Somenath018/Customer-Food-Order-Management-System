import React, { useState } from 'react';
import { CheckSquare, Square, PackageCheck } from 'lucide-react';
import { formatCurrency } from '../../../utils/formatters';
import { VegNonVegBadge } from '../common/VegNonVegBadge';

export const OrderItemChecklist = ({ items = [], onAllCheckedChange }) => {
  const [checkedItems, setCheckedItems] = useState({});

  const toggleItem = (id) => {
    const next = { ...checkedItems, [id]: !checkedItems[id] };
    setCheckedItems(next);

    const allChecked = items.length > 0 && items.every((i) => next[i.id || i.menu_item_id]);
    if (onAllCheckedChange) {
      onAllCheckedChange(allChecked);
    }
  };

  const allDone = items.length > 0 && items.every((i) => checkedItems[i.id || i.menu_item_id]);

  return (
    <div className="bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <PackageCheck className="w-4 h-4 text-[var(--brand-primary)]" />
          <h4 className="font-extrabold text-xs text-[var(--text-primary)] uppercase tracking-wider">
            Kitchen Pickup Checklist
          </h4>
        </div>
        <span
          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
            allDone
              ? 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)] border border-teal-300'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-strong)]'
          }`}
        >
          {Object.values(checkedItems).filter(Boolean).length}/{items.length} Checked
        </span>
      </div>

      <p className="text-xs text-[var(--text-secondary)]">
        Verify each item and packaging with kitchen staff before leaving:
      </p>

      <div className="space-y-2">
        {items.map((item) => {
          const id = item.id || item.menu_item_id;
          const isChecked = !!checkedItems[id];
          const price = Number(item.price || 0);

          return (
            <div
              key={id}
              onClick={() => toggleItem(id)}
              className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition select-none ${
                isChecked
                  ? 'bg-[var(--accent-teal-soft)] border-teal-300 text-[var(--accent-teal-text)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex items-center space-x-3">
                {isChecked ? (
                  <CheckSquare className="w-4 h-4 text-[var(--accent-teal)] shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                )}
                <div>
                  <div className="text-xs font-bold text-[var(--text-primary)] flex items-center space-x-2">
                    <VegNonVegBadge itemName={item.name} size="xs" />
                    <span>
                      {item.quantity}x {item.name}
                    </span>
                  </div>
                  {item.special_notes && (
                    <div className="text-[11px] text-amber-800 italic mt-0.5">Note: {item.special_notes}</div>
                  )}
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-[var(--text-secondary)]">
                {formatCurrency(price * (item.quantity || 1))}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
