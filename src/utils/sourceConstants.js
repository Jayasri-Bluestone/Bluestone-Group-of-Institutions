export const STATIC_SOURCES = [
  'Meta',
  'Google',
  'Walk in',
  'Website',
  'Referral',
  'Cold Call',
  'WhatsApp',
  'Instagram',
  'Campus Visit',
  'Bulk Import',
  'Mobile App'
];

export const getCanonicalStaticSource = (val) => {
  if (!val) return '';
  const trimmed = String(val).trim().toLowerCase();
  const match = STATIC_SOURCES.find(s => s.toLowerCase() === trimmed);
  return match || '';
};

export const isStaticSource = (val) => {
  return Boolean(getCanonicalStaticSource(val));
};

