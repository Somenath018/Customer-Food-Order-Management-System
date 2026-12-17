import React, { useEffect } from 'react';
import { useSocket } from '../../../context/SocketContext';
import { BellRing, ArrowRight, X } from 'lucide-react';

export const AlertBanner = ({ onGoToTasks }) => {
  const { incomingAlert, clearAlert } = useSocket();

  useEffect(() => {
    if (incomingAlert) {
      const timer = setTimeout(() => {
        clearAlert();
      }, 10000);
      return () => clearTimeout(timer);
    }
  }, [incomingAlert, clearAlert]);

  if (!incomingAlert) return null;

  const displayFee = Number(incomingAlert.fee || 29);

  return (
    <div className="fixed top-16 left-4 right-4 z-50 max-w-md mx-auto animate-in fade-in slide-in-from-top-4 duration-300">
      <div className="bg-[var(--brand-primary)] text-white p-3.5 rounded-2xl shadow-xl flex items-center justify-between border border-white/20">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-white/20 rounded-xl">
            <BellRing className="w-5 h-5 text-white animate-bounce" />
          </div>
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-100">
              New Order Dispatch
            </h4>
            <p className="text-sm font-black text-white line-clamp-1">
              {incomingAlert.restaurantName} • Fee ₹{displayFee}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => {
              clearAlert();
              onGoToTasks();
            }}
            className="flex items-center space-x-1 bg-white text-[var(--brand-primary)] px-3.5 py-1.5 rounded-xl font-black text-xs hover:bg-stone-100 transition shadow-xs cursor-pointer"
          >
            <span>View</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={clearAlert}
            aria-label="Dismiss alert"
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
