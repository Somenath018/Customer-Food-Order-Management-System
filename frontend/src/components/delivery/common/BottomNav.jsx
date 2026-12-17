import React from 'react';
import { LayoutDashboard, Bell, Navigation, Clock, User, Wallet } from 'lucide-react';

export const BottomNav = ({ activeTab, onTabChange, availableCount = 0, hasActiveDelivery = false }) => {
  const tabs = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'tasks', label: 'Orders', icon: Bell, badge: availableCount },
    { id: 'active', label: 'Live Trip', icon: Navigation, isLive: hasActiveDelivery },
    { id: 'earnings', label: 'Earnings', icon: Wallet },
    { id: 'history', label: 'History', icon: Clock },
    { id: 'profile', label: 'Profile', icon: User }
  ];

  return (
    <nav aria-label="Delivery partner sections" className="fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] py-2 px-3 shadow-lg">
      <div className="max-w-md mx-auto flex items-center justify-around">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              type="button"
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`flex flex-col items-center justify-center relative py-1 px-2 rounded-xl transition-all cursor-pointer ${
                isActive
                  ? 'text-[var(--brand-primary)] font-bold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5] text-[var(--brand-primary)]' : 'stroke-2'}`} />

                {tab.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2 bg-[var(--brand-primary)] text-white text-[10px] font-black rounded-full h-4 min-w-4 px-1 flex items-center justify-center shadow-xs">
                    {tab.badge}
                  </span>
                )}

                {tab.isLive && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[var(--accent-teal)]"></span>
                )}
              </div>
              <span className={`text-[10px] mt-1 tracking-tight ${isActive ? 'font-bold text-[var(--text-primary)]' : ''}`}>
                {tab.label}
              </span>
              {isActive && <span className="w-1 h-1 rounded-full bg-[var(--brand-primary)] mt-0.5"></span>}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
