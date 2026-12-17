import React, { useEffect } from 'react';
import { Modal } from '../common/Modal';
import { soundEngine } from '../../../utils/audio';
import { CheckCircle, ArrowRight } from 'lucide-react';
import { formatCurrency } from '../../../utils/formatters';

export const DeliverySuccessModal = ({ isOpen, order, onClose }) => {
  useEffect(() => {
    if (isOpen) {
      soundEngine.playSuccessChime();
    }
  }, [isOpen]);

  if (!isOpen || !order) return null;

  const deliveryFee = Number(order.delivery_fee || 0);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Trip Completed">
      <div className="text-center py-4 space-y-4">
        <div className="w-20 h-20 mx-auto rounded-full bg-[var(--accent-teal-soft)] border-2 border-teal-300 flex items-center justify-center text-[var(--accent-teal)] shadow-sm">
          <CheckCircle className="w-10 h-10" />
        </div>

        <div>
          <h3 className="text-xl font-black text-[var(--text-primary)]">Order Successfully Delivered!</h3>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Order #{order.id?.slice(-4).toUpperCase()} delivered to {order.customer_name || 'Customer'}.
          </p>
        </div>

        <div className="bg-[var(--bg-subtle)] rounded-2xl p-4 border border-[var(--border-subtle)] text-left space-y-2.5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Delivery Fee Credited:</span>
            <span className="font-mono text-[var(--text-primary)] font-bold">{formatCurrency(deliveryFee)}</span>
          </div>
          <div className="pt-2 border-t border-[var(--border-strong)] flex items-center justify-between font-bold text-sm">
            <span className="text-[var(--text-primary)]">Added to Account Earnings:</span>
            <span className="text-[var(--accent-teal-text)] font-mono text-lg font-black">{formatCurrency(deliveryFee)}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="brand-cta w-full flex items-center justify-center space-x-2 py-3.5 px-4 rounded-2xl bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-white font-black text-sm transition shadow-sm cursor-pointer"
        >
          <span>Return to Dashboard</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </Modal>
  );
};
