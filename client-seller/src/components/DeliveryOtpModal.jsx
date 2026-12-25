import React, { useState, useEffect, useRef } from 'react';
import { ShieldCheck, X, CheckCircle, AlertCircle } from 'lucide-react';

const DeliveryOtpModal = ({
  order,
  onClose,
  onConfirm,
  loading = false,
  error = '',
}) => {
  const [digits, setDigits] = useState(['', '', '', '']);
  const refs = useRef([]);

  useEffect(() => {
    if (order) {
      setDigits(['', '', '', '']);
      setTimeout(() => refs.current[0]?.focus(), 80);
    }
  }, [order?._id]);

  if (!order) return null;

  const handleDigitChange = (index, val) => {
    const clean = val.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    if (clean.length > 1) {
      const chars = clean.slice(0, 4).split('');
      const next = ['', '', '', ''];
      chars.forEach((c, idx) => {
        next[idx] = c;
      });
      setDigits(next);
      refs.current[Math.min(3, chars.length)]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = clean[0];
    setDigits(next);
    if (index < 3) {
      refs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
  };

  const code = digits.join('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (code.length !== 4 || loading) return;
    onConfirm(code);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-sm w-full p-5 sm:p-6 shadow-2xl border border-slate-200 relative space-y-4">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900">Verify Delivery OTP</h3>
            <p className="text-[11px] text-slate-500 font-semibold">
              Order #{order.orderNumber} • {order.customer?.name || 'Customer'}
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-600 font-medium leading-relaxed bg-slate-50 border border-slate-200/80 rounded-2xl p-3">
          Ask the customer for the <strong className="text-slate-900">4-digit PIN</strong> shown on their Orders screen before handing over the order.
        </p>

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-4 gap-2.5">
            {digits.map((d, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  refs.current[idx] = el;
                }}
                type="tel"
                inputMode="numeric"
                maxLength={4}
                value={d}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className="h-14 rounded-2xl border-2 border-slate-200 focus:border-emerald-600 bg-slate-50 focus:bg-white text-center text-xl font-black text-slate-900 focus:outline-none tabular-nums"
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={code.length !== 4 || loading}
            className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <CheckCircle className="w-4 h-4" />
            <span>{loading ? 'Verifying OTP...' : 'Verify & Complete Delivery'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default DeliveryOtpModal;
