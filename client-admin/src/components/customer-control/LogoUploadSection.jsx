import React, { useState } from 'react';
import { Upload, RotateCcw, Image as ImageIcon, Store, Smartphone, Info } from 'lucide-react';

function resizeLogoFile(file, onDone, onError) {
  if (!file || !file.type.startsWith('image/')) {
    onError?.('Please select a valid image file (PNG, JPG, WebP, SVG).');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const rawDataUrl = String(reader.result || '');
    if (file.type === 'image/svg+xml') {
      if (rawDataUrl.length > 500000) {
        onError?.('SVG file is too large. Please keep logo under 400 KB.');
        return;
      }
      onDone(rawDataUrl);
      return;
    }

    const img = new Image();
    img.onload = () => {
      const MAX_DIM = 512;
      let width = img.naturalWidth || img.width || 512;
      let height = img.naturalHeight || img.height || 512;
      if (width > MAX_DIM || height > MAX_DIM) {
        const scale = Math.min(MAX_DIM / width, MAX_DIM / height);
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      let outUrl = canvas.toDataURL('image/webp', 0.9);
      if (!outUrl.startsWith('data:image/webp') || outUrl.length > 450000) {
        outUrl = canvas.toDataURL('image/png');
      }
      if (outUrl.length > 550000) {
        outUrl = canvas.toDataURL('image/jpeg', 0.85);
      }
      onDone(outUrl);
    };
    img.onerror = () => onError?.('Could not read the selected image.');
    img.src = rawDataUrl;
  };
  reader.onerror = () => onError?.('Failed to read selected file.');
  reader.readAsDataURL(file);
}

const LogoSlotCard = ({
  title,
  subtitle,
  icon: Icon,
  accentClass,
  value,
  onChange,
  onError,
  previewLabel,
}) => {
  const [uploading, setUploading] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    resizeLogoFile(
      file,
      (dataUrl) => {
        setUploading(false);
        onChange(dataUrl);
      },
      (msg) => {
        setUploading(false);
        onError?.(msg);
      }
    );
  };

  const displaySrc = String(value || '').trim() || '/logo.webp';
  const isDataUrl = displaySrc.startsWith('data:');

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${accentClass}`}>
            <Icon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-black text-slate-900 truncate">{title}</h4>
            <p className="text-[11px] text-slate-500">{subtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onChange('/logo.webp')}
          className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-600 inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Default</span>
        </button>
      </div>

      {/* Live Preview + Upload Button */}
      <div className="flex items-center gap-4 bg-white p-3.5 rounded-2xl border border-slate-200/80">
        <img
          src={displaySrc}
          alt={title}
          className="w-16 h-16 rounded-2xl object-contain border border-slate-200 bg-slate-50 p-1 shrink-0 shadow-xs"
        />
        <div className="flex-1 min-w-0 space-y-2">
          <p className="text-[11px] font-extrabold text-slate-700 truncate">{previewLabel}</p>
          <div className="flex flex-wrap items-center gap-2">
            <label className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Processing...' : 'Upload New Logo'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
            {isDataUrl && (
              <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black">
                Uploaded Image Ready
              </span>
            )}
          </div>
        </div>
      </div>

      <div>
        <label className="text-[11px] font-bold text-slate-600 block mb-1">
          Or Paste Logo URL
        </label>
        <input
          type="text"
          value={isDataUrl ? '' : value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={isDataUrl ? 'Uploaded custom image active (paste URL to replace)' : '/logo.webp or https://...'}
          className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
        />
      </div>
    </div>
  );
};

const LogoUploadSection = ({ config, updateField, onError }) => {
  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <ImageIcon className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900">
              Customer &amp; Seller App Logos / Icons
            </h3>
            <p className="text-xs text-slate-500">
              Upload new logos or paste image URLs, then click Save &amp; Sync Live.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <LogoSlotCard
          title="Customer App & Web Logo"
          subtitle="Updates Header, Login, Cart Drawer, Popups & Browser Favicon"
          icon={Smartphone}
          accentClass="bg-emerald-100 text-emerald-700"
          value={config.logoUrl}
          onChange={(val) => updateField('logoUrl', val)}
          onError={onError}
          previewLabel={`${config.brandPrefix || 'Bharat'}${config.brandSuffix || 'Basket'} Customer`}
        />

        <LogoSlotCard
          title="Seller App & Web Logo"
          subtitle="Updates Seller Sidebar, Login Screen, APK Popup & Browser Favicon"
          icon={Store}
          accentClass="bg-amber-100 text-amber-800"
          value={config.sellerLogoUrl}
          onChange={(val) => updateField('sellerLogoUrl', val)}
          onError={onError}
          previewLabel="BharatBasket Merchant Partner"
        />
      </div>

      <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 flex items-start gap-2 text-[11px] text-sky-900 font-semibold">
        <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
        <span>
          Uploaded logos update live across Customer &amp; Seller apps, headers, login screens, PWA home-screen installs, browser favicons, notifications, and Android Recents icons immediately. To also bake the uploaded logo into the compiled Android APK launcher icon (<code>ic_launcher</code>), run <code>scripts/sync-app-icons.ps1</code> after saving.
        </span>
      </div>
    </div>
  );
};

export default LogoUploadSection;
