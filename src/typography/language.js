/** «es_ES», «ES-es», « es » → «es-ES»; null si no es una etiqueta de idioma válida. */
export function normalizeLang(value) {
  const raw = String(value ?? '').split(/[,;]/)[0].trim().replace(/_/g, '-');
  if (!raw || /^(x-|und\b|mul\b|zxx\b)/i.test(raw)) return null;
  try { return Intl.getCanonicalLocales(raw)[0] ?? null; } catch { return null; }
}

/** Primer candidato válido: manual → recordado para el sitio → página → idioma de reserva → navegador. */
export function resolveLang({ override, site, page = [], fallback, browser }) {
  const sources = [['override', [override]], ['site', [site]], ['page', page], ['fallback', [fallback]], ['browser', [browser]]];
  for (const [source, values] of sources) {
    for (const value of values) {
      const lang = normalizeLang(value);
      if (lang) return { lang, source };
    }
  }
  return { lang: 'en', source: 'default' };
}

// Códigos que designan la misma lengua a efectos de comparación.
const SAME = { nb: 'no', nn: 'no', iw: 'he', in: 'id' };

/**
 * Idioma que conviene proponer si el texto no parece estar en el que se le supone; si no, null.
 * `detection` es el resultado de i18n.detectLanguage. Exigente a propósito: un aviso falso molesta más que uno perdido.
 */
export function suggestLang(current, detection) {
  const top = [...(detection?.languages ?? [])].sort((a, b) => b.percentage - a.percentage)[0];
  if (!detection?.isReliable || !top || top.percentage < 85) return null;
  const lang = normalizeLang(top.language);
  const key = (l) => SAME[baseLang(l)] ?? baseLang(l);
  return lang && key(lang) !== key(current) ? lang : null;
}

export const baseLang = (lang) => normalizeLang(lang)?.split('-')[0] ?? null;
