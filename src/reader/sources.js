// Fuentes que cita el artículo: enlaces y DOI agrupados por dominio y exportables a BibTeX o RIS, y el índice
// de Price de su bibliografía. Módulo puro: solo lee el DOM ya saneado, no hace ninguna petición.
import { articleLinks } from './links.js';
import { doiUrl, isoDate, localDate, tex } from './citation.js';

// Título del apartado, con o sin numeración. «Fuentes» queda fuera: suele ser otra cosa.
const HEADING = /^(?:(?:\d+|[ivxlc]+)[.)]?\s+)?(?:references(?: and notes)?|bibliography|works cited|literature(?: cited)?|referencias(?: bibliográficas)?|bibliografía|obras citadas|références(?: bibliographiques)?|bibliographie|literatur(?:verzeichnis)?|bibliografia|riferimenti(?: bibliografici)?|referências(?: bibliográficas)?|referències)\s*:?$/i;

const clean = (s) => s.replace(/\s+/g, ' ').trim();

/** Los elementos que son cada referencia: las entradas de lista del apartado o, si no hay, sus párrafos. */
export function bibliography(content) {
  const items = [];
  const paragraphs = [];
  let level = 0; // nivel del encabezado de la bibliografía en la que estamos; 0 = fuera
  for (const el of content.querySelectorAll('h1, h2, h3, h4, h5, h6, li, dd, p')) {
    if (/^H\d$/.test(el.tagName)) {
      const n = Number(el.tagName[1]);
      if (!level || n <= level) level = HEADING.test(clean(el.textContent)) ? n : 0;
    } else if (level && clean(el.textContent) && !el.parentElement.closest('li')) {
      // shortcut: si hay notas y bibliografía en el mismo apartado, una obra puede contar dos veces.
      (el.tagName === 'LI' ? items : paragraphs).push(el);
    }
  }
  return items.length ? items : paragraphs;
}

/** El año de publicación que da una referencia, o null. No sirven las fechas de consulta, las páginas ni los DOI. */
export function referenceYear(reference, maxYear = Infinity) {
  const text = reference
    .replace(/(?:https?:\/\/|www\.)\S+|\b10\.\d{4,9}\/\S+|\barxiv:\s*\S+/gi, ' ')
    .replace(/\b(?:retrieved|accessed|archived|cited|consulté|consultado|recuperado|archivado|abgerufen|archiviert|consultato|acessado|consulta)[^;)\]]{0,40}?\d{4}(?:-\d\d-\d\d)?/gi, ' ')
    .replace(/\b(\d{4})-\d\d-\d\d\b/g, '$1')
    .replace(/\bpp?\.\s*\d+(?:\s*[–—-]\s*\d+)?/gi, ' ')
    .replace(/(?<=[\d)]):\s*\d+(?:\s*[–—-]\s*\d+)?/g, ' ')
    .replace(/\b\d+\s*[–—-]\s*\d+\b/g, ' ');
  const years = (s) => [...s.matchAll(/(?<![\p{L}\d.,])(1[5-9]\d\d|20\d\d)[a-z]?(?![\p{L}\d])/gu)]
    .map((m) => Number(m[1]))
    .filter((y) => y <= maxYear);
  // El año entre paréntesis es el de la obra (APA); si no hay, suele ir al final.
  const inParens = years((text.match(/\([^()]*\)/g) ?? []).join(' '));
  return inParens[0] ?? years(text).at(-1) ?? null;
}

/** Índice de Price: porcentaje de las referencias con año que tienen cinco años o menos en `baseYear`. */
export function priceIndex(references, baseYear) {
  const years = references.map((r) => referenceYear(r, baseYear + 1)).filter(Boolean);
  const recent = years.filter((y) => baseYear - y <= 5).length;
  return {
    total: references.length,
    dated: years.length,
    recent,
    percent: years.length ? Math.round((100 * recent) / years.length) : null,
  };
}

const DOI = /10\.\d{4,9}\/[^\s"'<>]+/g;

// La puntuación que sigue a un DOI en una frase no es parte de él; un paréntesis con pareja, sí.
function trimDoi(doi) {
  let out = doi;
  let before;
  do {
    before = out;
    out = out.replace(/[.,;:\]}»”]+$/, '');
    if (out.endsWith(')') && out.split('(').length < out.split(')').length) out = out.slice(0, -1);
  } while (out !== before);
  return out;
}

// El DOI de un enlace: el de la dirección si es de doi.org, o el texto si el texto es un DOI.
function linkDoi({ url, text }) {
  const { hostname, pathname } = new URL(url);
  if (/^(?:dx\.)?doi\.org$/.test(hostname)) {
    let path = pathname.slice(1);
    try { path = decodeURIComponent(path); } catch { /* un % suelto: se deja como está */ }
    if (path.startsWith('10.')) return trimDoi(path);
  }
  const written = /^(?:doi:\s*)?(10\.\d{4,9}\/\S+)$/i.exec(text)?.[1];
  return written ? trimDoi(written) : '';
}

/**
 * { url, host, text, doi, ref, year } de cada enlace y DOI del artículo, sin repetir. `ref` es la referencia de la
 * bibliografía en la que aparece. `ownDoi` es el del propio artículo, que no cuenta como fuente.
 */
export function articleSources(content, baseUrl, ownDoi = '') {
  const entries = bibliography(content);
  const own = ownDoi.match(DOI)?.[0].toLowerCase();
  const sources = new Map();
  const hostOf = (url) => new URL(url).hostname.replace(/^www\./, '');
  const site = baseUrl ? hostOf(baseUrl) : '';

  const add = (url, doi, text, ref = '') => {
    if (doi && doi.toLowerCase() === own) return;
    // Los enlaces al propio sitio (los internos de una wiki, «artículos relacionados») no son fuentes; un DOI sí.
    if (!doi && hostOf(url) === site) return;
    // Los «Google Scholar» que algunas revistas ponen tras cada referencia son búsquedas, no fuentes citadas.
    if (/^https?:\/\/scholar\.google\.[a-z.]+\/scholar(?:_lookup)?\?/.test(url)) return;
    const key = doi ? doi.toLowerCase() : url;
    const known = sources.get(key);
    if (known?.ref || (known && !ref)) return;
    // Dentro de una referencia, un texto corto («PDF», «the original») no es un título.
    const titled = text && text.split(' ').length > 2 && !/^(?:https?:|www\.|doi:)|10\.\d{4,9}\//i.test(text);
    const address = doi ? doiUrl(doi) : url;
    sources.set(key, {
      url: address,
      host: hostOf(address),
      text: ref ? (titled ? text : ref) : text || doi,
      doi,
      ref,
      year: referenceYear(ref),
    });
  };

  const refs = new Map(); // dirección → texto de la referencia que la contiene
  for (const entry of entries) {
    for (const { url } of articleLinks(entry, baseUrl)) if (!refs.has(url)) refs.set(url, clean(entry.textContent));
  }
  for (const link of articleLinks(content, baseUrl)) add(link.url, linkDoi(link), link.text, refs.get(link.url));

  // Los DOI escritos sin enlace.
  const walker = content.ownerDocument.createTreeWalker(content, 4 /* NodeFilter.SHOW_TEXT */);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const found = node.data.match(DOI);
    if (!found || node.parentElement.closest('a[href]')) continue;
    const entry = entries.find((e) => e.contains(node));
    for (const doi of found.map(trimDoi)) add('', doi, '', entry ? clean(entry.textContent) : '');
  }
  return [...sources.values()];
}

/** [dominio, fuentes] de más a menos citado; a igualdad, en el orden del texto. */
export function groupByHost(sources) {
  const groups = new Map();
  for (const source of sources) {
    if (!groups.has(source.host)) groups.set(source.host, []);
    groups.get(source.host).push(source);
  }
  return [...groups].sort(([, a], [, b]) => b.length - a.length);
}

// `savedAt` es cuando se consultó el artículo; con él se fecha la consulta de sus fuentes.
export function toBibtex(sources, savedAt) {
  const urldate = isoDate(localDate(savedAt));
  const braces = (s) => s.replace(/\{/g, '%7B').replace(/\}/g, '%7D');
  return sources.map(({ url, host, text, doi, ref, year }, i) => {
    const fields = {
      title: `{${tex(clean(text))}}`,
      year,
      doi: doi.replace(/[\\{}]/g, ''),
      url: braces(url),
      note: ref && ref !== text && tex(clean(ref)),
      urldate,
    };
    const body = Object.entries(fields).filter(([, v]) => v).map(([k, v]) => `  ${k} = {${v}}`).join(',\n');
    return `@${doi ? 'misc' : 'online'}{${host.replace(/[^a-z0-9]/gi, '')}${year ?? ''}_${i + 1},\n${body}\n}\n`;
  }).join('\n');
}

export function toRis(sources, savedAt) {
  const accessed = isoDate(localDate(savedAt)).replaceAll('-', '/');
  return sources.map(({ url, text, doi, ref, year }) => [
    ['TY', doi ? 'GEN' : 'ELEC'],
    ['TI', text],
    ['PY', year],
    ['DO', doi],
    ['UR', url],
    ['N1', ref !== text && ref],
    ['Y2', accessed],
  ]
    // En una sola línea: un salto de la página abriría un campo falso.
    .filter(([, value]) => value).map(([tag, value]) => `${tag}  - ${clean(String(value))}`)
    .concat('ER  - ', '').join('\r\n')).join('\r\n');
}
