import React from 'react';
import { ShieldCheck, Zap, Award, Sparkles, Heart } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="bg-[var(--bg-dark)] text-stone-300 pt-12 pb-8 border-t border-stone-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-stone-800">
          <div className="space-y-4">
            <div className="bg-white/95 p-2 rounded-2xl w-max">
              <span className="font-black text-xl tracking-tight text-[var(--text-primary)]">
                foodie<span className="text-[var(--brand-primary)]">.</span>
              </span>
            </div>
            <p className="text-xs text-stone-400 leading-relaxed">
              Foodie is your neighborhood food ordering companion. Fresh meals delivered hot
              from verified local kitchens straight to your doorstep.
            </p>
            <div className="flex items-center space-x-2 text-xs text-stone-300">
              <ShieldCheck className="w-4 h-4 text-teal-400" aria-hidden="true" />
              <span>Verified Kitchens &amp; Contactless Delivery</span>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-white">Popular Cuisines</h4>
            <ul className="space-y-2 text-xs text-stone-400">
              <li>Hyderabadi &amp; Awadhi Biryani</li>
              <li>Woodfired Italian Pizzas</li>
              <li>North Indian Curries &amp; Naan</li>
              <li>Gourmet Juicy Burgers</li>
              <li>Asian Wok &amp; Dimsums</li>
              <li>Artisan Desserts &amp; Bakery</li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-white">Delivery Hubs</h4>
            <ul className="space-y-2 text-xs text-stone-400">
              <li>Bengaluru (Indiranagar, Koramangala)</li>
              <li>Delhi NCR (Connaught Place, CyberCity)</li>
              <li>Mumbai (Bandra, Powai, Juhu)</li>
              <li>Hyderabad (Hitec City, Jubilee Hills)</li>
              <li>Kolkata (Park Street, Salt Lake)</li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-white">The Foodie Promise</h4>
            <div className="space-y-2.5 text-xs text-stone-300">
              <div className="flex items-center space-x-2">
                <Zap className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <span>Fast dispatch &amp; real-time order updates</span>
              </div>
              <div className="flex items-center space-x-2">
                <Award className="w-4 h-4 text-[var(--brand-accent)]" aria-hidden="true" />
                <span>Admin-approved partner kitchens</span>
              </div>
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-teal-400" aria-hidden="true" />
                <span>Live map &amp; delivery partner tracking</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-400">
          <div>© {new Date().getFullYear()} Foodie Technologies Inc. All rights reserved.</div>
          <div className="flex items-center space-x-1">
            <span>Demo build with simulated checkout</span>
            <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400 inline" aria-hidden="true" />
          </div>
        </div>
      </div>
    </footer>
  );
};
