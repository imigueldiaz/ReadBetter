// Aplica a una copia de la página las reglas de site-rules.js y las del usuario (`userRules`, las pone background.js).
// `globalThis` y no `const`: ambos archivos pueden inyectarse dos veces en la misma página.
globalThis.applySiteRules = (doc, host, rules = [...globalThis.siteRules, ...(globalThis.userRules ?? [])]) => {
  // Firefox y LibreWolf cambian un incrustado bloqueado (X, Instagram, TikTok…) por una caja en una sombra cerrada, que no se copia,
  // seguida del texto del incrustado bajo el rótulo «Contenido… bloqueado». Se deja solo ese texto, como cita.
  // No tiene clases ni id: se reconoce por el estilo que le pone SmartBlock.
  for (const box of doc.querySelectorAll('div:empty + div[style*="light-dark(rgb(248, 248, 248)"]')) {
    if (!box.lastElementChild) continue;
    const quote = doc.createElement('blockquote');
    quote.append(...box.lastElementChild.childNodes);
    box.parentElement.replaceWith(quote);
  }
  for (const { hosts = [], page, unwrap, remove, caption } of rules) {
    if (!hosts.some((h) => host === h || host.endsWith(`.${h}`)) && !(page && doc.querySelector(page))) continue;
    if (remove) for (const el of doc.querySelectorAll(remove)) el.remove();
    if (caption) for (const el of doc.querySelectorAll(caption)) {
      const figcaption = doc.createElement('figcaption');
      figcaption.append(...el.childNodes);
      el.replaceWith(figcaption);
    }
    if (unwrap) for (const el of doc.querySelectorAll(unwrap)) el.replaceWith(...el.childNodes);
  }
  return doc;
};
