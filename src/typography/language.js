/** «es_ES», «ES-es», « es » → «es-ES»; null si no es una etiqueta de idioma válida. */
export function normalizeLang(value) {
  const raw = String(value ?? '').split(/[,;]/)[0].trim().replace(/_/g, '-');
  if (!raw || /^(x-|und\b|mul\b|zxx\b)/i.test(raw)) return null;
  try { return Intl.getCanonicalLocales(raw)[0] ?? null; } catch { return null; }
}

/** Primer candidato válido: manual → página → idioma de reserva → navegador. */
export function resolveLang({ override, page = [], fallback, browser }) {
  const sources = [['override', [override]], ['page', page], ['fallback', [fallback]], ['browser', [browser]]];
  for (const [source, values] of sources) {
    for (const value of values) {
      const lang = normalizeLang(value);
      if (lang) return { lang, source };
    }
  }
  return { lang: 'en', source: 'default' };
}

export const baseLang = (lang) => normalizeLang(lang)?.split('-')[0] ?? null;
