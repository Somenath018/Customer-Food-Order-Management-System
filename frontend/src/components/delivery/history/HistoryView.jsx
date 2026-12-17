import React, { useState, useId } from 'react';
import { StatusBadge } from '../common/StatusBadge';
import { VegNonVegBadge } from '../common/VegNonVegBadge';
import { Search, ChevronDown, ChevronUp, Store, MapPin, Clock, ShoppingBag } from 'lucide-react';
import { formatCurrency, formatFullDate } from '../../../utils/formatters';
import { matchesSearchQuery } from '../../../utils/search';

export const HistoryView = ({ completedOrders = [] }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const searchId = useId();

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const filteredOrders = completedOrders.filter((order) => {
    const itemNames = (order.items || []).map((i) => i.name).join(' ');
    return matchesSearchQuery(searchTerm, [
      order.restaurant_name,
      order.id,
      order.customer_name,
      order.delivery_address,
      itemNames
    ]);
  });

  return (
    <div className="space-y-4">
      <search className="block">
        <div className="flex items-center space-x-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-2.5 px-4 shadow-xs">
          <label htmlFor={searchId} className="sr-only">
            Search past trips
          </label>
          <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
          <input
            id={searchId}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && searchTerm) {
                e.preventDefault();
                setSearchTerm('');
              }
            }}
            placeholder="Search past trips by restaurant, order #, or customer..."
            className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="text-xs text-[var(--brand-primary)] hover:underline px-1 font-bold cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </search>

      {filteredOrders.length > 0 ? (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const isExpanded = expandedId === order.id;
            const fee = Number(order.delivery_fee || 0);
            const orderTotal = Number(order.total || 0);

            return (
              <div
                key={order.id}
                className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-4 shadow-xs transition hover:border-[var(--brand-border)]"
              >
                <div
                  onClick={() => toggleExpand(order.id)}
                  className="flex items-start justify-between cursor-pointer select-none"
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-[var(--text-primary)] text-sm">
                        {order.restaurant_name}
                      </span>
                      <StatusBadge status={order.delivery?.delivery_status || order.status} />
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] flex items-center space-x-1">
                      <Clock className="w-3 h-3 text-[var(--text-muted)]" />
                      <span>{formatFullDate(order.delivered_at || order.placed_at)}</span>
                    </p>
                  </div>

                  <div className="text-right flex items-center space-x-2">
                    <div>
                      <div className="font-mono font-black text-[var(--accent-teal-text)] text-sm">
                        +{formatCurrency(fee)}
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)] font-mono font-bold">
                        #{order.id?.slice(-4).toUpperCase()}
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={isExpanded ? 'Collapse trip details' : 'Expand trip details'}
                      className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] space-y-3 text-xs animate-in fade-in duration-200">
                    <div className="space-y-1.5 text-[var(--text-secondary)]">
                      <div className="flex items-start space-x-2">
                        <Store className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-[var(--text-muted)]">Pickup: </span>
                          <span>{order.restaurant_address || 'Restaurant Kitchen'}</span>
                        </div>
                      </div>
                      <div className="flex items-start space-x-2">
                        <MapPin className="w-3.5 h-3.5 text-[var(--brand-primary)] shrink-0 mt-0.5" />
                        <div>
                          <span className="text-[var(--text-muted)]">Dropoff: </span>
                          <span>{order.delivery_address || 'Customer Location'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-[var(--bg-subtle)] rounded-2xl p-3 border border-[var(--border-subtle)]">
                      <div className="font-semibold text-[var(--text-primary)] mb-1.5 flex items-center space-x-1.5">
                        <ShoppingBag className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                        <span>Items Delivered:</span>
                      </div>
                      <ul className="space-y-1.5 text-[var(--text-secondary)]">
                        {order.items?.map((item, idx) => (
                          <li key={idx} className="flex justify-between items-center">
                            <span className="flex items-center space-x-1.5">
                              <VegNonVegBadge itemName={item.name} size="xs" />
                              <span>{item.quantity}x {item.name}</span>
                            </span>
                            <span className="font-mono text-[var(--text-primary)]">
                              {formatCurrency(Number(item.price || 0) * (item.quantity || 1))}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-2.5 pt-2 border-t border-[var(--border-strong)] flex justify-between font-bold text-[var(--text-primary)]">
                        <span>Customer Total:</span>
                        <span className="font-mono">{formatCurrency(orderTotal)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-8 text-center space-y-2">
          <p className="text-xs text-[var(--text-secondary)]">
            {searchTerm ? 'No trips match your search.' : 'No completed deliveries yet for this account.'}
          </p>
        </div>
      )}
    </div>
  );
};
