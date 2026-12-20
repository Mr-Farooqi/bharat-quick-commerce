import React from 'react';
import { Sparkles, Wrench, X, Clock } from 'lucide-react';

const NavStatusModal = ({ notice, onClose }) => {
  if (!notice) return null;

  const isMaintenance = notice.status === 'maintenance';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Top Accent Banner */}
        <div
          className={`px-6 pt-7 pb-6 text-center relative ${
            isMaintenance
              ? 'bg-gradient-to-br from-rose-600 via-orange-500 to-amber-500 text-white'
              : 'bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-600 text-white'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-3.5 right-3.5 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="w-16 h-16 mx-auto rounded-2xl bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center shadow-lg mb-3">
            {isMaintenance ? (
              <Wrench className="w-8 h-8 text-white" />
            ) : (
              <Sparkles className="w-8 h-8 text-amber-200" />
            )}
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 border border-white/30 text-[10px] font-black uppercase tracking-wider">
            <Clock className="w-3 h-3" />
            {isMaintenance ? 'Under Maintenance' : 'Coming Soon'}
          </span>
        </div>

        {/* Body */}
        <div className="p-6 text-center space-y-3">
          <h3 className="text-lg font-black text-slate-900 leading-snug">
            {notice.title}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
            {notice.message}
          </p>

          <div className="pt-2">
            <button
              type="button"
              onClick={onClose}
              className={`w-full py-3 rounded-2xl text-xs sm:text-sm font-black text-white shadow-md cursor-pointer active:scale-[0.98] transition-all ${
                isMaintenance
                  ? 'bg-gradient-to-r from-rose-600 to-orange-500 shadow-rose-500/25'
                  : 'bg-gradient-to-r from-violet-600 to-indigo-600 shadow-violet-500/25'
              }`}
            >
              Okay, Got It
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NavStatusModal;
