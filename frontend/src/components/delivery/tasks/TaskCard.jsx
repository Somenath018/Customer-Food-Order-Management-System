import React, { useState, useEffect } from 'react';
import { Store, MapPin, Clock, ArrowRight, X, ShoppingBag, Zap } from 'lucide-react';
import { formatCurrency } from '../../../utils/formatters';
import { VegNonVegBadge } from '../common/VegNonVegBadge';
import { soundEngine } from '../../../utils/audio';

export const TaskCard = ({ order, onAccept, onReject, isAccepting = false }) => {
  const [timeLeft, setTimeLeft] = useState(45);
  const [isRejecting, setIsRejecting] = useState(false);

  useEffect(() => {
    if (timeLeft <= 0) {
      onReject(order.id);
      return;
    }

    if (timeLeft <= 8) {
      soundEngine.playTickSound();
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, order.id, onReject]);

  const progressPercent = (timeLeft / 45) * 100;
  const isUrgent = timeLeft <= 12;

  const handleDecline = () => {
    setIsRejecting(true);
    setTimeout(() => {
      onReject(order.id);
    }, 250);
  };

  const deliveryFee = Number(order.delivery_fee || 29);
  const itemCount = order.items ? order.items.reduce((sum, i) => sum + (i.quantity || 1), 0) : 1;
  const orderTotal = Number(order.total || 0);

  return (
    <div
      className={`bg-[var(--bg-surface)] border rounded-3xl p-4 sm:p-5 shadow-xs transition-all duration-300 relative overflow-hidden ${
        isUrgent
          ? 'border-rose-400 ring-2 ring-rose-200'
          : 'border-[var(--border-subtle)] hover:border-[var(--brand-accent)]'
      } ${isRejecting ? 'opacity-0 scale-95' : 'opacity-100 scale-100'}`}
    >
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-[var(--bg-subtle)]">
        <div
          className={`h-full transition-all duration-1000 ${
            isUrgent ? 'bg-rose-600' : 'bg-[var(--brand-primary)]'
          }`}
          style={{ width: `${progressPercent}%` }}
        ></div>
      </div>

      <div className="flex items-center justify-between mb-4 pt-1">
        <div className="flex items-center space-x-2">
          <span className="text-xs font-mono font-bold text-[var(--text-muted)]">
            ORDER #{order.id.slice(-4).toUpperCase()}
          </span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[var(--brand-soft)] text-[var(--brand-primary)] border border-[var(--brand-border)] uppercase flex items-center space-x-1">
            <Zap className="w-2.5 h-2.5" />
            <span>Ready</span>
          </span>
        </div>

        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1 text-[var(--accent-teal-text)] font-black text-sm bg-[var(--accent-teal-soft)] px-3 py-1 rounded-xl border border-teal-200">
            <span>+{formatCurrency(deliveryFee)}</span>
          </div>

          <div
            className={`flex items-center space-x-1 font-mono text-xs font-bold px-2.5 py-1 rounded-xl border ${
              isUrgent
                ? 'bg-rose-50 text-rose-800 border-rose-300'
                : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{timeLeft}s</span>
          </div>
        </div>
      </div>

      <div className="space-y-3 relative pl-6 border-l-2 border-dashed border-[var(--border-strong)] ml-3 my-3">
        <div className="relative">
          <span className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-amber-500 border-2 border-white flex items-center justify-center text-[9px] text-white font-extrabold shadow-xs">
            P
          </span>
          <div>
            <div className="text-[11px] font-bold text-amber-800 uppercase tracking-wider flex items-center space-x-1">
              <Store className="w-3 h-3 inline mr-1" />
              <span>Pickup Restaurant</span>
            </div>
            <h4 className="text-sm font-bold text-[var(--text-primary)] mt-0.5">
              {order.restaurant_name}
            </h4>
            <p className="text-xs text-[var(--text-secondary)] line-clamp-1 mt-0.5">
              {order.restaurant_address}
            </p>
          </div>
        </div>

        <div className="relative pt-1">
          <span className="absolute -left-[31px] top-1.5 w-4 h-4 rounded-full bg-[var(--brand-primary)] border-2 border-white flex items-center justify-center text-[9px] text-white font-extrabold shadow-xs">
            D
          </span>
          <div>
            <div className="text-[11px] font-bold text-[var(--brand-primary)] uppercase tracking-wider flex items-center space-x-1">
              <MapPin className="w-3 h-3 inline mr-1" />
              <span>Dropoff Customer</span>
            </div>
            <h4 className="text-sm font-bold text-[var(--text-primary)] mt-0.5">
              {order.customer_name || 'Customer'}
            </h4>
            <p className="text-xs text-[var(--text-secondary)] line-clamp-1 mt-0.5">
              {order.delivery_address}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-[var(--bg-subtle)] rounded-2xl p-3 my-3 border border-[var(--border-subtle)] text-xs space-y-1.5">
        <div className="flex items-center justify-between text-[var(--text-secondary)]">
          <div className="flex items-center space-x-2">
            <ShoppingBag className="w-4 h-4 text-[var(--brand-primary)]" />
            <span className="font-bold">{itemCount} {itemCount === 1 ? 'item' : 'items'}</span>
          </div>
          <span className="font-mono font-bold text-[var(--text-primary)]">
            Order Value: {formatCurrency(orderTotal)}
          </span>
        </div>

        {order.items && order.items.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {order.items.slice(0, 3).map((item, idx) => (
              <span
                key={idx}
                className="inline-flex items-center space-x-1.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-1 rounded-lg text-[11px] text-[var(--text-primary)]"
              >
                <VegNonVegBadge itemName={item.name} size="xs" />
                <span className="truncate max-w-[120px]">{item.name}</span>
                <span className="text-[var(--text-muted)] font-mono">x{item.quantity || 1}</span>
              </span>
            ))}
            {order.items.length > 3 && (
              <span className="text-[10px] text-[var(--text-muted)] self-center">
                +{order.items.length - 3} more
              </span>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2.5 pt-1">
        <button
          type="button"
          onClick={handleDecline}
          disabled={isAccepting}
          className="col-span-1 flex items-center justify-center space-x-1 py-3 px-3 rounded-2xl bg-[var(--bg-subtle)] hover:bg-stone-200 text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-bold text-xs transition border border-[var(--border-strong)] cursor-pointer"
        >
          <X className="w-4 h-4 text-rose-700" />
          <span>Pass</span>
        </button>

        <button
          type="button"
          onClick={() => onAccept(order.id)}
          disabled={isAccepting}
          className="brand-cta col-span-2 flex items-center justify-center space-x-2 py-3 px-4 rounded-2xl bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-white font-black text-xs transition shadow-sm cursor-pointer"
        >
          {isAccepting ? (
            <span className="flex items-center space-x-1">
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              <span>Accepting Order...</span>
            </span>
          ) : (
            <>
              <span>Accept Food Order</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
