import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { User, Store, Bike, Shield, Sparkles } from 'lucide-react';

export const RoleSwitcherBanner = ({ activeView, onSelectRole }) => {
  const { user } = useAuth();

  const normalRoles = [
    { id: 'customer', label: 'Customer', icon: User },
    { id: 'restaurant', label: 'Restaurant Partner', icon: Store },
    { id: 'driver', label: 'Delivery Partner', icon: Bike }
  ];

  return (
    <div className="bg-[var(--bg-dark)] text-white px-3 py-2 border-b border-stone-700/80">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-2 text-xs">
        <div className="flex items-center space-x-2.5">
          <span className="flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-[var(--brand-primary)] text-white text-[10px] font-black uppercase tracking-wider">
            <Sparkles className="w-3 h-3 text-amber-200" aria-hidden="true" />
            <span>Foodie Ecosystem</span>
          </span>
          <span className="text-stone-300 font-medium">
            Account: <strong className="text-white capitalize">{user ? `${user.name} (${user.role})` : 'Guest'}</strong>
          </span>
        </div>

        <div className="flex items-center space-x-2 flex-wrap justify-center">
          {normalRoles.map((r) => {
            const Icon = r.icon;
            const isCurrentView =
              (r.id === 'customer' && (activeView === 'home' || activeView === 'restaurant-detail' || activeView === 'orders')) ||
              (r.id === 'restaurant' && activeView === 'restaurant') ||
              (r.id === 'driver' && activeView === 'driver');

            return (
              <button
                type="button"
                key={r.id}
                onClick={() => onSelectRole(r.id)}
                className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  isCurrentView
                    ? 'bg-white text-[var(--text-primary)] ring-2 ring-[var(--brand-accent)] font-black shadow-sm'
                    : 'bg-[var(--bg-dark-elevated)] text-stone-200 hover:bg-stone-700 hover:text-white border border-stone-700'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isCurrentView ? 'text-[var(--brand-primary)]' : 'text-stone-400'}`} aria-hidden="true" />
                <span>{r.label}</span>
              </button>
            );
          })}

          <div className="h-4 w-px bg-stone-700 mx-1 hidden sm:block"></div>

          <button
            type="button"
            onClick={() => onSelectRole('admin')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
              activeView === 'admin'
                ? 'bg-[var(--accent-teal)] text-white font-black ring-2 ring-teal-300 border-teal-500'
                : 'bg-[var(--bg-dark-elevated)] text-teal-200 hover:bg-stone-700 border-stone-700'
            }`}
          >
            <Shield className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Admin Portal</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default RoleSwitcherBanner;
