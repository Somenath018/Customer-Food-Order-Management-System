import React, { useState } from 'react';
import { Banknote, QrCode, CheckCircle2, Smartphone } from 'lucide-react';
import { formatCurrency } from '../../../utils/formatters';

export const CashCollectionCard = ({ order, isCashCollected, onToggleCashCollected }) => {
  const [collectionMethod, setCollectionMethod] = useState('cash');
  const isCOD = order?.payment?.payment_method === 'cod';
  const totalAmount = Number(order?.total || 0);

  if (!isCOD) {
    return (
      <div className="bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded-2xl p-4 flex items-center justify-between text-xs">
        <div className="flex items-center space-x-2.5">
          <CheckCircle2 className="w-4 h-4 text-[var(--accent-teal)]" />
          <span className="text-[var(--text-secondary)]">
            Payment Method: <strong className="text-[var(--text-primary)]">Prepaid (Simulated)</strong>
          </span>
        </div>
        <span className="font-bold text-[var(--accent-teal-text)] bg-[var(--accent-teal-soft)] px-2.5 py-1 rounded-full border border-teal-200">
          PAID (₹0 DUE)
        </span>
      </div>
    );
  }

  return (
    <div className="bg-[var(--brand-soft)] border-2 border-[var(--brand-border)] rounded-3xl p-4 sm:p-5 space-y-4 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-xl bg-[var(--brand-primary)] text-white shadow-xs">
            <Banknote className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-black text-sm text-[var(--text-primary)] uppercase tracking-wide">
              Cash on Delivery Due
            </h4>
            <span className="text-[11px] text-[var(--text-secondary)]">Collect at doorstep</span>
          </div>
        </div>
        <span className="text-xl font-black text-[var(--brand-primary)] font-mono">
          {formatCurrency(totalAmount)}
        </span>
      </div>

      <div className="flex rounded-xl bg-[var(--bg-surface)] p-1 border border-[var(--border-subtle)] text-xs font-bold">
        <button
          type="button"
          onClick={() => setCollectionMethod('cash')}
          className={`flex-1 py-1.5 rounded-lg flex items-center justify-center space-x-1.5 transition cursor-pointer ${
            collectionMethod === 'cash'
              ? 'bg-[var(--brand-primary)] text-white'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Banknote className="w-3.5 h-3.5" />
          <span>Cash in Hand</span>
        </button>
        <button
          type="button"
          onClick={() => setCollectionMethod('upi')}
          className={`flex-1 py-1.5 rounded-lg flex items-center justify-center space-x-1.5 transition cursor-pointer ${
            collectionMethod === 'upi'
              ? 'bg-[var(--accent-teal)] text-white'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Simulated UPI QR</span>
        </button>
      </div>

      {collectionMethod === 'upi' ? (
        <div className="bg-[var(--bg-surface)] rounded-2xl p-3 border border-[var(--border-subtle)] text-center space-y-2">
          <div className="w-24 h-24 mx-auto bg-[var(--bg-subtle)] rounded-xl p-1.5 flex items-center justify-center border border-[var(--border-strong)]">
            <div className="w-full h-full flex flex-col items-center justify-center text-[var(--text-primary)] text-[9px] font-mono">
              <QrCode className="w-12 h-12 text-[var(--brand-primary)]" />
              <span className="text-[8px] font-bold text-[var(--text-secondary)]">DEMO UPI QR</span>
            </div>
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Simulated collection check for <strong>{formatCurrency(totalAmount)}</strong>
          </p>
        </div>
      ) : (
        <p className="text-xs text-amber-950 leading-relaxed bg-amber-50 p-2.5 rounded-xl border border-amber-200">
          Collect <strong>{formatCurrency(totalAmount)}</strong> in cash before completing delivery.
        </p>
      )}

      <label
        className={`flex items-center space-x-3 p-3.5 rounded-2xl border cursor-pointer transition select-none ${
          isCashCollected
            ? 'bg-[var(--accent-teal-soft)] border-teal-400 text-[var(--accent-teal-text)]'
            : 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--text-primary)]'
        }`}
      >
        <input
          type="checkbox"
          checked={isCashCollected}
          onChange={onToggleCashCollected}
          className="w-4 h-4 accent-[var(--accent-teal)] rounded cursor-pointer"
        />
        <span className="text-xs font-bold">
          {isCashCollected
            ? `Payment of ${formatCurrency(totalAmount)} confirmed`
            : `Confirm: I have received ${formatCurrency(totalAmount)} from customer`}
        </span>
      </label>
    </div>
  );
};
