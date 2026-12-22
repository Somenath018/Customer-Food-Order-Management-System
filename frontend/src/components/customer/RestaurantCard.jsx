import React from 'react';
import { Star, Clock, MapPin, Bike, ArrowRight } from 'lucide-react';

export const RestaurantCard = ({ restaurant, onClick }) => {
  const {
    name,
    cuisine,
    image_url,
    rating = 4.5,
    delivery_time_mins = 30,
    delivery_fee = 29,
    address,
    is_open = true
  } = restaurant;

  const isFreeDelivery = Number(delivery_fee) === 0;

  return (
    <div
      onClick={onClick}
      className="group bg-[var(--bg-surface)] rounded-2xl overflow-hidden border border-[var(--border-subtle)] hover:border-[var(--brand-primary)] hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col"
    >
      {/* Image Container with Clean Editorial Badges */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        <img
          src={image_url || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&auto=format&fit=crop&q=80'}
          alt={name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/25"></div>

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="px-2.5 py-1 rounded-xl bg-white/95 backdrop-blur-xs text-[var(--text-primary)] font-extrabold text-[10px] uppercase tracking-wider shadow-xs truncate max-w-[60%]">
            {cuisine}
          </span>
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-slate-950/80 backdrop-blur-xs text-white text-[11px] font-bold shadow-xs">
            <Clock className="w-3 h-3 text-amber-400" />
            <span>{delivery_time_mins}m</span>
          </span>
        </div>

        {isFreeDelivery && (
          <div className="absolute bottom-3 left-3">
            <span className="px-2.5 py-1 rounded-xl bg-emerald-600 text-white text-[10px] font-extrabold uppercase tracking-wide shadow-sm">
              Free Delivery
            </span>
          </div>
        )}

        {/* Closed Overlay */}
        {!is_open && (
          <div className="absolute inset-0 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center">
            <span className="px-4 py-1.5 rounded-full bg-rose-600 text-white font-black text-xs uppercase tracking-wider shadow-lg">
              Closed Now • Opens Soon
            </span>
          </div>
        )}
      </div>

      {/* Info Container */}
      <div className="p-4 flex flex-col flex-1 justify-between space-y-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base font-extrabold text-[var(--text-primary)] group-hover:text-[var(--brand-primary)] transition-colors line-clamp-1">
              {name}
            </h3>
            <div className="flex items-center space-x-1 px-2 py-0.5 rounded-lg bg-[var(--brand-soft)] text-[var(--brand-primary)] border border-[var(--brand-border)] font-extrabold text-xs shrink-0">
              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
              <span>{Number(rating).toFixed(1)}</span>
            </div>
          </div>

          <p className="text-xs text-[var(--text-muted)] mt-1.5 line-clamp-1 flex items-center space-x-1">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-[var(--brand-primary)]" />
            <span>{address}</span>
          </p>
        </div>

        {/* Footer info pill */}
        <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-secondary)] font-semibold">
          <span className="flex items-center space-x-1.5">
            <Bike className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
            <span>{isFreeDelivery ? 'Free Delivery' : `₹${delivery_fee} fee`}</span>
          </span>
          <span className="inline-flex items-center space-x-1 text-[var(--brand-primary)] font-extrabold group-hover:translate-x-0.5 transition-transform">
            <span>Explore Menu</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </div>
  );
};
