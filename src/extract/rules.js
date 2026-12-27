globalThis.latexmlToTable = (doc, el) => {
  const tag = el.matches('.ltx_tabular') ? 'table' : el.matches('.ltx_tr') ? 'tr'
    : el.matches('.ltx_td') ? (el.matches('.ltx_th') ? 'th' : 'td')
    : ['thead', 'tbody', 'tfoot'].find((name) => el.matches(`.ltx_${name}`));
  if (!tag) return el;
  const out = doc.createElement(tag);
  if (el.id) out.id = el.id;
  for (const span of ['colspan', 'rowspan']) {
    const size = el.getAttribute(span) ?? el.className.match(new RegExp(`\\bltx_${span}_(\\d+)`))?.[1];
    if (size) out.setAttribute(span, size);
  }
  // Solo los <span> de la propia tabla: lo que hay dentro de una celda se mueve tal cual.
  const cell = tag === 'td' || tag === 'th';
  out.append(...[...el.childNodes].map((child) => (!cell && child.nodeType === 1 ? globalThis.latexmlToTable(doc, child) : child)));
  return out;
};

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
  // LaTeXML (arXiv en HTML, ar5iv) maqueta las tablas que van dentro de un párrafo con <span>: sin sus clases quedan en texto corrido.
  for (const tabular of doc.querySelectorAll('span.ltx_tabular')) {
    // La tabla ocupa el sitio de sus envoltorios vacíos, que no la admiten dentro (<span>, <p>).
    let block = tabular;
    while (block.parentElement?.matches('p, span') && block.parentElement.textContent.trim() === block.textContent.trim()) block = block.parentElement;
    block.replaceWith(globalThis.latexmlToTable(doc, tabular));
  }
  // Y marca con `ltx_guessed_headers` las que tienen cabecera: Readability lee «header» en la clase y las descarta.
  for (const tabular of doc.querySelectorAll('table.ltx_guessed_headers')) tabular.classList.remove('ltx_guessed_headers');
  // Una figura SVG incrustada con <object> (así las pone arXiv) se perdería: como imagen se conserva y no ejecuta nada.
  for (const object of doc.querySelectorAll('object[type="image/svg+xml"][data]')) {
    const img = doc.createElement('img');
    img.src = object.getAttribute('data');
    for (const name of ['id', 'width', 'height']) if (object.hasAttribute(name)) img.setAttribute(name, object.getAttribute(name));
    const alt = object.getAttribute('aria-label') ?? object.getAttribute('title');
    if (alt) img.alt = alt;
    object.replaceWith(img);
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
