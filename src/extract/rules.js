// Aplica a una copia de la página las reglas de site-rules.js y las del usuario (`userRules`, las pone background.js).
// `globalThis` y no `const`: ambos archivos pueden inyectarse dos veces en la misma página.
globalThis.applySiteRules = (doc, host, rules = [...globalThis.siteRules, ...(globalThis.userRules ?? [])]) => {
  for (const { hosts = [], page, unwrap, remove } of rules) {
    if (!hosts.some((h) => host === h || host.endsWith(`.${h}`)) && !(page && doc.querySelector(page))) continue;
    if (remove) for (const el of doc.querySelectorAll(remove)) el.remove();
    if (unwrap) for (const el of doc.querySelectorAll(unwrap)) el.replaceWith(...el.childNodes);
  }
  return doc;
};
