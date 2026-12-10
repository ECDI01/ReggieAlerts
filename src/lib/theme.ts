// Reggie colours: charcoal, red (the red in the logo), white.
// The site can override the red/charcoal through app/config (see useBrand in auth.tsx).
export const colors = {
  charcoal: '#26272B',
  charcoalSoft: '#34363B',
  charcoalLine: '#4A4D54',
  magenta: '#D50000', // Main red (named magenta for history).
  magentaDark: '#A80000',
  magentaTint: '#FFEBE9',
  accent: '#FF6B5E', // Accent text on dark backgrounds (theme "light").
  white: '#FFFFFF',
  page: '#F4F4F6',
  line: '#E2E2E7',
  text: '#1F1F23',
  muted: '#6B6B76',
  danger: '#C62828',
  dangerTint: '#FDECEC',
  ok: '#1E7B4A',
  okTint: '#E6F4EC',
  warn: '#A15C00',
  warnTint: '#FFF4E0',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 6, md: 10, lg: 14 };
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
