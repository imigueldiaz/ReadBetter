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
  // LaTeXML mete cada nota al pie en mitad de la frase: queda la llamada y la nota pasa al final del artículo.
  const footnotes = doc.createElement('section');
  for (const [i, note] of [...doc.querySelectorAll('span.ltx_note.ltx_role_footnote')].entries()) {
    const text = note.querySelector('.ltx_note_content');
    const mark = note.querySelector('.ltx_note_mark')?.textContent.trim();
    if (!text || !mark) continue;
    for (const extra of text.querySelectorAll(':scope > .ltx_note_mark, :scope > .ltx_tag_note')) extra.remove();
    const sup = doc.createElement('sup');
    const ref = doc.createElement('a');
    ref.href = `#ltx-footnote-${i + 1}`;
    ref.textContent = mark;
    sup.append(ref);
    const p = doc.createElement('p');
    p.id = `ltx-footnote-${i + 1}`;
    const number = doc.createElement('sup');
    number.textContent = mark;
    p.append(number, ' ', ...text.childNodes);
    footnotes.append(p);
    note.replaceWith(sup);
  }
  if (footnotes.firstChild) (doc.querySelector('.ltx_document') ?? doc.querySelector('article') ?? doc.body).append(footnotes);
  // Substack: Readability descarta las notas por llevar «foot» en la clase. Se dejan como párrafos, con la llamada en superíndice.
  for (const note of doc.querySelectorAll('div.footnote')) {
    const number = note.querySelector(':scope > a.footnote-number');
    const text = note.querySelector(':scope > .footnote-content');
    if (!number || !text) continue;
    const head = text.firstElementChild?.matches('p') ? text.firstElementChild : text;
    head.id = number.id;
    number.removeAttribute('id');
    number.removeAttribute('class');
    head.prepend(number, ' ');
    text.removeAttribute('class');
    note.replaceWith(...(head === text ? [text] : text.childNodes));
  }
  for (const ref of doc.querySelectorAll('a.footnote-anchor')) {
    const sup = doc.createElement('sup');
    ref.replaceWith(sup);
    sup.append(ref);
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
