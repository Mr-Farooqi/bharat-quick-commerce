import React, { useState, useEffect } from 'react';
import { useConfig } from '../context/ConfigContext';
import {
  isNativeOrStandaloneApp,
  isMobileWebBrowser,
  getPwaInstallState,
  subscribePwaInstallState,
  triggerBrowserHomeScreenInstall,
} from '../utils/pwaInstall';
import {
  Smartphone,
  CheckCircle2,
  X,
  Zap,
  ShieldCheck,
  PlusSquare,
} from 'lucide-react';

const SESSION_DISMISS_KEY = 'bb_pwa_shortcut_dismissed';

const AndroidAppPopup = () => {
  const { config } = useConfig();
  const showShortcutPrompt = config?.showAndroidDownloadPopup !== false;
  const [isOpen, setIsOpen] = useState(false);
  const [installState, setInstallState] = useState(() => getPwaInstallState());
  const [installOutcome, setInstallOutcome] = useState('idle'); // 'idle' | 'installing' | 'installed'

  useEffect(() => {
    const unsub = subscribePwaInstallState((next) => {
      setInstallState(next);
      if (next.installed) {
        setInstallOutcome('installed');
      }
      // As soon as browser makes native prompt ready on mobile web, show popup if enabled and not dismissed
      if (
        next.canPrompt &&
        !next.installed &&
        showShortcutPrompt &&
        !isNativeOrStandaloneApp() &&
        isMobileWebBrowser()
      ) {
        try {
          if (sessionStorage.getItem(SESSION_DISMISS_KEY) !== '1') {
            setIsOpen(true);
          }
        } catch {}
      }
    });
    return unsub;
  }, [showShortcutPrompt]);

  // Auto-show only when native beforeinstallprompt is available (or briefly after load on supported browsers)
  useEffect(() => {
    if (isNativeOrStandaloneApp() || !isMobileWebBrowser() || !showShortcutPrompt) {
      setIsOpen(false);
      return;
    }
    try {
      if (sessionStorage.getItem(SESSION_DISMISS_KEY) === '1') return;
    } catch {}

    if (getPwaInstallState().canPrompt) {
      const timer = setTimeout(() => setIsOpen(true), 700);
      return () => clearTimeout(timer);
    }
  }, [showShortcutPrompt]);

  // Handle explicit button clicks from Footer / Profile when prompt wasn't already handled synchronously
  useEffect(() => {
    const onOpenShortcut = async () => {
      if (isNativeOrStandaloneApp()) return;
      const result = await triggerBrowserHomeScreenInstall();
      if (result.outcome === 'accepted') {
        setInstallOutcome('installed');
        setIsOpen(true);
      } else if (result.outcome === 'opened_chrome' || result.outcome === 'shared') {
        setIsOpen(false);
      } else {
        setIsOpen(false);
      }
    };
    const onDone = () => {
      setInstallOutcome('installed');
      setIsOpen(true);
    };
    window.addEventListener('bb-open-install-shortcut', onOpenShortcut);
    window.addEventListener('bb-install-shortcut-done', onDone);
    return () => {
      window.removeEventListener('bb-open-install-shortcut', onOpenShortcut);
      window.removeEventListener('bb-install-shortcut-done', onDone);
    };
  }, []);

  const handleClosePopup = () => {
    try {
      sessionStorage.setItem(SESSION_DISMISS_KEY, '1');
    } catch {}
    setIsOpen(false);
  };

  const handleAddShortcutClick = async () => {
    setInstallOutcome('installing');
    const result = await triggerBrowserHomeScreenInstall();
    if (result.outcome === 'accepted') {
      setInstallOutcome('installed');
      return;
    }
    if (result.outcome === 'opened_chrome' || result.outcome === 'shared') {
      setInstallOutcome('idle');
      setIsOpen(false);
      return;
    }
    setInstallOutcome('idle');
    handleClosePopup();
  };

  if (!isOpen || isNativeOrStandaloneApp()) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-shortcut-popup-title"
    >
      <div className="bg-white rounded-3xl w-full max-w-md p-5 sm:p-6 shadow-2xl border border-slate-200 relative overflow-hidden">
        <button
          type="button"
          onClick={handleClosePopup}
          aria-label="Close popup"
          className="absolute right-4 top-4 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3.5 pr-8">
          <div className="relative shrink-0">
            <img
              src={config?.logoUrl || '/logo.webp'}
              alt="BharatBasket Shortcut"
              className="w-14 h-14 rounded-2xl object-contain shadow-md shadow-emerald-500/20 border border-emerald-200 bg-white"
            />
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#16A34A] text-white flex items-center justify-center shadow-xs border-2 border-white">
              <Smartphone className="w-2.5 h-2.5" />
            </span>
          </div>

          <div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-wider">
              <PlusSquare className="w-2.5 h-2.5 text-emerald-700" />
              <span>Instant Web Shortcut</span>
            </span>
            <h3
              id="pwa-shortcut-popup-title"
              className="text-lg font-black text-slate-900 tracking-tight mt-0.5 leading-snug"
            >
              Add BharatBasket to Home Screen
            </h3>
            <p className="text-[11px] text-slate-500 font-semibold">
              1-tap browser shortcut • No APK download needed
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] font-bold text-slate-700">
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
            <Zap className="w-4 h-4 text-amber-500 shrink-0" />
            <span>1-Tap Fast Access</span>
          </div>
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Direct Browser Add</span>
          </div>
        </div>

        <div className="mt-5 space-y-2.5">
          {installOutcome === 'installed' || installState.installed ? (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-black text-emerald-950">
                  Added to Home Screen!
                </p>
                <p className="text-[11px] text-emerald-800 font-medium mt-0.5 leading-snug">
                  BharatBasket shortcut aapke phone ki home screen par add ho gaya hai.
                </p>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={installOutcome === 'installing'}
              onClick={handleAddShortcutClick}
              className="w-full py-3.5 px-4 rounded-2xl bg-[#0c831f] hover:bg-[#0a701a] active:scale-[0.98] text-white font-black text-sm shadow-lg shadow-emerald-700/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <PlusSquare className="w-4 h-4 stroke-[2.5]" />
              <span>
                {installOutcome === 'installing' ? 'Adding Shortcut...' : 'Add to Home Screen'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleClosePopup}
            className="w-full py-2.5 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Continue in Browser
          </button>
        </div>
      </div>
    </div>
  );
};

export default AndroidAppPopup;
