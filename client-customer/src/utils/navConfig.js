export const DEFAULT_BOTTOM_NAV_ITEMS = [
  {
    id: 'home',
    label: 'Home',
    visible: true,
    status: 'active',
    badgeText: '',
    statusTitle: '',
    statusMessage: '',
  },
  {
    id: 'categories',
    label: 'Categories',
    visible: true,
    status: 'active',
    badgeText: '',
    statusTitle: '',
    statusMessage: '',
  },
  {
    id: 'orders',
    label: 'Order Again',
    visible: true,
    status: 'active',
    badgeText: '',
    statusTitle: '',
    statusMessage: '',
  },
  {
    id: 'specialStore',
    label: 'SpecialStore',
    visible: true,
    status: 'active',
    badgeText: '',
    statusTitle: '',
    statusMessage: '',
  },
  {
    id: 'support',
    label: 'Customer Support',
    visible: true,
    status: 'active',
    badgeText: '',
    statusTitle: '',
    statusMessage: '',
  },
];

export function resolveBottomNavMap(config) {
  const incoming = Array.isArray(config?.bottomNavItems) ? config.bottomNavItems : [];
  const map = {};
  for (const def of DEFAULT_BOTTOM_NAV_ITEMS) {
    const match = incoming.find((item) => item && item.id === def.id) || {};
    map[def.id] = {
      id: def.id,
      label: String(match.label || '').trim() || def.label,
      visible: match.visible !== false,
      status: ['active', 'coming_soon', 'maintenance'].includes(match.status) ? match.status : 'active',
      badgeText: String(match.badgeText || '').trim(),
      statusTitle: String(match.statusTitle || '').trim(),
      statusMessage: String(match.statusMessage || '').trim(),
    };
  }
  return map;
}

export function buildNavNoticePayload(item) {
  if (!item || item.status === 'active') return null;
  const isMaintenance = item.status === 'maintenance';
  return {
    id: item.id,
    label: item.label,
    status: item.status,
    title:
      item.statusTitle ||
      (isMaintenance ? `${item.label} Under Maintenance` : `${item.label} Coming Soon!`),
    message:
      item.statusMessage ||
      (isMaintenance
        ? `${item.label} is temporarily paused while we make improvements. Please check back in a few minutes!`
        : `We are preparing something exciting for ${item.label}. Stay tuned, launching very soon!`),
  };
}
