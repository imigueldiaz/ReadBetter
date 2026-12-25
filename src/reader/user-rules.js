// Reglas por sitio que escribe el usuario: JSON con el mismo formato que extract/site-rules.js.
const SELECTORS = ['page', 'unwrap', 'remove'];

/** Devuelve las reglas o lanza un error que dice dónde está el fallo: un selector inválido rompería la extracción. */
export function parseRules(text, doc = globalThis.document) {
  const rules = text.trim() ? JSON.parse(text) : [];
  const check = (ok, where) => { if (!ok) throw new Error(where); };
  check(Array.isArray(rules), '[ … ]');
  const probe = doc.createElement('p');
  rules.forEach((rule, i) => {
    check(rule && typeof rule === 'object' && !Array.isArray(rule), `[${i}]`);
    for (const [key, value] of Object.entries(rule)) {
      const where = `[${i}].${key}`;
      if (key === 'hosts') {
        // Como location.hostname: en minúsculas, sin protocolo, puerto ni ruta.
        check(Array.isArray(value) && value.every((h) => typeof h === 'string' && /^[a-z\d_.-]+$/.test(h)), where);
      } else {
        check(SELECTORS.includes(key) && typeof value === 'string', where);
        try { probe.matches(value); } catch { check(false, `${where}: ${value}`); }
      }
    }
    check(rule.hosts?.length || rule.page, `[${i}].hosts`); // sin sitio ni marca no se aplicaría nunca
    check(rule.unwrap || rule.remove, `[${i}].remove`);
  });
  return rules;
}
