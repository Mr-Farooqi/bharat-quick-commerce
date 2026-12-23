import React from 'react';
import { ExternalLink, Menu, Radio } from 'lucide-react';

const Navbar = ({ title, subtitle, onOpenMobileMenu }) => {
  const isLocal =
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1'].includes(window.location.hostname);

  const customerHref = isLocal ? 'http://localhost:3000' : 'https://bharat-customer.vercel.app';
  const sellerHref = isLocal ? 'http://localhost:3001' : 'https://bharat-seller.vercel.app';

  return (
    <header className="shrink-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl px-3.5 sm:px-6 lg:px-8 py-3 sm:py-3.5 flex items-center justify-between gap-2.5 shadow-2xs">
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="p-2 -ml-1 text-slate-700 hover:text-slate-950 rounded-xl md:hidden cursor-pointer hover:bg-slate-100 transition-colors shrink-0"
          title="Open Menu"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <h1 className="text-sm sm:text-lg font-black text-slate-900 tracking-tight truncate">
            {title}
          </h1>
          {subtitle && (
            <p className="text-[11px] sm:text-xs text-slate-500 font-medium hidden sm:block truncate mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <div className="hidden lg:flex items-center gap-2">
          <a
            href={sellerHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200/80 border border-slate-200/70 transition-colors"
          >
            <span>Seller Portal</span>
            <ExternalLink className="w-3 h-3 text-slate-500" />
          </a>
          <a
            href={customerHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-amber-950 bg-amber-100 hover:bg-amber-200/80 border border-amber-200 transition-colors"
          >
            <span>Customer Storefront</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 sm:px-3 py-1.5 rounded-full">
          <Radio className="w-3.5 h-3.5 animate-pulse shrink-0" />
          <span className="sm:hidden">Live</span>
          <span className="hidden sm:inline">Live Connected</span>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
