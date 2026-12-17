import React from 'react';
import { CheckCircle2, Star, Navigation, Wallet } from 'lucide-react';
import { formatCurrency } from '../../../utils/formatters';

export const MetricsGrid = ({ driver, activeCount = 0, completedCount = 0 }) => {
  const earnings = Number(driver?.today_earnings ?? 0);
  const totalDeliveries = Number(driver?.total_deliveries ?? completedCount ?? 0);
  const ratingDisplay = driver?.rating != null ? `${Number(driver.rating).toFixed(1)} ★` : 'New';

  const cards = [
    {
      label: "Today's Earnings",
      value: formatCurrency(earnings),
      icon: Wallet,
      accent: 'text-[var(--brand-primary)] bg-[var(--brand-soft)] border-[var(--brand-border)]',
      subtext: earnings > 0 ? 'Earned from completed deliveries' : 'Complete a delivery to earn'
    },
    {
      label: 'Completed Trips',
      value: totalDeliveries,
      icon: CheckCircle2,
      accent: 'text-[var(--accent-teal-text)] bg-[var(--accent-teal-soft)] border-teal-200',
      subtext: totalDeliveries > 0 ? `${completedCount} recorded in session` : 'No completed trips yet'
    },
    {
      label: 'Active Order',
      value: activeCount,
      icon: Navigation,
      accent: activeCount > 0
        ? 'text-[var(--brand-primary)] bg-[var(--brand-soft)] border-[var(--brand-border)]'
        : 'text-[var(--text-secondary)] bg-[var(--bg-subtle)] border-[var(--border-subtle)]',
      subtext: activeCount > 0 ? 'In progress' : driver?.is_online ? 'Ready for dispatch' : 'Currently Off Duty'
    },
    {
      label: 'Partner Rating',
      value: ratingDisplay,
      icon: Star,
      accent: 'text-amber-800 bg-amber-50 border-amber-200',
      subtext: driver?.rating != null ? 'Account rating' : 'No ratings yet'
    }
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={idx}
            className="p-4 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col justify-between shadow-xs"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">{card.label}</span>
              <div className={`p-2 rounded-xl border ${card.accent}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] tracking-tight">
                {card.value}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] mt-1 font-medium">{card.subtext}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
