// Cada pasada es pura: (texto, perfil, contexto) → [{ start, end, text }], ordenadas y sin solaparse.
// En el texto, OPAQUE representa contenido intocable (código, imágenes, citas en otra lengua) y BREAK un <br>.
// Principio: cambiar signos y espacios, nunca palabras ni cifras; ante la duda, no tocar.
import { NBSP, NNBSP } from './profiles.js';

export const OPAQUE = '\uFFFC';
export const BREAK = '\u2028';

const WS = '[ \\t\\n\\r\\u00A0\\u2009\\u202F]';
const isWs = (c) => c !== '' && /[ \t\n\r\u00A0\u2009\u202F]/.test(c);
const isBlank = (c) => c === '' || c === BREAK || isWs(c);
const isLetter = (c) => /\p{L}/u.test(c);
const isDigit = (c) => /\p{Nd}/u.test(c);
const isClosingPunct = (c) => c !== '' && '.,;:!?…)]}'.includes(c);

const edit = (text, start, end, replacement) =>
  text.slice(start, end) === replacement ? [] : [{ start, end, text: replacement }];

// ── Comillas y apóstrofos ───────────────────────────────────────────────

const DOUBLE = '"“”„‟«»';
const SINGLE = "'‘’‚‛‹›";
const OPENING_GLYPH = '“„‟«';
const ELISION = /^(?:tis|twas|em|til|cause|n|round|bout)(?!\p{L})/iu;

export function quotes(text, profile) {
  if (!profile.quotes) return [];
  const apostrophes = [];
  const pairs = [];
  const stack = [];
  let balanced = true;
  let lastOpen = -1;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const double = DOUBLE.includes(c);
    if (!double && !SINGLE.includes(c)) continue;

    const prev = text[i - 1] ?? '';
    const next = text[i + 1] ?? '';
    const openable = isBlank(prev) || '([{-–—/¿¡\'’'.includes(prev) || lastOpen === i - 1;
    const opens = openable && !isBlank(next) && !isClosingPunct(next);
    const top = stack.at(-1);

    if (double) {
      const hasOpen = stack.some((q) => q.double);
      if (c === '"' && isDigit(prev) && !hasOpen) continue; // pulgadas
      let open = opens;
      if (!opens && isBlank(prev)) open = c === '"' ? !hasOpen : OPENING_GLYPH.includes(c);
      if (open) {
        stack.push({ open: i, double });
        lastOpen = i;
      } else {
        while (stack.length && !stack.at(-1).double) stack.pop(); // era un apóstrofo suelto
        const match = stack.pop();
        if (!match) { balanced = false; continue; }
        pairs.push({ ...match, close: i });
      }
      continue;
    }

    const curl = () => { if (c === "'") apostrophes.push({ start: i, end: i + 1, text: '’' }); };
    if (isLetter(prev) && isLetter(next)) curl();
    else if (isLetter(prev) && '«“"'.includes(next) && next && (!top || top.double)) curl();
    else if (opens) {
      if (c === '’' || isDigit(next) || (c === "'" && ELISION.test(text.slice(i + 1, i + 8)))) curl();
      else { stack.push({ open: i, double }); lastOpen = i; }
    } else if (!isBlank(prev) && top && !top.double) pairs.push({ ...stack.pop(), close: i });
    else if (isLetter(prev)) curl();
  }

  // Comillas dobles descabaladas (p. ej. una cita que sigue en otro párrafo): no arriesgar.
  if (!balanced || stack.some((q) => q.double)) return apostrophes;

  const edits = [...apostrophes];
  const parents = [];
  for (const pair of pairs.sort((a, b) => a.open - b.open)) {
    while (parents.length && parents.at(-1).close < pair.open) parents.pop();
    const depth = parents.length;
    const parent = parents.at(-1)?.glyphs;
    let glyphs;
    if (!pair.double && depth === 0) glyphs = '‘’';
    else {
      glyphs = profile.quotes[Math.min(depth, profile.quotes.length - 1)];
      if (glyphs === parent) glyphs = profile.quotes.find((q) => q !== parent) ?? glyphs;
    }
    parents.push({ ...pair, glyphs });

    let from = pair.open + 1;
    let to = pair.close;
    while (isWs(text[from] ?? '')) from++;
    while (to > from && isWs(text[to - 1])) to--;
    if (from >= to) continue;
    const pad = /[«‹]/.test(glyphs) ? profile.inner : '';
    edits.push(...edit(text, pair.open, from, glyphs[0] + pad), ...edit(text, to, pair.close + 1, pad + glyphs[1]));
  }
  return edits.sort((a, b) => a.start - b.start);
}

// ── Rayas y guiones ─────────────────────────────────────────────────────

const DIALOGUE = new RegExp(`(?<=^|${BREAK})(${WS}*)(-{1,3}|[–—―])(${WS}*)(?=[\\p{L}¿¡«“"'‘…])`, 'gu');
const DASH = new RegExp(`(${WS}*)(?<!-)(-{1,3}|[–—])(?!-)(${WS}*)`, 'gu');
const SENTENCE_END = new RegExp(`[.!?…]["»”’)]*${WS}+(?=[¿¡«“"]*\\p{Lu})|${BREAK}`, 'gu');
const YEAR_RANGE = /(?<![\p{L}\p{N}\-–/.])([12]\d{3})-([12]\d{3})(?![\p{L}\p{N}\-–/])/gu;

function dashTokens(text) {
  const tokens = [];
  for (const m of text.matchAll(DASH)) {
    const [all, before, mark, after] = m;
    const start = m.index;
    const end = start + all.length;
    const prev = text[start - 1] ?? '';
    const next = text[end] ?? '';
    if (prev === '' || prev === BREAK) continue; // inicio de línea: diálogo, firma o lista
    if (isDigit(prev) && isDigit(next)) continue; // intervalo o resta
    const l = before !== '';
    const r = after !== '' || next === '' || next === BREAK;
    const spaced = l && r;
    const closesBeforePunct = l && !r && isClosingPunct(next);
    let shape;
    if (mark[0] === '-') {
      // Un guion simple pegado es parte de la palabra; «--opción», de un comando.
      if (spaced) shape = 'free';
      else if (closesBeforePunct) shape = 'close';
      else if (mark.length > 1 && !l && !r && isLetter(prev) && isLetter(next)) shape = 'free';
      else continue;
    } else if (spaced) shape = 'free';
    else if (closesBeforePunct) shape = 'close';
    else if (l) shape = 'open';
    else if (r || isClosingPunct(next)) shape = 'close';
    else if (mark === '—' && isLetter(prev) && isLetter(next)) shape = 'free';
    else continue;
    tokens.push({ start, end, mark, shape, spaced, next });
  }
  return tokens;
}

const startsAside = (c) => /[\p{Ll}¿¡«“"'‘]/u.test(c);
const spacedEn = (text, t) => edit(text, t.start, t.end, `${NBSP}– `);

/** Norma española: raya pegada al inciso y separada del resto. Exige parejas claras dentro de una frase. */
function tightDashes(text, tokens, isDialogue, abbr) {
  // El punto de «Dr. Ruiz» no cierra la frase: partiría la pareja de un inciso.
  const afterAbbr = abbr.length ? new RegExp(`(?<![\\p{L}\\p{N}.])(?:${abbr.join('|')})$`, 'u') : null;
  const ends = isDialogue
    ? [...text.matchAll(new RegExp(BREAK, 'g'))].map((m) => m.index)
    : [...text.matchAll(SENTENCE_END)].map((m) => m.index)
      .filter((i) => !(text[i] === '.' && afterAbbr?.test(text.slice(0, i))));
  const groups = new Map();
  for (const t of tokens) {
    const key = ends.filter((e) => e < t.start).length;
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }

  const edits = [];
  for (const group of groups.values()) {
    const valid = group.every((t, i) => {
      const opening = i % 2 === 0;
      if (t.shape !== 'free' && t.shape !== (opening ? 'open' : 'close')) return false;
      return !opening || t.mark !== '-' || startsAside(t.next);
    });
    if (!valid) continue;
    const complete = group.length % 2 === 0 || isDialogue;
    group.forEach((t, i) => {
      if (!complete && i === group.length - 1) {
        if (t.spaced && t.next && t.mark[0] === '-') edits.push(...spacedEn(text, t));
      } else if (i % 2 === 0) edits.push(...edit(text, t.start, t.end, ' —'));
      else edits.push(...edit(text, t.start, t.end, isClosingPunct(t.next) || isBlank(t.next) ? '—' : '— '));
    });
  }
  return edits;
}

export function dashes(text, profile, { dialogue = false } = {}) {
  if (!profile.dash) return [];
  const edits = [];
  let isDialogue = false;

  if (dialogue && profile.dialogue) {
    const { mark, gap } = profile.dialogue;
    for (const m of text.matchAll(DIALOGUE)) {
      const next = text[m.index + m[0].length];
      if (m[2] === '-' && !m[3] && !/[\p{Lu}¿¡]/u.test(next)) continue;
      isDialogue = true;
      edits.push(...edit(text, m.index + m[1].length, m.index + m[0].length, mark + gap));
    }
  }

  const tokens = dashTokens(text);
  if (profile.dash === 'tight') edits.push(...tightDashes(text, tokens, isDialogue, profile.abbr));
  else {
    for (const t of tokens) {
      if (t.shape !== 'free' || !t.next || t.next === BREAK) continue;
      if (!t.spaced) { if (t.mark !== '—') edits.push(...edit(text, t.start, t.end, '—')); continue; }
      if (profile.dash === 'en') edits.push(...spacedEn(text, t));
      else if (profile.dash === 'em') edits.push(...edit(text, t.start, t.end, `${NBSP}— `));
      else if (t.mark !== '-' || startsAside(t.next)) edits.push(...edit(text, t.start, t.end, '—'));
    }
  }

  if (profile.ranges) {
    for (const m of text.matchAll(YEAR_RANGE)) {
      // Si no crece no es un intervalo de años, sino un teléfono o una referencia.
      // Cerca de «ISSN» es un identificador, también el segundo de «ISSN 0028-0836, 1476-4687».
      if (/ISSN[^.]{0,40}$/.test(text.slice(0, m.index))) continue;
      if (Number(m[2]) > Number(m[1])) edits.push({ start: m.index + 4, end: m.index + 5, text: '–' });
    }
  }
  return edits.sort((a, b) => a.start - b.start);
}

// ── Puntos suspensivos ──────────────────────────────────────────────────

export function ellipsis(text, profile) {
  if (!profile.ellipsis) return [];
  return [...text.matchAll(/(?<!\.)\.{3}(?!\.)/g)].map((m) => ({ start: m.index, end: m.index + 3, text: '…' }));
}

// ── Espacios ────────────────────────────────────────────────────────────

const AFTER_WORD = `(?<=[\\p{L}\\p{N}${OPAQUE}»”’)\\]…%])`;
const BEFORE_GAP = `(?=${WS}|${BREAK}|[»”)]|$)`;
const FR_THIN = new RegExp(`${AFTER_WORD}(${WS}*)(?=[;!?]+${BEFORE_GAP})`, 'gu');
const FR_COLON = new RegExp(`${AFTER_WORD}(${WS}*)(?=:${BEFORE_GAP})`, 'gu');
// El espacio de «:)» y «;)» es de un emoticono, no una errata.
// Tampoco el de una proporción: «3 : 1».
const strayBefore = (marks) => new RegExp(`${AFTER_WORD}(${WS}+)(?![:;]\\))(?!(?<=\\p{Nd}${WS}+):${WS}+\\p{Nd})(?=[${marks}]+${BEFORE_GAP})`, 'gu');
// Signos ante los que sobra cualquier espacio, según el estilo de puntuación.
const STRAY_BEFORE = { tidy: strayBefore(',;:!?'), fr: strayBefore(','), 'fr-CA': strayBefore(',;!?') };
const STRAY_AFTER = new RegExp(`(?<=[¿¡])(${WS}+)(?=[\\p{L}¿¡])`, 'gu');
const UNIT = /(?<=\p{Nd})( )(?=(?:%|‰|€|\$|£|°C|ºC|°F|[kcm]?m[²³]?|km\/h|[km]?g|[cm]?l|h|min|s|[kMG]?Hz|[kKMGT]i?B|[kMG]?Wh?)(?![\p{L}\p{N}]))/gu;

// Sustantivos que van pegados a su número o numeral romano: «siglo XX», «año 2000», «Chapter 3».
const ROMAN = 'M{0,4}(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3})';
const caseless = (word) => `[${word[0].toLowerCase()}${word[0].toUpperCase()}]${word.slice(1)}`;
const refsPattern = (words) => new RegExp(
  `(?<=(?<!\\p{L})(?:${words.map(caseless).join('|')}))( )(?=\\p{Nd}|(?=[IVXLCDM])${ROMAN}(?![\\p{L}\\p{N}]))`, 'gu');

export function spaces(text, profile) {
  const found = new Map();
  const put = (regex, replacement) => {
    for (const m of text.matchAll(regex)) {
      for (const e of edit(text, m.index, m.index + m[1].length, replacement)) {
        if (!found.has(e.start)) found.set(e.start, e);
      }
    }
  };
  if (profile.punct === 'fr') put(FR_THIN, NNBSP);
  if (profile.punct?.startsWith('fr')) put(FR_COLON, NBSP);
  if (profile.punct) { put(STRAY_BEFORE[profile.punct], ''); put(STRAY_AFTER, ''); }
  if (profile.quotes) put(UNIT, NBSP);
  if (profile.refs.length) put(refsPattern(profile.refs), NBSP);
  if (profile.abbr.length) put(new RegExp(`(?<=(?<![\\p{L}\\p{N}.])(?:${profile.abbr.join('|')})\\.)( )(?=[\\p{Lu}\\p{Nd}])`, 'gu'), NBSP);
  if (profile.glueShort) put(new RegExp(`(?<=(?<![\\p{L}\\p{N}])[${profile.glueShort}])( )(?=[\\p{L}\\p{N}])`, 'giu'), NBSP);
  return [...found.values()].sort((a, b) => a.start - b.start);
}

export const PASSES = { quotes, ellipsis, dashes, spaces }; // los puntos suspensivos antes que las rayas: «- ...» abre diálogo
