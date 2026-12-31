// Genera la referencia bibliográfica del artículo. Módulo puro: no conoce el DOM.
// Una cita es una lista de fragmentos: texto, o { i: texto } si va en cursiva.
import { baseLang } from '../typography/language.js';

export const CITATION_STYLES = { apa: 'APA 7', mla: 'MLA 9', chicago: 'Chicago', iso690: 'ISO 690', bibtex: 'BibTeX' };

// ── Autoría ─────────────────────────────────────────────────────────────
// Se maneja como texto editable «Apellidos, Nombre; Apellidos, Nombre». Sin coma, es una entidad.

const PARTICLE = /^(?:de|del|da|das|do|dos|di|du|van|von|der|den|la|le)$/;
const TWO_SURNAMES = new Set(['es', 'ca', 'gl', 'eu']);
// Segundos nombres habituales: «José Luis Pérez» tiene un apellido; «Gabriel García Márquez», dos.
const SECOND_NAMES = new Set('alberto alfonso ana andrés ángel ángeles antonio beatriz belén carlos carmen cristina daniel david eduardo elena enrique ernesto eugenia felipe fernando francisco gabriel ignacio isabel jaime javier jesús jorge josé juan julia luis luisa luz manuel mar maría mercedes miguel pablo pedro pilar rafael ramón ricardo roberto rosa teresa victoria'.split(' '));
const words = (s) => s.split(/\s+/).filter(Boolean);

function invert(name, lang) {
  const parts = words(name);
  if (parts.length < 2) return name;
  let cut = parts.findIndex((w, i) => i > 0 && PARTICLE.test(w));
  if (cut === -1 && parts.at(-2) === 'y') cut = Math.max(1, parts.length - 3); // Ortega y Gasset
  if (cut === -1) {
    const two = TWO_SURNAMES.has(baseLang(lang)) && (parts.length > 3 || (parts.length === 3 && !SECOND_NAMES.has(parts[1].toLowerCase())))
    && !/^\p{L}\.$/u.test(parts.at(-2)); // «Silvia R. Pontevedra»: una inicial no es un apellido
    cut = parts.length - (two ? 2 : 1);
  }
  return `${parts.slice(cut).join(' ')}, ${parts.slice(0, cut).join(' ')}`;
}

// Fechas de nacimiento y muerte de los catálogos: «Hobbes, Thomas, 1588-1679», «(1947-)», «, 751? BCE-651? BCE».
const LIFESPAN = /\s*[,(]\s*\d{3,4}\??(?: BCE?)?\s*[-–—]\s*(?:\d{3,4}\??(?: BCE?)?)?\s*\)?(?=\s*(?:[;,|&]|$)|\s+(?:and|und|et|y|e)\s)/g;

// Títulos, sufijos y cargos que siguen a un nombre tras una coma: no son otra persona.
const CREDENTIAL = /^(?:ph\.? ?d|m\.? ?d|m\.? ?sc|mph|mba|rn|jr|sr|ii|iii|iv)\.?$|\b(?:editora?|redactora?|reporter|reportera|writer|correspondent|corresponsal|periodista|chief|jef[ea])$/i;

/** Propone la autoría a partir de la firma de la página. Es una heurística: el usuario puede corregirla. */
export function guessAuthors(byline, { siteName, lang } = {}) {
  const clean = String(byline ?? '').replace(/\s+/g, ' ').trim().replace(/^(?:por|by|par)[: ]\s*/i, '').replace(LIFESPAN, '');
  if (!clean || /^https?:/i.test(clean)) return '';
  const names = clean.split(/\s*[;|&]\s*|\s+(?:and|und|et)\s+/).flatMap((chunk) => {
    const byComma = chunk.split(/\s*,\s*/).filter((p, i) => p && !(i && CREDENTIAL.test(p)));
    // «García, Ana» ya viene invertido; «Ana García, Luis Pérez» son dos personas.
    if (byComma.length === 2 && byComma.some((p) => words(p).length === 1)) return [{ done: byComma.join(', ') }];
    return byComma.flatMap((part) => {
      // «Ana García y Luis Pérez» se separa; «José Ortega y Gasset», no.
      const [, a, b] = part.match(/^(\S+ .+?) [ye] (\S+ .+)$/) ?? [];
      return a ? [a, b] : [part];
    });
  });
  return names.map((n) => n.done ?? (siteName && ` ${n} `.toLowerCase().includes(` ${siteName.toLowerCase()} `) ? n : invert(n, lang))).join('; ');
}

const ENTITY = /(?<!\p{L})(?:collaboration|consortium|group|society|organi[sz]ation|university|institute|consorcio|grupo|sociedad|universidad|instituto)(?!\p{L})/iu;

/** Autoría propuesta para el artículo: la de los metadatos académicos o, si no hay, la de la firma. */
export function articleAuthors({ academic, byline, siteName }, lang) {
  if (!academic?.authors) return guessAuthors(byline, { siteName, lang });
  // Aquí cada nombre es una sola autoría: si trae coma, ya viene como «Apellidos, Nombre».
  return academic.authors.map((n) => n.replaceAll(';', ',')).map((n) => (n.includes(',') || ENTITY.test(n) ? n : invert(n, lang))).join('; ');
}

export const parseAuthors = (text) => String(text ?? '').split(';').map((s) => s.trim()).filter(Boolean).map((s) => {
  const [family, ...given] = s.split(',').map((p) => p.trim());
  return { family, given: given.join(' ').trim() };
});

const initials = (given) => words(given).map((w) => w.split('-').filter(Boolean).map((p) => `${[...p][0].toUpperCase()}.`).join('-')).join(' ');
const inverted = (a) => (a.given ? `${a.family}, ${a.given}` : a.family);
export const natural = (a) => (a.given ? `${a.given} ${a.family}` : a.family);

// ── Fechas ──────────────────────────────────────────────────────────────

// shortcut: meses en letra solo en inglés y en español; las tres primeras letras bastan para distinguirlos.
const MONTHS = { jan: 1, ene: 1, feb: 2, mar: 3, apr: 4, abr: 4, may: 5, jun: 6, jul: 7, aug: 8, ago: 8, sep: 9, oct: 10, nov: 11, dec: 12, dic: 12 };
const WORDED = /^(?:(?<m1>\p{L}+)\.? (?<d1>\d{1,2}), (?<y1>\d{4})|(?<d2>\d{1,2}) (?<m2>\p{L}+)\.? (?<y2>\d{4})|(?<y3>\d{4}) (?<m3>\p{L}+)\.? (?<d3>\d{1,2}))$/u;

/** Toma la fecha tal como la escribe la página, sin pasarla por la zona horaria. */
export function parseDate(value) {
  let text = String(value ?? '').trim();
  // Con el mes en letra pasa antes a cifras. PLOS escribe «2005 Aug 30» o, según el navegador, «26 dic 2014».
  const g = text.match(WORDED)?.groups;
  const month = g && MONTHS[(g.m1 ?? g.m2 ?? g.m3).slice(0, 3).toLowerCase()];
  if (month) text = `${g.y1 ?? g.y2 ?? g.y3}-${month}-${g.d1 ?? g.d2 ?? g.d3}`;
  const [, y, , m, d] = text.match(/^(\d{4})(?:([-/])(\d{1,2})(?:\2(\d{1,2}))?)?(?!\d)/) ?? [];
  if (!y || Number(m ?? 1) < 1 || Number(m ?? 1) > 12 || Number(d ?? 1) < 1 || Number(d ?? 1) > 31) return null;
  return { y, m: m ? Number(m) : null, d: d ? Number(d) : null };
}
export const localDate = (ms) => {
  const now = new Date(ms);
  return { y: String(now.getFullYear()), m: now.getMonth() + 1, d: now.getDate() };
};
export const isoDate = ({ y, m, d }) => [y, m, d].filter(Boolean).map((n) => String(n).padStart(2, '0')).join('-');

const L10N = {
  es: {
    months: 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' '),
    short: 'ene. feb. mar. abr. mayo jun. jul. ago. sept. oct. nov. dic.'.split(' '),
    noDate: 's. f.', quote: ['«', '»'], and: ' y ', etal: 'et al.',
    apaDate: (d, month) => [d.d, month].filter(Boolean).join(' de '),
    longDate: (d, month) => [d.d, month, d.y].filter(Boolean).join(' de '),
    number: 'núm.', accessed: 'Consultado el ', online: 'en línea', viewed: 'consulta: ', available: 'Disponible en: ',
  },
  en: {
    months: 'January February March April May June July August September October November December'.split(' '),
    short: 'Jan. Feb. Mar. Apr. May June July Aug. Sept. Oct. Nov. Dec.'.split(' '),
    noDate: 'n.d.', quote: ['“', '”'], and: ', and ', etal: 'et al.',
    apaDate: (d, month) => [month, d.d].filter(Boolean).join(' '),
    longDate: (d, month) => (d.d ? `${month} ${d.d}, ${d.y}` : [month, d.y].filter(Boolean).join(' ')),
    number: 'no.', accessed: 'Accessed ', online: 'online', viewed: 'viewed ', available: 'Available from: ',
  },
};

// ── Utilidades ──────────────────────────────────────────────────────────

/** Quita el ancla y los parámetros de seguimiento, que no identifican el artículo. */
export function cleanUrl(value) {
  const url = new URL(value);
  url.hash = '';
  const tracking = [...url.searchParams.keys()].filter((k) => /^(?:utm_.*|fbclid|gclid|dclid|msclkid|igshid|mc_cid|mc_eid)$/i.test(k));
  for (const key of tracking) url.searchParams.delete(key);
  return url.href;
}

const endsSentence = (s) => /[.?!…][»”"’)]?$/.test(s);
const stop = (s) => (endsSentence(s) ? '' : '.');
const joinAll = (names, and) => (names.length < 3 ? names.join(and) : `${names.slice(0, -1).join(', ')}${and}${names.at(-1)}`);

export const doiUrl = (doi) => `https://doi.org/${encodeURI(doi).replaceAll('#', '%23').replaceAll('?', '%3F')}`;
export const tex = (s) => s.replace(/[\\{}]/g, '').replace(/[&%$#_]/g, '\\$&')
  .replaceAll('^', '\\textasciicircum{}').replaceAll('~', '\\textasciitilde{}');
// Una llave suelta en una dirección descuadraría el .bib.
export const braces = (s) => s.replace(/\{/g, '%7B').replace(/\}/g, '%7D');
const pageRange = ({ firstPage, lastPage }, dash = '–') => (firstPage && lastPage && lastPage !== firstPage ? `${firstPage}${dash}${lastPage}` : firstPage);
const volumeNumber = ({ volume, issue }, l) => [volume && `vol. ${volume}`, issue && `${l.number} ${issue}`].filter(Boolean);
const pageLocator = (a) => (a.firstPage ? [`${pageRange(a) === a.firstPage ? 'p.' : 'pp.'} ${pageRange(a)}`] : []);

// ── Estilos ─────────────────────────────────────────────────────────────
// `a` son los metadatos académicos. Con revista, es ella la que va en cursiva; con DOI, este identifica el artículo.

const styles = {
  apa({ authors, title, site, date, url, a }, l) {
    const names = authors.map((a) => (a.given ? `${a.family}, ${initials(a.given)}` : a.family));
    // APA 7: con más de veinte, los diecinueve primeros y el último.
    const who = names.length > 20
      ? `${names.slice(0, 19).join(', ')}, . . . ${names.at(-1)}`
      : joinAll(names, l === L10N.es ? ' y ' : ', & ');
    const when = date ? [date.y, l.apaDate(date, l.months[date.m - 1])].filter(Boolean).join(', ') : l.noDate;
    const link = a.doi ? doiUrl(a.doi) : url;
    if (a.journal) {
      const year = `(${date?.y ?? l.noDate}).`;
      const head = who ? `${who}${stop(who)} ${year} ${title}${stop(title)} ` : `${title}${stop(title)} ${year} `;
      const issue = a.issue ? `(${a.issue})` : '';
      const volume = a.volume ? [', ', { i: a.volume }, issue] : [issue && `, ${issue}`];
      const pages = a.firstPage ? `, ${pageRange(a)}` : '';
      return [head, { i: a.journal }, ...volume, `${pages}. ${link}`].filter(Boolean);
    }
    const publisher = site && site !== who ? `${site}${stop(site)} ` : '';
    return who
      ? [`${who}${stop(who)} (${when}). `, { i: title }, `${stop(title)} ${publisher}${link}`]
      : [{ i: title }, `${stop(title)} (${when}). ${publisher}${link}`];
  },

  mla({ authors, title, site, date, accessed, url, a }, l) {
    const short = (d) => [d.d, l.short[d.m - 1], d.y].filter(Boolean).join(' ');
    const [first, ...rest] = authors;
    let who = first ? inverted(first) : '';
    if (rest.length === 1) who += `${first.given ? ', ' : ' '}${l.and.replace(/^,? /, '')}${natural(rest[0])}`;
    else if (rest.length) who += `, ${l.etal}`;
    const container = a.journal || site;
    const tail = [...(a.journal ? volumeNumber(a, l) : []), date && short(date), ...(a.journal ? pageLocator(a) : []), a.doi ? doiUrl(a.doi) : url].filter(Boolean).join(', ');
    const seen = a.doi ? '' : ` ${l.accessed}${short(accessed)}.`;
    return [who && `${who}${stop(who)} `, ...quoted(title, l), ...(container ? [{ i: container }, ', '] : []), `${tail}.${seen}`].filter(Boolean);
  },

  chicago({ authors, title, site, date, accessed, url, a }, l) {
    const names = authors.map((n, i) => (i ? natural(n) : inverted(n)));
    // Chicago 18.ª: con más de seis, los tres primeros.
    const who = names.length > 6
      ? `${names.slice(0, 3).join(', ')}, ${l.etal}`
      : joinAll(names, names.length === 2 && authors[0].given && l === L10N.es ? ', y ' : l.and);
    const long = (d) => l.longDate(d, l.months[d.m - 1]);
    const when = date ? long(date) : `${l.accessed}${long(accessed)}`;
    const head = [who && `${who}${stop(who)} `, ...quoted(title, l)];
    const link = a.doi ? doiUrl(a.doi) : url;
    if (a.journal) {
      const volume = `${a.volume ? ` ${a.volume}` : ''}${a.issue ? `, ${l.number} ${a.issue}` : ''}`;
      const pages = a.firstPage ? `: ${pageRange(a)}` : '';
      return [...head, { i: a.journal }, `${volume} (${date?.y ?? l.noDate})${pages}. ${link}.`].filter(Boolean);
    }
    const dated = a.doi && !date ? '' : `${when}. `;
    return [...head, site && `${site}${stop(site)} `, `${dated}${link}.`].filter(Boolean);
  },

  iso690({ authors, title, site, date, accessed, url, a }, l) {
    const plain = (d) => [d.d, l.months[d.m - 1], d.y].filter(Boolean).join(' ');
    const who = joinAll(authors.map((n) => inverted({ ...n, family: n.family.toUpperCase() })), l === L10N.es ? ' y ' : ' and ');
    const head = who && `${who}${stop(who)} `;
    const viewed = `[${l.viewed}${plain(accessed)}]. ${a.doi ? `DOI: ${a.doi}. ` : ''}${l.available}${url}`;
    if (a.journal) {
      const issue = [date?.y ?? l.noDate, ...volumeNumber(a, l), ...pageLocator(a)].join(', ');
      return [head, `${title}${stop(title)} `, { i: a.journal }, ` [${l.online}]. ${issue} ${viewed}`].filter(Boolean);
    }
    return [head, { i: title }, `${stop(title)} ${site ? `${site} ` : ''}[${l.online}]. ${date ? plain(date) : l.noDate} ${viewed}`].filter(Boolean);
  },

  bibtex({ authors, title, site, date, accessed, url, a }) {
    const ascii = (s) => s.normalize('NFD').replace(/[^A-Za-z0-9]/g, '').toLowerCase();
    const word = words(title).map(ascii).find((w) => w.length > 3) ?? 'web';
    const fields = {
      // Las llaves extra evitan que BibTeX tome una entidad por un nombre con apellidos.
      author: authors.map((n) => (n.given ? tex(inverted(n)) : `{${tex(n.family)}}`)).join(' and '),
      title: `{${tex(title)}}`,
      ...(a.journal ? {
        journal: tex(a.journal),
        volume: a.volume && tex(a.volume),
        number: a.issue && tex(a.issue),
        pages: a.firstPage && tex(pageRange(a, '--')),
      } : { organization: site && tex(site) }),
      date: date && isoDate(date),
      doi: a.doi?.replace(/[\\{}]/g, ''), // sin más escapes: biblatex lo trata como una dirección
      url: braces(url),
      urldate: isoDate(accessed),
    };
    const body = Object.entries(fields).filter(([, v]) => v).map(([k, v]) => `  ${k} = {${v}}`).join(',\n');
    return [`@${a.journal ? 'article' : 'online'}{${ascii(authors[0]?.family ?? '')}${date?.y ?? ''}${word},\n${body}\n}`];
  },
};

function quoted(title, l) {
  const [open, close] = l.quote;
  // En inglés el punto va dentro de las comillas; en español, fuera.
  return l === L10N.en ? [`${open}${title}${stop(title)}${close} `] : [`${open}${title}${close}. `];
}

/** `lang` es el idioma en que se redacta la cita (español o inglés), no el del artículo. */
export function cite(style, { authors, title, siteName, published, accessedAt, url, academic: a = {} }, lang) {
  return styles[style]({
    authors: parseAuthors(authors),
    a,
    title: String(a.title || title || '').replace(/\s+/g, ' ').trim(),
    site: String(siteName ?? '').replace(/\s+/g, ' ').trim(),
    date: parseDate(a.date) ?? parseDate(published),
    accessed: localDate(accessedAt),
    url: cleanUrl(url),
  }, L10N[lang] ?? L10N.en);
}

export const toPlain = (parts) => parts.map((p) => p.i ?? p).join('');
