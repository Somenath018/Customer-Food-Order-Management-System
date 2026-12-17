import React, { useState } from 'react';
import { IndianRupee, Wallet, ArrowUpRight, TrendingUp, Banknote, Zap } from 'lucide-react';
import { formatCurrency } from '../../../utils/formatters';

export const EarningsView = ({ driver, completedOrders = [] }) => {
  const [payoutStatus, setPayoutStatus] = useState(null);

  const todayEarnings = Number(driver?.today_earnings ?? 0);
  const completedTotal = completedOrders.reduce((sum, o) => sum + Number(o.delivery_fee || 0), 0);
  const displayEarnings = Math.max(todayEarnings, completedTotal);

  const codCashInHand =
    driver?.cod_cash_in_hand !== undefined
      ? Number(driver.cod_cash_in_hand)
      : completedOrders
          .filter((o) => o.payment?.payment_method === 'cod')
          .reduce((sum, o) => sum + Number(o.total || 0), 0);

  const handleWithdraw = () => {
    if (displayEarnings <= 0) return;
    setPayoutStatus('processing');
    setTimeout(() => {
      setPayoutStatus('success');
      setTimeout(() => setPayoutStatus(null), 3500);
    }, 800);
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--bg-dark)] text-white border border-stone-800 rounded-3xl p-5 sm:p-6 shadow-md relative overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-stone-300 uppercase tracking-wider flex items-center space-x-1.5">
            <Wallet className="w-4 h-4 text-[var(--brand-accent)]" />
            <span>Partner Wallet ({driver?.name || 'Account'})</span>
          </span>
          <span className="px-2.5 py-1 rounded-xl bg-stone-800 border border-stone-700 text-[11px] font-bold text-stone-200">
            Session Total
          </span>
        </div>

        <div className="my-4">
          <div className="text-4xl sm:text-5xl font-black text-white tracking-tight font-mono">
            {formatCurrency(displayEarnings)}
          </div>
          <p className="text-xs text-teal-300 font-medium mt-1.5 flex items-center space-x-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Calculated directly from your completed deliveries</span>
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={handleWithdraw}
            disabled={payoutStatus === 'processing' || displayEarnings <= 0}
            className="brand-cta flex-1 flex items-center justify-center space-x-2 py-3.5 px-4 rounded-2xl bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] disabled:opacity-50 text-white font-black text-xs transition shadow-md cursor-pointer"
          >
            {payoutStatus === 'processing' ? (
              <span>Simulating Transfer...</span>
            ) : payoutStatus === 'success' ? (
              <span>Simulated Payout Recorded!</span>
            ) : (
              <>
                <Zap className="w-4 h-4" />
                <span>{displayEarnings > 0 ? 'Simulate Payout Request' : 'No Balance Available to Withdraw'}</span>
                {displayEarnings > 0 && <ArrowUpRight className="w-4 h-4" />}
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[var(--text-secondary)] mb-1">
            <span className="text-xs font-semibold">Delivery Fee Earnings</span>
            <IndianRupee className="w-4 h-4 text-[var(--brand-primary)]" />
          </div>
          <div className="text-xl font-black text-[var(--text-primary)] font-mono">
            {formatCurrency(displayEarnings)}
          </div>
          <span className="text-[11px] text-[var(--text-muted)]">From {completedOrders.length} completed deliveries</span>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[var(--text-secondary)] mb-1">
            <span className="text-xs font-semibold">Completed Trips</span>
            <TrendingUp className="w-4 h-4 text-[var(--accent-teal)]" />
          </div>
          <div className="text-xl font-black text-[var(--accent-teal-text)] font-mono">
            {driver?.total_deliveries ?? completedOrders.length}
          </div>
          <span className="text-[11px] text-[var(--text-muted)]">Assigned to {driver?.name || 'your account'}</span>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[var(--text-secondary)] mb-1">
            <span className="text-xs font-semibold">COD Cash Collected</span>
            <Banknote className="w-4 h-4 text-amber-700" />
          </div>
          <div className="text-xl font-black text-amber-800 font-mono">
            {formatCurrency(codCashInHand)}
          </div>
          <span className="text-[11px] text-[var(--text-muted)]">From delivered COD orders</span>
        </div>
      </div>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <h4 className="font-bold text-sm text-[var(--text-primary)]">Completed Delivery Credits</h4>

        {completedOrders.length > 0 ? (
          <div className="space-y-2">
            {completedOrders.slice(0, 8).map((order) => {
              const fee = Number(order.delivery_fee || 0);
              return (
                <div
                  key={order.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-xs"
                >
                  <div>
                    <div className="font-bold text-[var(--text-primary)]">
                      {order.restaurant_name} → {order.customer_name || 'Customer'}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      Order #{order.id?.slice(-4).toUpperCase()} • Delivered
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-black text-[var(--accent-teal-text)] text-sm">
                      +{formatCurrency(fee)}
                    </span>
                    <div className="text-[10px] text-[var(--text-muted)]">Recorded</div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-[var(--text-muted)] py-4 text-center">
            No completed deliveries yet. Earnings from your finished trips will appear here.
          </p>
        )}
      </div>
    </div>
  );
};
