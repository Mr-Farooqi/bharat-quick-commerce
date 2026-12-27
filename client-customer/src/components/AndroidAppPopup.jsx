import React, { useState, useEffect } from 'react';
import { useConfig } from '../context/ConfigContext';
import {
  isNativeOrStandaloneApp,
  isMobileWebBrowser,
  isIosBrowser,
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
  MoreVertical,
  Share,
} from 'lucide-react';

const SESSION_DISMISS_KEY = 'bb_pwa_shortcut_dismissed';

const AndroidAppPopup = () => {
  const { config } = useConfig();
  const showShortcutPrompt = config?.showAndroidDownloadPopup !== false;
  const [isOpen, setIsOpen] = useState(false);
  const [installState, setInstallState] = useState(() => getPwaInstallState());
  const [installOutcome, setInstallOutcome] = useState('idle'); // 'idle' | 'installing' | 'installed' | 'manual_guide'

  useEffect(() => {
    const unsub = subscribePwaInstallState((next) => {
      setInstallState(next);
      if (next.installed) {
        setInstallOutcome('installed');
      }
    });
    return unsub;
  }, []);

  // Auto-show lightweight Web App Shortcut prompt on mobile browsers (never locks browser or downloads APK)
  useEffect(() => {
    if (isNativeOrStandaloneApp() || !isMobileWebBrowser()) {
      setIsOpen(false);
      return;
    }
    if (!showShortcutPrompt) {
      setIsOpen(false);
      return;
    }
    try {
      if (sessionStorage.getItem(SESSION_DISMISS_KEY) === '1') return;
    } catch {}
    const timer = setTimeout(() => {
      setIsOpen(true);
    }, 900);
    return () => clearTimeout(timer);
  }, [showShortcutPrompt]);

  // Listen for explicit clicks from Footer / Profile "Download / Add to Home Screen" buttons
  useEffect(() => {
    const onOpenManualOrNative = async () => {
      if (isNativeOrStandaloneApp()) return;
      const result = await triggerBrowserHomeScreenInstall();
      if (result.usedNativePrompt && result.outcome === 'accepted') {
        setInstallOutcome('installed');
        setIsOpen(true);
        return;
      }
      if (!result.usedNativePrompt) {
        setInstallOutcome('manual_guide');
      } else {
        setInstallOutcome('idle');
      }
      setIsOpen(true);
    };
    window.addEventListener('bb-open-install-shortcut', onOpenManualOrNative);
    return () => window.removeEventListener('bb-open-install-shortcut', onOpenManualOrNative);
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
    if (result.usedNativePrompt) {
      if (result.outcome === 'accepted') {
        setInstallOutcome('installed');
      } else {
        setInstallOutcome('idle');
      }
      return;
    }
    // Browser did not expose native beforeinstallprompt (e.g. iOS Safari or already dismissed)
    setInstallOutcome('manual_guide');
  };

  if (!isOpen || isNativeOrStandaloneApp()) return null;

  const iosDevice = isIosBrowser();

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-shortcut-popup-title"
    >
      <div className="bg-white rounded-3xl w-full max-w-md p-5 sm:p-6 shadow-2xl border border-slate-200 relative overflow-hidden">
        {/* Close Button */}
        <button
          type="button"
          onClick={handleClosePopup}
          aria-label="Close popup"
          className="absolute right-4 top-4 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Top Header */}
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
              Browser shortcut • No APK download needed
            </p>
          </div>
        </div>

        {/* Highlights */}
        <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] font-bold text-slate-700">
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
            <Zap className="w-4 h-4 text-amber-500 shrink-0" />
            <span>1-Tap Fast Access</span>
          </div>
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Zero Storage / Safe</span>
          </div>
        </div>

        {/* Action States */}
        <div className="mt-5 space-y-2.5">
          {installOutcome === 'installed' || installState.installed ? (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-black text-emerald-950">
                  Home Screen Shortcut Added!
                </p>
                <p className="text-[11px] text-emerald-800 font-medium mt-0.5 leading-snug">
                  Ab aapke phone ki home screen par BharatBasket icon add ho gaya hai — seedhe wahan se open karein.
                </p>
              </div>
            </div>
          ) : installOutcome === 'manual_guide' ? (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 space-y-2">
              <p className="text-xs font-black text-amber-950">
                Browser se Home Screen Shortcut kaise add karein:
              </p>
              {iosDevice ? (
                <ol className="text-[11px] text-amber-900 font-semibold space-y-1.5 list-decimal list-inside">
                  <li className="flex items-center gap-1.5">
                    <span>1. Neeche browser ke</span>
                    <Share className="w-3.5 h-3.5 inline text-indigo-600" />
                    <strong>Share</strong>
                    <span>button par tap karein</span>
                  </li>
                  <li>
                    2. Neeche scroll karke <strong>&quot;Add to Home Screen&quot;</strong> par tap karein
                  </li>
                </ol>
              ) : (
                <ol className="text-[11px] text-amber-900 font-semibold space-y-1.5">
                  <li className="flex items-center gap-1 flex-wrap">
                    <span>1. Upar browser ke</span>
                    <MoreVertical className="w-3.5 h-3.5 inline text-slate-700" />
                    <strong>Menu (3 dots)</strong>
                    <span>par tap karein</span>
                  </li>
                  <li>
                    2. <strong>&quot;Add to Home screen&quot;</strong> ya <strong>&quot;Install app&quot;</strong> select karke <strong>Add</strong> par tap karein
                  </li>
                </ol>
              )}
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
                {installOutcome === 'installing'
                  ? 'Opening Browser Prompt...'
                  : installState.canPrompt
                    ? 'Add to Home Screen'
                    : 'Install Shortcut / Add to Home Screen'}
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
