// Colores de cada tema. test/themes.test.js exige contraste AA (4,5:1) en texto, secundario y enlaces.
// GitHub usa estos mismos colores en sus variantes para daltonismo: solo cambian los de estado y diff.
const githubLight = { scheme: 'light', bg: '#ffffff', fg: '#1f2328', muted: '#59636e', link: '#0969da', line: '#d1d9e0' };
const githubDark = { scheme: 'dark', bg: '#0d1117', fg: '#f0f6fc', muted: '#9198a1', link: '#4493f8', line: '#3d444d' };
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
  // GitHub (Primer 11.10.1).
  githubLight,
  githubLightColorblind: githubLight,
  githubLightTritanopia: githubLight,
  githubLightContrast: { scheme: 'light', bg: '#ffffff', fg: '#010409', muted: '#454c54', link: '#023b95', line: '#454c54' },
  githubDark,
  githubDarkColorblind: githubDark,
  githubDarkTritanopia: githubDark,
  githubDimmed: { scheme: 'dark', bg: '#212830', fg: '#d1d7e0', muted: '#9198a1', link: '#539bf5', line: '#3d444d' }, // el enlace oficial no llega a AA
  githubDarkContrast: { scheme: 'dark', bg: '#010409', fg: '#ffffff', muted: '#b7bdc8', link: '#74b9ff', line: '#b7bdc8' },
  // Inspirados en temas de editor; donde el original no llega a AA, el color está ajustado.
  oneLight: { scheme: 'light', bg: '#fafafa', fg: '#383a42', muted: '#696c77', link: '#2f64d6', line: '#dbdbdc' },
  gruvboxLight: { scheme: 'light', bg: '#fbf1c7', fg: '#3c3836', muted: '#665c54', link: '#076678', line: '#d5c4a1' },
  latte: { scheme: 'light', bg: '#eff1f5', fg: '#4c4f69', muted: '#5c5f77', link: '#1a59d6', line: '#ccd0da' },
  darcula: { scheme: 'dark', bg: '#2b2b2b', fg: '#a9b7c6', muted: '#969696', link: '#589df6', line: '#4b4b4b' },
  dracula: { scheme: 'dark', bg: '#282a36', fg: '#f8f8f2', muted: '#a4abc9', link: '#bd93f9', line: '#44475a' },
  monokai: { scheme: 'dark', bg: '#272822', fg: '#f8f8f2', muted: '#a59f85', link: '#66d9ef', line: '#49483e' },
  oneDark: { scheme: 'dark', bg: '#282c34', fg: '#abb2bf', muted: '#939aa8', link: '#61afef', line: '#3e4451' },
  gruvboxDark: { scheme: 'dark', bg: '#282828', fg: '#ebdbb2', muted: '#a89984', link: '#83a598', line: '#504945' },
  tokyoNight: { scheme: 'dark', bg: '#1a1b26', fg: '#c0caf5', muted: '#9aa5ce', link: '#7aa2f7', line: '#3b4261' },
  mocha: { scheme: 'dark', bg: '#1e1e2e', fg: '#cdd6f4', muted: '#a6adc8', link: '#89b4fa', line: '#45475a' },
  solarizedDark: { scheme: 'dark', bg: '#002b36', fg: '#a7b4b4', muted: '#8a9c9e', link: '#3d9fe0', line: '#0f4552' },
};

// Lo que se ve con «auto» (o con un tema desconocido) depende del sistema.
const shownTheme = (theme, prefersDark) => (THEMES[theme] ? theme : prefersDark ? 'slate' : 'paper');

/**
 * Ajustes que cambian al pasar a «a medida»: se parte de los colores del tema que se estaba viendo.
 * Si es el mismo del que ya se partió, se conservan los retoques: compararlos con el original no los borra.
 */
export function customStart(settings, prefersDark) {
  if (settings.theme === 'custom') return {};
  const customBase = shownTheme(settings.theme, prefersDark);
  if (customBase === settings.customBase) return {};
  const { bg, fg, link } = THEMES[customBase];
  return { customBase, customBg: bg, customFg: fg, customLink: link };
}

export function themeColors(settings, prefersDark) {
  if (settings.theme === 'custom') {
    const { customBg: bg, customFg: fg, customLink: link } = settings;
    const mix = (amount) => `color-mix(in srgb, ${fg} ${amount}%, ${bg})`;
    const linkBg = settings.customLinkFill ? settings.customLinkBg : 'transparent';
    return { scheme: luminance(bg) < 0.2 ? 'dark' : 'light', bg, fg, link, muted: mix(75), line: mix(20), linkBg, underline: settings.customUnderline };
  }
  return THEMES[shownTheme(settings.theme, prefersDark)];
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
