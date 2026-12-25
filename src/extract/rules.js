// Aplica las reglas de site-rules.js a una copia de la página.
// `globalThis` y no `const`: ambos archivos pueden inyectarse dos veces en la misma página.
globalThis.applySiteRules = (doc, host, rules = globalThis.siteRules) => {
  for (const { hosts = [], page, unwrap, remove } of rules) {
    if (!hosts.some((h) => host === h || host.endsWith(`.${h}`)) && !(page && doc.querySelector(page))) continue;
    if (remove) for (const el of doc.querySelectorAll(remove)) el.remove();
    if (unwrap) for (const el of doc.querySelectorAll(unwrap)) el.replaceWith(...el.childNodes);
  }
  return doc;
};
