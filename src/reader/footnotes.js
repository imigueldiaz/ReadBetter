// Notas al pie: la llamada enseña su nota en un emergente, desde el que se puede copiar.

// Qué texto tiene una llamada: con corchetes o símbolo basta; un número o una letra sueltos necesitan además ir como superíndice o cita.
const SYMBOL = /^(\[.{1,5}\]|[*†‡§¶]{1,3})$/;
const PLAIN = /^(\d{1,3}|[a-z]|(nota|note)\s*\d{1,3})$/i;
// Texto de un enlace de vuelta a la llamada: «↩︎», «^», «a», «[1]»…
const BACK = /^[\s[\]^↑↩⤴\uFE0E]*([\d]{1,3}|[a-z*†‡§¶])?[\s[\]\uFE0E]*$/i;
const HEADINGS = 'h1, h2, h3, h4, h5, h6';

const isRef = (a) => {
  const text = a.textContent.trim();
  if (a.getAttribute('role') === 'doc-noteref' || SYMBOL.test(text)) return true;
  if (!PLAIN.test(text)) return false;
  if (a.closest('sup, cite') || a.querySelector('sup')) return true;
  return /\[[\d\s,;–-]*$/.test(a.previousSibling?.textContent ?? ''); // [1, 2] con los corchetes fuera del enlace
};

/** El bloque que forma la nota a la que apunta `target`, o null si no es una nota (una figura, un apartado…). */
function noteBlock(target, content) {
  if (target.closest(`table, figure, math, ${HEADINGS}`)) return null;
  const term = target.closest('dt');
  if (term) return term.nextElementSibling?.matches('dd') ? term.nextElementSibling : null;
  const block = target.closest('li, p, dd, aside, [role=doc-footnote]')
    ?? (target.textContent.trim() ? target : target.parentElement);
  return block === content || block.querySelector(HEADINGS) || block.textContent.length > 3000 ? null : block;
}

/** Copia de la nota para enseñarla fuera del texto: sin identificadores ni enlaces de vuelta, y con su signo delante. */
function noteBody(block, label, targetOf) {
  const doc = block.ownerDocument;
  const copy = block.cloneNode(true);
  const copies = copy.querySelectorAll('a[href^="#"]');
  block.querySelectorAll('a[href^="#"]').forEach((a, i) => {
    const target = targetOf(a);
    if (target && a.compareDocumentPosition(target) & 2 /* antes */ && BACK.test(a.textContent)) copies[i].remove();
  });
  for (const el of copy.querySelectorAll('.copy-tools')) el.remove();
  for (const el of [...copy.querySelectorAll('sup, span')].reverse()) {
    if (!el.textContent.trim() && !el.querySelector('img, video, math')) el.replaceWith(...el.childNodes);
  }
  for (const el of copy.querySelectorAll('[id], [name]')) { el.removeAttribute('id'); el.removeAttribute('name'); }

  const box = doc.createElement('div');
  box.append(...copy.childNodes);
  const walker = doc.createTreeWalker(box, 4 /* texto */);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    node.data = node.data.replace(/^[\s^↑↩\uFE0E]+/, ''); // el «^ » que queda en las de Wikipedia
    if (node.data) break;
  }
  const bare = label.replace(/^[[(]|[\])]$/g, '');
  const escaped = bare.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!new RegExp(`^[[(]?${escaped}(?![\\p{L}\\p{N}])`, 'u').test(box.textContent)) {
    const mark = doc.createElement('b');
    mark.className = 'note-mark';
    mark.textContent = `${bare} `;
    (box.firstElementChild?.tagName === 'P' ? box.firstElementChild : box).prepend(mark);
  }
  return box;
}

/** Las llamadas a nota de `content`, en orden, con la copia de su nota (la misma para las que la repiten). */
export function findNotes(content) {
  const ids = new Map();
  for (const el of content.querySelectorAll('[id], [name]')) {
    for (const key of [el.getAttribute('name'), el.id]) if (key) ids.set(key, el);
  }
  const targetOf = (a) => {
    const key = a.getAttribute('href').slice(1);
    if (ids.has(key)) return ids.get(key);
    try { return ids.get(decodeURIComponent(key)); } catch { return undefined; }
  };

  const bodies = new Map();
  const notes = [];
  for (const link of content.querySelectorAll('a[href^="#"]')) {
    if (!isRef(link)) continue;
    const target = targetOf(link);
    // La nota va después de su llamada: así no se toman por llamadas los enlaces de vuelta.
    if (!target || !(link.compareDocumentPosition(target) & 4 /* después */)) continue;
    const block = noteBlock(target, content);
    if (!block || block.contains(link)) continue;
    if (!bodies.has(block)) bodies.set(block, noteBody(block, link.textContent.trim(), targetOf));
    notes.push({ link, body: bodies.get(block) });
  }
  return notes;
}

/**
 * Prepara el emergente. Los oyentes se ponen una vez; la función devuelta, tras cada pintado del texto.
 * `popup` va fuera del artículo: ni se corrige ni se exporta. `write(texto, html)` copia al portapapeles.
 */
export function setupFootnotes({ main, content, popup, labels, write }) {
  const root = document.documentElement;
  // Anchos máximos que se prueban, del más cómodo de leer al de toda la ventana.
  const WIDTHS = ['28em', '40em', '56em', '100vw'];
  let notes = new Map(); // llamada → copia de su nota
  let active = null; // llamada con el emergente abierto
  let timer;
  let pointer = 'mouse';
  let returning = false; // el foco vuelve a la llamada al cerrar: no reabrir

  const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
  const refOf = (node) => {
    const link = node.closest?.('a');
    return link && notes.has(link) ? link : null;
  };
  const controls = () => popup.querySelectorAll('a[href], button');

  function hide() {
    clearTimeout(timer);
    if (!active) return;
    active.removeAttribute('aria-describedby');
    active = null;
    popup.hidePopover();
  }

  function backTo(link) {
    returning = true;
    link.focus({ preventScroll: true });
    returning = false;
  }

  // Sin barras: el ancho crece hasta que la nota cabe junto a la llamada; si ni así, usa toda la altura de la ventana
  // y, como último recurso, reduce la letra sin bajar de 13 px.
  // shortcut: en un móvil, una nota de más de unas 2300 letras no cabe ni a 13 px y se desplaza; si ocurre a menudo, abrirla a pantalla completa.
  function fit() {
    popup.style.fontSize = '';
    const ref = active.getBoundingClientRect();
    const beside = Math.max(ref.top, innerHeight - ref.bottom) - 20;
    for (const room of [beside, innerHeight - 24]) {
      for (const width of WIDTHS) {
        popup.style.maxWidth = `min(${width}, 100vw - 24px)`;
        if (popup.scrollHeight + 2 <= room && popup.scrollWidth <= popup.clientWidth) return;
      }
    }
    for (let size = parseFloat(getComputedStyle(popup).fontSize) - 1; size >= 13; size--) {
      popup.style.fontSize = `${size}px`;
      if (popup.scrollHeight + 2 <= innerHeight - 24) return;
    }
  }

  function place() {
    const ref = active.getBoundingClientRect();
    if (ref.bottom < 0 || ref.top > innerHeight) return hide();
    const { offsetWidth: width, offsetHeight: height } = popup;
    const top = ref.bottom + height + 20 <= innerHeight ? ref.bottom + 8 : ref.top - height - 8;
    popup.style.left = `${Math.max(12, Math.min(ref.left + (ref.width - width) / 2, root.clientWidth - width - 12))}px`;
    popup.style.top = `${Math.max(12, Math.min(top, innerHeight - height - 12))}px`;
  }

  const refit = () => { if (active) { fit(); place(); } };

  async function copy(button) {
    const text = popup.querySelector('.note-text');
    const mark = text.querySelector('.note-mark')?.textContent.trim() ?? ''; // el signo añadido no es parte de la nota
    const clean = text.cloneNode(true);
    clean.querySelector('.note-mark')?.remove();
    if (main.classList.contains('no-images')) for (const image of clean.querySelectorAll('.image')) image.remove();
    for (const a of clean.querySelectorAll('a[href^="#"]')) a.replaceWith(...a.childNodes);
    try {
      await write(text.innerText.trim().slice(mark.length).trim(), clean.innerHTML);
      button.textContent = labels.copied;
    } catch (error) {
      console.warn('ReadBetter: no se pudo copiar', error);
      button.textContent = labels.failed;
    }
  }

  function show(link) {
    clearTimeout(timer);
    if (active === link || !notes.has(link)) return;
    hide();
    const text = notes.get(link).cloneNode(true);
    text.className = 'note-text';
    const go = document.createElement('a');
    go.href = link.getAttribute('href');
    go.textContent = labels.go;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = labels.copy;
    button.addEventListener('click', () => copy(button));
    const actions = document.createElement('div');
    actions.className = 'note-actions';
    actions.append(button, go);
    popup.lang = main.lang;
    popup.dir = main.dir;
    popup.replaceChildren(text, actions);
    popup.showPopover();
    popup.scrollTop = 0;
    active = link;
    link.setAttribute('aria-describedby', popup.id);
    fit();
    place();
  }

  content.addEventListener('pointerover', (event) => {
    const link = event.pointerType === 'mouse' && refOf(event.target);
    if (link) later(() => show(link), 150);
  });
  content.addEventListener('pointerout', (event) => {
    if (event.pointerType === 'mouse' && refOf(event.target)) later(hide, 200);
  });
  content.addEventListener('focusin', (event) => {
    const link = refOf(event.target);
    if (!returning && link?.matches(':focus-visible')) show(link);
  });
  content.addEventListener('focusout', (event) => {
    if (refOf(event.target) && !popup.contains(event.relatedTarget)) later(hide, 200);
  });
  content.addEventListener('pointerdown', (event) => { pointer = event.pointerType; });
  // Con el dedo no hay «pasar por encima»: el toque abre la nota. Con ratón o teclado, el enlace salta a ella como siempre.
  content.addEventListener('click', (event) => {
    const link = refOf(event.target);
    if (!link) return;
    if (pointer === 'mouse' || !event.detail) return hide();
    event.preventDefault();
    if (active === link) hide();
    else show(link);
  });
  // El emergente está al final del documento: el tabulador entra desde la llamada y vuelve a ella.
  content.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab' || event.shiftKey || !active || event.target !== active) return;
    event.preventDefault();
    controls()[0].focus();
  });
  popup.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const all = [...controls()];
    if (event.shiftKey && event.target === all[0]) {
      event.preventDefault();
      backTo(active);
    } else if (!event.shiftKey && event.target === all.at(-1)) {
      backTo(active); // y el tabulador sigue desde la llamada
      hide();
    }
  });
  popup.addEventListener('pointerenter', () => clearTimeout(timer));
  // Con un botón pulsado se está seleccionando texto: no cerrar aunque el puntero se salga.
  popup.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse' && !event.buttons && !popup.matches(':focus-within')) later(hide, 200);
  });
  popup.addEventListener('click', (event) => { if (event.target.closest('a')) hide(); });
  popup.addEventListener('load', refit, true); // las imágenes de la nota llegan después de medirla
  document.addEventListener('pointerdown', (event) => {
    if (!popup.contains(event.target) && !refOf(event.target)) hide();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !active) return;
    const link = active;
    if (popup.contains(document.activeElement)) backTo(link);
    hide();
  });
  addEventListener('scroll', () => { if (active) place(); }, { passive: true });
  addEventListener('resize', refit);

  return () => {
    hide();
    notes = new Map(findNotes(content).map(({ link, body }) => [link, body]));
  };
}
