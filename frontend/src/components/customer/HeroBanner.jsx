import React from 'react';
import { Sparkles, Clock, ShieldCheck, Percent, ArrowUpRight } from 'lucide-react';

export const HeroBanner = ({ onCategoryClick }) => {
  const quickPicks = [
    { id: 'Biryani', label: 'Royal Biryani' },
    { id: 'Pizza', label: 'Artisan Pizza' },
    { id: 'Healthy', label: 'Fresh Bowls' },
    { id: 'Desserts', label: 'Sweet Treats' }
  ];

  return (
    <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#072E26] via-[#0D5C4B] to-[#0F172A] text-white p-6 sm:p-8 shadow-xl border border-emerald-800/40">
      <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-amber-400/10 blur-3xl pointer-events-none"></div>
      <div className="absolute left-1/4 -bottom-20 w-64 h-64 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none"></div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-4">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-950/70 text-amber-300 text-[11px] font-bold uppercase tracking-widest border border-emerald-700/60">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Curated Neighborhood Kitchens</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-[1.15]">
            Crafted meals from local chefs, delivered fresh to your table.
          </h1>

          <p className="text-xs sm:text-sm text-emerald-100/90 max-w-xl font-medium leading-relaxed">
            Skip the guesswork—browse verified kitchens, track every kitchen &amp; rider milestone live, and enjoy zero-hassle checkout.
          </p>

          <div className="pt-1 flex flex-wrap items-center gap-2.5">
            <div className="flex items-center space-x-2 px-3.5 py-2 rounded-2xl bg-amber-400 text-slate-950 shadow-md font-extrabold text-xs">
              <Percent className="w-4 h-4 text-slate-900" />
              <span>Code <strong className="font-black">FOODIE50</strong> • 50% OFF</span>
            </div>

            {onCategoryClick && quickPicks.map((pick) => (
              <button
                key={pick.id}
                type="button"
                onClick={() => onCategoryClick(pick.id)}
                className="inline-flex items-center space-x-1 px-3 py-2 rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-bold transition cursor-pointer"
              >
                <span>{pick.label}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-amber-300" />
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-3">
          <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5 flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black text-white">25–35 Min Dispatch</div>
              <div className="text-[11px] text-emerald-100/80">Priority kitchen routing</div>
            </div>
          </div>

          <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5 flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-400/20 text-emerald-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black text-white">100% Verified Kitchens</div>
              <div className="text-[11px] text-emerald-100/80">Quality &amp; hygiene checked</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
