import React, { useState } from 'react';
import { TaskCard } from './TaskCard';
import { useAuth } from '../../../context/AuthContext';
import { Bell, RefreshCw, AlertTriangle, Clock } from 'lucide-react';

export const NewTaskList = ({ orders = [], onAccept, onRefresh, isRefreshing = false }) => {
  const { driver, toggleOnline } = useAuth();
  const [dismissedIds, setDismissedIds] = useState(new Set());
  const [acceptingId, setAcceptingId] = useState(null);

  const isApproved = Boolean(driver?.is_approved);
  const isOnline = Boolean(driver?.is_online);

  const handleReject = (orderId) => {
    setDismissedIds((prev) => new Set(prev).add(orderId));
  };

  const handleAcceptTask = async (orderId) => {
    setAcceptingId(orderId);
    try {
      await onAccept(orderId);
    } finally {
      setAcceptingId(null);
    }
  };

  const visibleOrders = orders.filter((o) => !dismissedIds.has(o.id));

  return (
    <div className="space-y-4">
      {driver && !isApproved && (
        <div className="bg-amber-50 border border-amber-300 rounded-3xl p-4 flex items-center space-x-3 text-amber-950">
          <Clock className="w-5 h-5 text-amber-700 shrink-0" />
          <p className="text-xs sm:text-sm">
            Account <strong>Pending Approval</strong>. Dispatches will appear once a Platform Admin approves your profile.
          </p>
        </div>
      )}

      {driver && isApproved && !isOnline && (
        <div className="bg-[var(--brand-soft)] border border-[var(--brand-border)] rounded-3xl p-4 flex items-center justify-between text-[var(--text-primary)]">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="w-5 h-5 text-[var(--brand-primary)] shrink-0" />
            <p className="text-xs sm:text-sm">
              You are currently <strong>Off Duty</strong>. Go On Duty to start receiving ready food dispatches.
            </p>
          </div>
          <button
            type="button"
            onClick={() => toggleOnline(true)}
            className="px-4 py-2 rounded-xl bg-[var(--accent-teal)] hover:bg-teal-800 text-white font-bold text-xs transition shrink-0 ml-2 shadow-xs cursor-pointer"
          >
            Go On Duty
          </button>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <h3 className="font-black text-base text-[var(--text-primary)] tracking-tight">Available Food Dispatches</h3>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-[var(--brand-soft)] text-[var(--brand-primary)] border border-[var(--brand-border)]">
            {visibleOrders.length} Ready
          </span>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-bold border border-[var(--border-subtle)] transition cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[var(--brand-primary)]' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {visibleOrders.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleOrders.map((order) => (
            <TaskCard
              key={order.id}
              order={order}
              onAccept={handleAcceptTask}
              onReject={handleReject}
              isAccepting={acceptingId === order.id}
            />
          ))}
        </div>
      ) : (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-8 text-center flex flex-col items-center justify-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[var(--brand-soft)] border border-[var(--brand-border)] flex items-center justify-center text-[var(--brand-primary)]">
            <Bell className="w-7 h-7" />
          </div>
          <h4 className="font-extrabold text-base text-[var(--text-primary)]">
            {!isApproved
              ? 'Awaiting Admin Approval'
              : !isOnline
              ? 'You Are Off Duty'
              : 'No Available Dispatches Right Now'}
          </h4>
          <p className="text-xs text-[var(--text-secondary)] max-w-sm leading-relaxed">
            {!isApproved
              ? 'Once approved by an administrator, ready restaurant orders will appear here.'
              : !isOnline
              ? 'Switch your status to On Duty to view and accept ready food orders.'
              : 'High-priority food orders marked ready by partner restaurants will appear here automatically.'}
          </p>
          {isApproved && isOnline && (
            <button
              type="button"
              onClick={onRefresh}
              className="mt-2 px-5 py-2.5 rounded-xl bg-[var(--brand-soft)] border border-[var(--brand-border)] text-[var(--brand-primary)] hover:bg-orange-100 font-bold text-xs transition cursor-pointer"
            >
              Check for New Orders
            </button>
          )}
        </div>
      )}
    </div>
  );
};
