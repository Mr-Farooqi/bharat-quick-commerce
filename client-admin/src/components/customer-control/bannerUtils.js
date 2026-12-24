export const DEFAULT_SKY_SCHEDULE = {
  morningStart: '05:00',
  afternoonStart: '12:00',
  eveningStart: '17:00',
  nightStart: '20:00',
};

export const SKY_SLOTS = [
  {
    key: 'morningStart',
    themeKey: 'morning',
    label: '🌅 Morning (Yellow)',
    dot: 'bg-yellow-400',
    cardBg: 'bg-yellow-50/70 border-yellow-200',
  },
  {
    key: 'afternoonStart',
    themeKey: 'afternoon',
    label: '☀️ Afternoon (Orange)',
    dot: 'bg-orange-600',
    cardBg: 'bg-orange-50/70 border-orange-200',
  },
  {
    key: 'eveningStart',
    themeKey: 'evening',
    label: '🌇 Evening (Light Orange)',
    dot: 'bg-orange-300',
    cardBg: 'bg-amber-50/60 border-orange-200/80',
  },
  {
    key: 'nightStart',
    themeKey: 'night',
    label: '🌙 Night (Gray)',
    dot: 'bg-slate-700',
    cardBg: 'bg-slate-100/80 border-slate-300',
  },
];

export const SKY_VISUALS = {
  mint: {
    label: 'BharatBasket Mint (Default Mockup)',
    gradient: 'linear-gradient(180deg, #E3F9E7 0%, #EFFCF2 65%, #F8FAF7 100%)',
    text: 'text-slate-950',
  },
  morning: {
    label: 'Morning Sky',
    gradient: 'linear-gradient(180deg, #EAB308 0%, #FACC15 55%, #FEF08A 100%)',
    text: 'text-slate-950',
  },
  afternoon: {
    label: 'Afternoon Sky',
    gradient: 'linear-gradient(180deg, #C2410C 0%, #EA580C 55%, #FB923C 100%)',
    text: 'text-white',
  },
  evening: {
    label: 'Evening Sunset',
    gradient: 'linear-gradient(180deg, #FB923C 0%, #FDBA74 55%, #FFEDD5 100%)',
    text: 'text-slate-950',
  },
  night: {
    label: 'Night Sky',
    gradient: 'linear-gradient(180deg, #10141c 0%, #232833 55%, #525965 100%)',
    text: 'text-white',
  },
};

export const BANNER_THEMES = [
  { id: 'amber', label: 'Amber Gold', preview: 'from-amber-400 via-yellow-400 to-amber-300 text-slate-950', c1: '#fbbf24', c2: '#fcd34d', darkText: true },
  { id: 'emerald', label: 'Emerald', preview: 'from-emerald-500 via-emerald-600 to-teal-600 text-white', c1: '#059669', c2: '#14b8a6', darkText: false },
  { id: 'indigo', label: 'Indigo', preview: 'from-indigo-600 via-violet-600 to-purple-600 text-white', c1: '#4f46e5', c2: '#9333ea', darkText: false },
  { id: 'rose', label: 'Berry Rose', preview: 'from-rose-500 via-pink-500 to-orange-400 text-white', c1: '#f43f5e', c2: '#fb923c', darkText: false },
  { id: 'dark', label: 'Midnight', preview: 'from-slate-900 via-slate-800 to-slate-950 text-white', c1: '#0f172a', c2: '#1e293b', darkText: false },
];

export const PALETTE_SWATCHES = [
  { hex: '#063B1A', end: '#18863C', name: 'Hero Emerald' },
  { hex: '#FDF4E7', end: '#FDE9D1', name: 'Warm Cream' },
  { hex: '#ef4444', end: '#f97316', name: 'Red Flame' },
  { hex: '#f97316', end: '#facc15', name: 'Sunset Orange' },
  { hex: '#f59e0b', end: '#fde047', name: 'Golden Yellow' },
  { hex: '#16a34a', end: '#4ade80', name: 'Fresh Green' },
  { hex: '#0c831f', end: '#15803d', name: 'Bharat Green' },
  { hex: '#0d9488', end: '#2dd4bf', name: 'Ocean Teal' },
  { hex: '#2563eb', end: '#38bdf8', name: 'Sky Blue' },
  { hex: '#7c3aed', end: '#ec4899', name: 'Vibrant Violet' },
  { hex: '#db2777', end: '#fb7185', name: 'Hot Pink' },
  { hex: '#1e293b', end: '#475569', name: 'Slate Charcoal' },
  { hex: '#000000', end: '#18181b', name: 'Jet Black' },
  { hex: '#ffffff', end: '#f1f5f9', name: 'Clean White' },
];

export const ANNOUNCEMENT_COLORS = [
  { hex: '#064e3b', label: 'Emerald Dark' },
  { hex: '#0f172a', label: 'Slate Midnight' },
  { hex: '#b45309', label: 'Warm Amber' },
  { hex: '#be123c', label: 'Crimson Alert' },
  { hex: '#4338ca', label: 'Indigo' },
];

function timeToMinutes(hhmm) {
  const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(hhmm || '').trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
}

function format12Hour(totalMins) {
  const minsInDay = ((totalMins % 1440) + 1440) % 1440;
  const h24 = Math.floor(minsInDay / 60);
  const mm = String(minsInDay % 60).padStart(2, '0');
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${mm} ${period}`;
}

export function computeSkyRanges(schedule) {
  const merged = { ...DEFAULT_SKY_SCHEDULE, ...(schedule || {}) };
  const sorted = SKY_SLOTS.map((slot) => ({
    ...slot,
    startMins: timeToMinutes(merged[slot.key]),
  })).sort((a, b) => a.startMins - b.startMins);

  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  let activeKey = sorted[sorted.length - 1].themeKey;
  for (const s of sorted) {
    if (nowMins >= s.startMins) activeKey = s.themeKey;
  }

  const rangeMap = {};
  for (let i = 0; i < sorted.length; i += 1) {
    const curr = sorted[i];
    const next = sorted[(i + 1) % sorted.length];
    const endMins = next.startMins - 1;
    rangeMap[curr.key] = `${format12Hour(curr.startMins)} – ${format12Hour(endMins)}`;
  }

  return { rangeMap, activeKey };
}

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 251, g: 191, b: 36 };
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function getBannerPresentation(banner) {
  const opacityPct = Math.min(100, Math.max(0, Number(banner?.bgOpacity ?? 100)));
  const alpha = opacityPct / 100;

  let c1;
  let c2;
  let presetDarkText = true;

  if (banner?.theme === 'custom') {
    c1 = /^#[0-9a-fA-F]{6}$/.test(banner.customBgColor || '') ? banner.customBgColor : '#7c3aed';
    c2 = /^#[0-9a-fA-F]{6}$/.test(banner.customBgColorEnd || '') ? banner.customBgColorEnd : c1;
  } else {
    const preset = BANNER_THEMES.find((t) => t.id === banner?.theme) || BANNER_THEMES[0];
    c1 = preset.c1;
    c2 = preset.c2;
    presetDarkText = preset.darkText;
  }

  const rgb1 = hexToRgb(c1);
  const rgb2 = hexToRgb(c2);
  const background = `linear-gradient(135deg, rgba(${rgb1.r}, ${rgb1.g}, ${rgb1.b}, ${alpha}), rgba(${rgb2.r}, ${rgb2.g}, ${rgb2.b}, ${alpha}))`;

  let useDarkText;
  if (banner?.customTextColor === 'dark') {
    useDarkText = true;
  } else if (banner?.customTextColor === 'light') {
    useDarkText = false;
  } else if (banner?.theme !== 'custom' && opacityPct >= 65) {
    useDarkText = presetDarkText;
  } else {
    const midR = ((rgb1.r + rgb2.r) / 2) * alpha + 244 * (1 - alpha);
    const midG = ((rgb1.g + rgb2.g) / 2) * alpha + 246 * (1 - alpha);
    const midB = ((rgb1.b + rgb2.b) / 2) * alpha + 251 * (1 - alpha);
    const luminance = (0.299 * midR + 0.587 * midG + 0.114 * midB) / 255;
    useDarkText = luminance > 0.6;
  }

  return {
    style: { background },
    useDarkText,
    textClass: useDarkText ? 'text-slate-950' : 'text-white',
    subtitleClass: useDarkText ? 'text-slate-800/90' : 'text-white/90',
  };
}
