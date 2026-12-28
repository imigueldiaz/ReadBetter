// Convierte el HTML (no fiable) extraído de la página en un fragmento seguro.
import DOMPurify from '../vendor/purify.js';
import { unwrapEquations } from './equations.js';
import { markImages } from './images.js';

const ID_PREFIX = 'user-content-'; // el que añade SANITIZE_NAMED_PROPS

export function safeFragment(html, { embedLabel, baseUrl }) {
  const doc = new DOMParser().parseFromString(html, 'text/html'); // inerte: no ejecuta ni descarga nada

  for (const frame of doc.querySelectorAll('iframe, embed, object')) {
    const src = frame.getAttribute('src') ?? frame.getAttribute('data') ?? '';
    let url = null;
    try { if (src) url = new URL(src, baseUrl); } catch { /* dirección mal formada: se descarta */ }
    if (!/^https?:$/.test(url?.protocol)) { frame.remove(); continue; }
    const link = doc.createElement('a');
    link.href = url.href;
    link.textContent = `${embedLabel} (${url.hostname})`;
    const p = doc.createElement('p');
    p.append(link);
    frame.replaceWith(p);
  }

  // La fuente TeX de una fórmula: el saneado quita la etiqueta, pero dejaría su texto a la vista.
  for (const note of doc.querySelectorAll('annotation, annotation-xml')) note.remove();

  const fragment = DOMPurify.sanitize(doc.body, {
    USE_PROFILES: { html: true, mathMl: true },
    ADD_ATTR: ['alttext'], // la fórmula en TeX, para exportarla
    FORBID_TAGS: ['style', 'form', 'input', 'button', 'select', 'textarea', 'dialog'],
    FORBID_ATTR: ['style', 'class', 'align', 'bgcolor', 'color', 'face', 'width', 'height', 'popover', 'autoplay'],
    ALLOW_DATA_ATTR: false,
    SANITIZE_NAMED_PROPS: true,
    RETURN_DOM_FRAGMENT: true,
  });

  // Un enlace con la dirección entera a un punto del propio artículo (las notas de Substack) se queda en el lector.
  const ids = new Set([...fragment.querySelectorAll('[id]')].map((el) => el.id));
  const page = baseUrl?.split('#')[0];
  for (const a of fragment.querySelectorAll('a[href]')) {
    let href = a.getAttribute('href');
    const [address, hash] = href.split('#');
    if (hash && address === page && ids.has(`${ID_PREFIX}${hash}`)) href = `#${hash}`;
    if (href.startsWith('#')) a.setAttribute('href', `#${ID_PREFIX}${href.slice(1)}`);
    else a.rel = 'noreferrer';
  }
  for (const img of fragment.querySelectorAll('img')) {
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
  }
  // Un párrafo con solo imágenes se separa como una figura; con texto, pueden ser emojis o iconos.
  for (const p of fragment.querySelectorAll('p:has(img, video)')) if (!p.textContent.trim()) p.className = 'media';
  // Una línea de asteriscos o puntos es un cambio de sección: como texto, con sangría, parece una errata.
  for (const p of fragment.querySelectorAll('p')) {
    if (/^(?:(?:[*∗•·]\s*){3,}|⁂)$/.test(p.textContent.trim()) && !p.querySelector('img, a, [id]')) p.replaceWith(document.createElement('hr'));
  }
  unwrapEquations(fragment);
  markImages(fragment);
  return fragment;
}
