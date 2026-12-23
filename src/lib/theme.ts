// Reggie Alerts 2.0 design tokens. Black, red and white only.
// Square corners everywhere. Only number plates are rounded.

export const C = {
  black: '#0B0B0B',
  black2: '#1A1A1A',
  black3: '#2C2C2C',
  red: '#D50000',
  redDark: '#A80000',
  redTint: '#FFF1F1',
  white: '#FFFFFF',
  page: '#F4F4F4',
  hover: '#ECECEC',
  line: '#E2E2E2',
  field: '#BDBDBD',
  text: '#0B0B0B',
  sub: '#5E5E5E',
  faint: '#8A8A8A',
};

export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };

export const F = {
  tiny: 11,
  small: 13,
  body: 15,
  large: 17,
  title: 22,
  hero: 30,
};

/** Heavy uppercase label used above sections (e.g. "COMING UP"). */
export const cap = {
  fontSize: F.tiny,
  fontWeight: '900' as const,
  letterSpacing: 1,
  color: C.sub,
  textTransform: 'uppercase' as const,
};
