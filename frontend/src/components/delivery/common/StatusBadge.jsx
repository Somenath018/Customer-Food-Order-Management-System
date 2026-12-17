import React from 'react';

export const StatusBadge = ({ status }) => {
  const getBadgeConfig = () => {
    switch (status) {
      case 'ready_for_pickup':
        return {
          label: 'Ready for Pickup',
          classes: 'bg-amber-50 text-amber-900 border-amber-300'
        };
      case 'accepted':
        return {
          label: 'Assigned / Accepted',
          classes: 'bg-sky-50 text-sky-900 border-sky-300'
        };
      case 'picked_up':
        return {
          label: 'Picked Up',
          classes: 'bg-indigo-50 text-indigo-900 border-indigo-300'
        };
      case 'on_the_way':
      case 'out_for_delivery':
        return {
          label: 'Out for Delivery',
          classes: 'bg-[var(--brand-soft)] text-[var(--brand-primary)] border-[var(--brand-border)]'
        };
      case 'delivered':
        return {
          label: 'Delivered',
          classes: 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)] border-teal-300'
        };
      case 'cancelled':
        return {
          label: 'Cancelled',
          classes: 'bg-rose-50 text-rose-800 border-rose-300'
        };
      default:
        return {
          label: status || 'Unknown',
          classes: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-strong)]'
        };
    }
  };

  const { label, classes } = getBadgeConfig();

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${classes}`}>
      {label}
    </span>
  );
};
