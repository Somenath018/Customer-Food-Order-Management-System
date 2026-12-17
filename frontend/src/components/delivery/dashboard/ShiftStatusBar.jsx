import React from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Power, Bike, MapPin, ShieldCheck, Zap, Clock } from 'lucide-react';

export const ShiftStatusBar = ({ onGoToTasks, onGoToActive, hasActiveDelivery, availableCount }) => {
  const { user, driver, toggleOnline } = useAuth();
  const isApproved = Boolean(driver?.is_approved);
  const isOnline = Boolean(driver?.is_online);

  const riderName = driver?.name || user?.name || 'Delivery Partner';
  const vehicle = driver?.vehicle_type || user?.vehicle_type || 'Two-Wheeler';
  const zone = driver?.address || user?.address || 'Assigned Zone';
  const totalDeliveries = Number(driver?.total_deliveries || 0);
  const dailyTarget = 12;
  const progressPct = Math.min(100, Math.round((totalDeliveries / dailyTarget) * 100));

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-4 sm:p-5 shadow-xs relative overflow-hidden space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start space-x-3.5">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center border transition-all ${
              isOnline && isApproved
                ? 'bg-[var(--brand-soft)] border-[var(--brand-border)] text-[var(--brand-primary)]'
                : 'bg-[var(--bg-subtle)] border-[var(--border-subtle)] text-[var(--text-muted)]'
            }`}
          >
            <Bike className="w-6 h-6" />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-black text-[var(--text-primary)] tracking-tight">
                {riderName}
              </h2>
              {isApproved ? (
                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)] text-xs font-semibold border border-teal-200">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Approved Partner</span>
                </span>
              ) : (
                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 text-xs font-semibold border border-amber-300">
                  <Clock className="w-3 h-3" />
                  <span>Pending Approval</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-y-1 gap-x-3 text-xs text-[var(--text-secondary)] mt-1">
              <span className="flex items-center space-x-1">
                <Zap className="w-3.5 h-3.5 text-amber-600" />
                <span>Vehicle: <strong className="text-[var(--text-primary)]">{vehicle}</strong></span>
              </span>
              <span>•</span>
              <span className="flex items-center space-x-1">
                <MapPin className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
                <span>Zone: <strong className="text-[var(--text-primary)]">{zone}</strong></span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--border-subtle)]">
          {hasActiveDelivery ? (
            <button
              type="button"
              onClick={onGoToActive}
              className="brand-cta flex-1 sm:flex-initial flex items-center justify-center space-x-2 px-5 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-white font-black text-xs transition shadow-sm cursor-pointer"
            >
              <span>Resume Live Trip</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoToTasks}
              className="brand-cta flex-1 sm:flex-initial flex items-center justify-center space-x-2 px-5 py-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-white font-extrabold text-xs transition shadow-sm cursor-pointer"
            >
              <span>Find Food Orders</span>
              {availableCount > 0 && (
                <span className="bg-white/25 px-2 py-0.5 rounded-full text-xs font-black">
                  {availableCount}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => isApproved && toggleOnline(!isOnline)}
            disabled={!isApproved}
            title={!isApproved ? 'Awaiting admin approval' : isOnline ? 'Go Off Duty' : 'Go On Duty'}
            aria-label={isOnline ? 'Go Off Duty' : 'Go On Duty'}
            className={`p-2.5 rounded-xl border font-semibold transition ${
              !isApproved
                ? 'bg-[var(--bg-subtle)] text-[var(--text-muted)] border-[var(--border-subtle)] cursor-not-allowed opacity-60'
                : isOnline
                ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 cursor-pointer'
                : 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)] border-teal-300 hover:bg-teal-100 cursor-pointer'
            }`}
          >
            <Power className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Real Trip Progress Bar */}
      <div className="bg-[var(--bg-subtle)] rounded-2xl p-3 border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center space-x-2 text-[var(--text-secondary)]">
          <span>
            <strong>Shift Progress:</strong> Track your completed deliveries for this account
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-24 bg-white rounded-full h-2 overflow-hidden border border-[var(--border-strong)]">
            <div className="bg-[var(--brand-primary)] h-full rounded-full transition-all" style={{ width: `${progressPct}%` }}></div>
          </div>
          <span className="text-[11px] font-mono font-bold text-[var(--brand-primary)]">
            {totalDeliveries} / {dailyTarget} Trips
          </span>
        </div>
      </div>
    </div>
  );
};
