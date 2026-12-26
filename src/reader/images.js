// Decide qué imágenes se pueden ocultar sin dejar el texto cojo.

const BREAK = 'address, article, aside, blockquote, br, dd, details, div, dl, dt, figcaption, figure, footer, h1, h2, h3, h4, h5, h6, header, hr, li, main, nav, ol, p, pre, section, table, ul';

const squash = (el) => el.textContent.replace(/\s/g, '');

/** Sin más contenido que imágenes, vídeos y sus pies. */
const onlyImages = (el) => !el.querySelector('table, audio')
  && squash(el) === [...el.querySelectorAll('figcaption')].map(squash).join('');

const breaks = (node) => node.nodeType === 1 && node.matches(BREAK);

/** Con texto en su misma línea: la imagen es parte de la frase (una fórmula, un icono, un emoji). */
function inSentence(el) {
  if (breaks(el)) return false;
  for (const side of ['previousSibling', 'nextSibling']) {
    for (let node = el[side]; node && !breaks(node); node = node[side]) if (node.textContent.trim()) return true;
  }
  return false;
}

/**
 * Marca con la clase `image` lo que se oculta con el botón «Imágenes»: cada imagen o vídeo con su figura y su pie.
 * shortcut: un pie que la página no marque con <figcaption> se queda; para quitarlo haría falta una regla por sitio.
 */
export function markImages(root) {
  for (const media of root.querySelectorAll('img, video')) {
    let block = media;
    while (block.parentElement && block.parentElement !== root && !block.parentElement.matches('td, th') && onlyImages(block.parentElement)) block = block.parentElement;
    if (media.localName === 'video' || !inSentence(block)) block.classList.add('image');
  }
}

/** Quita lo marcado. Modifica `root`: para conservarlo, pásale una copia. */
export function removeImages(root) {
  for (const el of root.querySelectorAll('.image')) el.remove();
  return root;
}
