import React from 'react';
import { SlidersHorizontal, Star, Zap, Leaf, Check, ArrowUpDown } from 'lucide-react';

export const FilterBar = ({
  pureVeg,
  setPureVeg,
  ratingFilter,
  setRatingFilter,
  fastDelivery,
  setFastDelivery,
  sortBy,
  setSortBy,
  onlyOpen,
  setOnlyOpen
}) => {
  return (
    <div className="flex items-center space-x-2.5 overflow-x-auto pb-2 pt-1 no-scrollbar text-xs font-bold">
      {/* Sort By Dropdown */}
      <div className="relative shrink-0">
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort restaurants by"
          className="appearance-none pl-8 pr-8 py-2 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--brand-primary)] font-bold text-xs focus:ring-2 focus:ring-[var(--brand-primary)] outline-none cursor-pointer shadow-xs"
        >
          <option value="relevance">Sort: Relevance</option>
          <option value="delivery_time">Fastest Delivery</option>
          <option value="rating">Rating: High to Low</option>
          <option value="cost_asc">Delivery Fee: Low to High</option>
          <option value="cost_desc">Delivery Fee: High to Low</option>
        </select>
        <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
      </div>

      {/* Pure Veg Filter */}
      <button
        type="button"
        onClick={() => setPureVeg(!pureVeg)}
        aria-pressed={pureVeg}
        className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-2xl border transition-all shrink-0 cursor-pointer shadow-xs ${
          pureVeg
            ? 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)] border-teal-500 ring-1 ring-teal-400'
            : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-strong)] hover:border-[var(--text-muted)]'
        }`}
      >
        <span className="w-3.5 h-3.5 rounded-sm border-2 border-emerald-700 flex items-center justify-center p-0.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-700"></span>
        </span>
        <span>Pure Veg</span>
        {pureVeg && <Check className="w-3 h-3 text-emerald-700 ml-1" />}
      </button>

      {/* 4.0+ Rating */}
      <button
        type="button"
        onClick={() => setRatingFilter(!ratingFilter)}
        aria-pressed={ratingFilter}
        className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-2xl border transition-all shrink-0 cursor-pointer shadow-xs ${
          ratingFilter
            ? 'bg-amber-50 text-amber-900 border-amber-500 ring-1 ring-amber-400'
            : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-strong)] hover:border-[var(--text-muted)]'
        }`}
      >
        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-600" />
        <span>Ratings 4.0+</span>
        {ratingFilter && <Check className="w-3 h-3 text-amber-700 ml-1" />}
      </button>

      {/* Fast Delivery (< 30 mins) */}
      <button
        type="button"
        onClick={() => setFastDelivery(!fastDelivery)}
        aria-pressed={fastDelivery}
        className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-2xl border transition-all shrink-0 cursor-pointer shadow-xs ${
          fastDelivery
            ? 'bg-[var(--brand-soft)] text-[var(--brand-primary)] border-[var(--brand-primary)] ring-1 ring-[var(--brand-border)]'
            : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-strong)] hover:border-[var(--text-muted)]'
        }`}
      >
        <Zap className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
        <span>Fast Delivery (&lt;30m)</span>
        {fastDelivery && <Check className="w-3 h-3 text-[var(--brand-primary)] ml-1" />}
      </button>

      {/* Open Now */}
      <button
        type="button"
        onClick={() => setOnlyOpen(!onlyOpen)}
        aria-pressed={onlyOpen}
        className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-2xl border transition-all shrink-0 cursor-pointer shadow-xs ${
          onlyOpen
            ? 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)] border-teal-500 ring-1 ring-teal-400'
            : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-strong)] hover:border-[var(--text-muted)]'
        }`}
      >
        <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
        <span>Open Now</span>
        {onlyOpen && <Check className="w-3 h-3 text-[var(--accent-teal)] ml-1" />}
      </button>
    </div>
  );
};
