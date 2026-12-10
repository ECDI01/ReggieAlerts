// Reggie colours: black, red (the red in the logo) and white only.
// The site can override the red/charcoal through app/config (see useBrand in auth.tsx).
export const colors = {
  charcoal: '#0B0B0B',
  charcoalSoft: '#1C1C1C',
  charcoalLine: '#333333',
  magenta: '#D50000', // Main red (named magenta for history).
  magentaDark: '#A80000',
  magentaTint: '#F2F2F2',
  accent: '#FF4D40', // Accent text on dark backgrounds (theme "light").
  white: '#FFFFFF',
  page: '#F4F4F4',
  line: '#E2E2E2',
  text: '#0B0B0B',
  muted: '#666666',
  danger: '#D50000',
  dangerTint: '#FFEBE9',
  ok: '#0B0B0B', // Success uses black, not green, to stay black, red and white.
  okTint: '#F2F2F2',
  warn: '#A80000',
  warnTint: '#FFF5F5',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
// Square corners everywhere (only number plates are rounded, and they set their own).
export const radius = { sm: 0, md: 0, lg: 0 };
export const font = { small: 13, body: 15, large: 17, title: 22, hero: 28 };

/**
 * Use the website's current theme (app/config colours: Reggie, Black red and
 * yellow, Christmas, Easter or New Year). Called once at start-up, before any
 * screen shows, so every screen picks up the new colours.
 */
export function applyTheme(c: any) {
  if (!c || typeof c !== 'object') return;
  const hex = (v: any) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : null);
  colors.magenta = hex(c.primary) ?? colors.magenta;
  colors.magentaDark = hex(c.pressed) ?? colors.magentaDark;
  colors.magentaTint = hex(c.tint) ?? colors.magentaTint;
  colors.charcoal = hex(c.dark) ?? colors.charcoal;
  colors.charcoalSoft = hex(c.dark2) ?? colors.charcoalSoft;
  colors.charcoalLine = hex(c.dark3) ?? colors.charcoalLine;
  colors.accent = hex(c.light) ?? colors.accent;
}
