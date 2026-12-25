// Colores de cada tema. test/themes.test.js exige contraste AA (4,5:1) en texto, secundario y enlaces.
export const THEMES = {
  paper: { scheme: 'light', bg: '#fbfaf7', fg: '#22211f', muted: '#66625b', link: '#1d5a96', line: '#dedad1' },
  sepia: { scheme: 'light', bg: '#f4ecd8', fg: '#43352a', muted: '#6f5c4b', link: '#8a3f14', line: '#dccfb2' },
  mist: { scheme: 'light', bg: '#e6eaed', fg: '#263038', muted: '#53616b', link: '#1b5682', line: '#c8d0d6' },
  sage: { scheme: 'light', bg: '#e4ecdf', fg: '#24301f', muted: '#4f5f48', link: '#1f5f4a', line: '#c6d3be' },
  solarized: { scheme: 'light', bg: '#fdf6e3', fg: '#4a5f67', muted: '#5f7078', link: '#1f6da3', line: '#e6dfc9' },
  // Los mismos claros con el fondo apagado, para pantallas brillantes o poca luz.
  paperMatte: { scheme: 'light', bg: '#dcd9d1', fg: '#22211f', muted: '#54514b', link: '#174a7c', line: '#bfbbb0' },
  sepiaMatte: { scheme: 'light', bg: '#d8cbb0', fg: '#3a2d23', muted: '#594838', link: '#6f3110', line: '#bbab8a' },
  mistMatte: { scheme: 'light', bg: '#c8cfd4', fg: '#222b32', muted: '#434f58', link: '#154668', line: '#a8b2b9' },
  sageMatte: { scheme: 'light', bg: '#c4cfbd', fg: '#202b1c', muted: '#404e3a', link: '#184c3b', line: '#a4b29b' },
  solarizedMatte: { scheme: 'light', bg: '#ddd5bd', fg: '#2f4148', muted: '#4a5a61', link: '#1a527b', line: '#c0b698' },
  slate: { scheme: 'dark', bg: '#23272e', fg: '#d5d9e0', muted: '#9ba3b0', link: '#8ab8ea', line: '#3a404a' },
  nord: { scheme: 'dark', bg: '#2e3440', fg: '#e0e5ee', muted: '#a9b4c6', link: '#8fc7d6', line: '#465064' },
  ember: { scheme: 'dark', bg: '#282320', fg: '#e6d8c3', muted: '#b3a28c', link: '#e8a765', line: '#453c35' },
  night: { scheme: 'dark', bg: '#000000', fg: '#b8b8b8', muted: '#8a8a8a', link: '#7fa8d6', line: '#2a2a2a' },
};

export function themeColors(settings, prefersDark) {
  if (settings.theme === 'custom') {
    const { customBg: bg, customFg: fg, customLink: link } = settings;
    const mix = (amount) => `color-mix(in srgb, ${fg} ${amount}%, ${bg})`;
    return { scheme: luminance(bg) < 0.2 ? 'dark' : 'light', bg, fg, link, muted: mix(75), line: mix(20) };
  }
  return THEMES[settings.theme] ?? THEMES[prefersDark ? 'slate' : 'paper'];
}

export function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export const FONTS = {
  literata: { label: 'Literata', stack: "'Literata Variable', serif" },
  source: { label: 'Source Serif 4', stack: "'Source Serif 4 Variable', serif" },
  garamond: { label: 'EB Garamond', stack: "'EB Garamond Variable', serif" },
  inter: { label: 'Inter', stack: "'Inter Variable', sans-serif" },
  atkinson: { label: 'Atkinson Hyperlegible Next', stack: "'Atkinson Hyperlegible Next Variable', sans-serif" },
  dyslexic: { label: 'OpenDyslexic', stack: "'OpenDyslexic', sans-serif" },
  systemSerif: { label: null, stack: 'serif' },
  systemSans: { label: null, stack: 'system-ui, sans-serif' },
};
