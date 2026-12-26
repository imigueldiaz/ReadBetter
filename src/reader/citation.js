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

/** Propone la autoría a partir de la firma de la página. Es una heurística: el usuario puede corregirla. */
export function guessAuthors(byline, { siteName, lang } = {}) {
  const clean = String(byline ?? '').replace(/\s+/g, ' ').trim().replace(/^(?:por|by|par)[: ]\s*/i, '').replace(LIFESPAN, '');
  if (!clean || /^https?:/i.test(clean)) return '';
  const names = clean.split(/\s*[;|&]\s*|\s+(?:and|und|et)\s+/).flatMap((chunk) => {
    const byComma = chunk.split(/\s*,\s*/).filter(Boolean);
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

export const parseAuthors = (text) => String(text ?? '').split(';').map((s) => s.trim()).filter(Boolean).map((s) => {
  const [family, ...given] = s.split(',').map((p) => p.trim());
  return { family, given: given.join(' ').trim() };
});

const initials = (given) => words(given).map((w) => w.split('-').filter(Boolean).map((p) => `${[...p][0].toUpperCase()}.`).join('-')).join(' ');
const inverted = (a) => (a.given ? `${a.family}, ${a.given}` : a.family);
export const natural = (a) => (a.given ? `${a.given} ${a.family}` : a.family);

// ── Fechas ──────────────────────────────────────────────────────────────

/** Toma la fecha tal como la escribe la página, sin pasarla por la zona horaria. */
export function parseDate(value) {
  const [, y, m, d] = String(value ?? '').trim().match(/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?(?!\d)/) ?? [];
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
    accessed: 'Consultado el ', online: 'en línea', viewed: 'consulta: ', available: 'Disponible en: ',
  },
  en: {
    months: 'January February March April May June July August September October November December'.split(' '),
    short: 'Jan. Feb. Mar. Apr. May June July Aug. Sept. Oct. Nov. Dec.'.split(' '),
    noDate: 'n.d.', quote: ['“', '”'], and: ', and ', etal: 'et al.',
    apaDate: (d, month) => [month, d.d].filter(Boolean).join(' '),
    longDate: (d, month) => (d.d ? `${month} ${d.d}, ${d.y}` : [month, d.y].filter(Boolean).join(' ')),
    accessed: 'Accessed ', online: 'online', viewed: 'viewed ', available: 'Available from: ',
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

// ── Estilos ─────────────────────────────────────────────────────────────

const styles = {
  apa({ authors, title, site, date, url }, l) {
    const names = authors.map((a) => (a.given ? `${a.family}, ${initials(a.given)}` : a.family));
    const who = joinAll(names, l === L10N.es ? ' y ' : ', & ');
    const when = date ? [date.y, l.apaDate(date, l.months[date.m - 1])].filter(Boolean).join(', ') : l.noDate;
    const publisher = site && site !== who ? `${site}${stop(site)} ` : '';
    return who
      ? [`${who}${stop(who)} (${when}). `, { i: title }, `${stop(title)} ${publisher}${url}`]
      : [{ i: title }, `${stop(title)} (${when}). ${publisher}${url}`];
  },

  mla({ authors, title, site, date, accessed, url }, l) {
    const short = (d) => [d.d, l.short[d.m - 1], d.y].filter(Boolean).join(' ');
    const [first, ...rest] = authors;
    let who = first ? inverted(first) : '';
    if (rest.length === 1) who += `${first.given ? ', ' : ' '}${l.and.replace(/^,? /, '')}${natural(rest[0])}`;
    else if (rest.length) who += `, ${l.etal}`;
    const tail = [date && short(date), url].filter(Boolean).join(', ');
    return [who && `${who}${stop(who)} `, ...quoted(title, l), ...(site ? [{ i: site }, ', '] : []), `${tail}. ${l.accessed}${short(accessed)}.`].filter(Boolean);
  },

  chicago({ authors, title, site, date, accessed, url }, l) {
    const names = authors.map((a, i) => (i ? natural(a) : inverted(a)));
    const who = joinAll(names, names.length === 2 && authors[0].given && l === L10N.es ? ', y ' : l.and);
    const long = (d) => l.longDate(d, l.months[d.m - 1]);
    const when = date ? long(date) : `${l.accessed}${long(accessed)}`;
    return [who && `${who}${stop(who)} `, ...quoted(title, l), site && `${site}${stop(site)} `, `${when}. ${url}.`].filter(Boolean);
  },

  iso690({ authors, title, site, date, accessed, url }, l) {
    const plain = (d) => [d.d, l.months[d.m - 1], d.y].filter(Boolean).join(' ');
    const who = joinAll(authors.map((a) => inverted({ ...a, family: a.family.toUpperCase() })), l === L10N.es ? ' y ' : ' and ');
    return [who && `${who}${stop(who)} `, { i: title }, `${stop(title)} ${site ? `${site} ` : ''}[${l.online}]. ${date ? plain(date) : l.noDate} [${l.viewed}${plain(accessed)}]. ${l.available}${url}`].filter(Boolean);
  },

  bibtex({ authors, title, site, date, accessed, url }) {
    const tex = (s) => s.replace(/[\\{}]/g, '').replace(/[&%$#_]/g, '\\$&')
      .replaceAll('^', '\\textasciicircum{}').replaceAll('~', '\\textasciitilde{}');
    const ascii = (s) => s.normalize('NFD').replace(/[^A-Za-z0-9]/g, '').toLowerCase();
    const word = words(title).map(ascii).find((w) => w.length > 3) ?? 'web';
    const fields = {
      // Las llaves extra evitan que BibTeX tome una entidad por un nombre con apellidos.
      author: authors.map((a) => (a.given ? tex(inverted(a)) : `{${tex(a.family)}}`)).join(' and '),
      title: `{${tex(title)}}`,
      organization: site && tex(site),
      date: date && isoDate(date),
      url,
      urldate: isoDate(accessed),
    };
    const body = Object.entries(fields).filter(([, v]) => v).map(([k, v]) => `  ${k} = {${v}}`).join(',\n');
    return [`@online{${ascii(authors[0]?.family ?? '')}${date?.y ?? ''}${word},\n${body}\n}`];
  },
};

function quoted(title, l) {
  const [open, close] = l.quote;
  // En inglés el punto va dentro de las comillas; en español, fuera.
  return l === L10N.en ? [`${open}${title}${stop(title)}${close} `] : [`${open}${title}${close}. `];
}

/** `lang` es el idioma en que se redacta la cita (español o inglés), no el del artículo. */
export function cite(style, { authors, title, siteName, published, accessedAt, url }, lang) {
  return styles[style]({
    authors: parseAuthors(authors),
    title: String(title ?? '').replace(/\s+/g, ' ').trim(),
    site: String(siteName ?? '').replace(/\s+/g, ' ').trim(),
    date: parseDate(published),
    accessed: localDate(accessedAt),
    url: cleanUrl(url),
  }, L10N[lang] ?? L10N.en);
}

export const toPlain = (parts) => parts.map((p) => p.i ?? p).join('');
