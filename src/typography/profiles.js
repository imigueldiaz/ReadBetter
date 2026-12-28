// Convenciones ortotipográficas por idioma. Solo datos: la lógica está en passes.js.
//
// quotes    pares de comillas por nivel de anidamiento
// inner     espacio entre las comillas angulares y el texto (francés)
// dash      raya de inciso: 'tight'  → texto —inciso— texto   (RAE)
//                           'closed' → text—aside—text        (en-US)
//                           'en'     → Text – Einschub – Text
//                           'em'     → текст — вставка — текст
// dialogue  marca de diálogo al inicio de párrafo y espacio que la sigue
// ranges    true: 1990-1995 → 1990–1995 (la RAE prefiere el guion, por eso en español no)
// punct     'tidy': sin espacio ante ; : ! ?   'fr' / 'fr-CA': espacio fino o duro
// glueShort palabras de una letra que no deben quedar a final de línea
// abbr      abreviaturas que no deben separarse de lo que sigue
// refs      sustantivos que no deben separarse de su número o numeral romano («siglo XX»)
// layout    composición del párrafo cuando el usuario elige «según el idioma»

export const NBSP = '\u00A0';
export const NNBSP = '\u202F';

const BOOK = { indent: '1.5em', indentFirst: false, justify: true };
const SPACED = { indent: null, indentFirst: false, justify: false };
const cjk = (indent) => ({ indent, indentFirst: true, justify: true });

const ABBR_ES = ['Sr', 'Sra', 'Srta', 'Dr', 'Dra', 'D', 'Dña', 'Ud', 'Uds', 'Lic', 'Ing', 'Mtro', 'Gral', 'Excmo', 'Ilmo', 'Prof', 'pág', 'págs', 'p', 'pp', 'núm', 'art', 'cap', 'fig', 'vol', 'ed', 'trad', 'EE'];
const ABBR_EN = ['Mr', 'Mrs', 'Ms', 'Dr', 'Prof', 'St', 'Jr', 'Gen', 'Gov', 'Rev', 'Capt', 'Lt', 'Col', 'Sgt', 'p', 'pp', 'No', 'Fig', 'Vol', 'vol', 'ch', 'chap'];

const REFS_ES = ['siglo', 'año', 'tomo', 'capítulo', 'parte', 'libro', 'volumen', 'sección', 'artículo', 'figura', 'tabla', 'página', 'número', 'episodio', 'temporada', 'acto', 'escena', 'canto'];
const REFS_EN = ['chapter', 'page', 'volume', 'section', 'figure', 'table', 'part', 'book', 'act', 'scene', 'season', 'episode'];

const base = { quotes: null, inner: '', dash: null, dialogue: null, ranges: false, punct: null, glueShort: null, abbr: [], refs: [], ellipsis: false, layout: SPACED };
const western = { ...base, punct: 'tidy', ellipsis: true, ranges: true, layout: BOOK };

const ANGULAR = ['«»', '“”', '‘’'];
const CURLY = ['“”', '‘’'];
const LOW = ['„“', '‚‘'];

const iberian = { ...western, quotes: ANGULAR, dash: 'tight', dialogue: { mark: '—', gap: '' }, ranges: false };
const french = { ...western, quotes: ANGULAR, inner: NNBSP, dash: 'em', dialogue: { mark: '—', gap: NBSP }, punct: 'fr', abbr: ['M', 'MM', 'Mme', 'Dr', 'p'] };
const german = { ...western, quotes: LOW, dash: 'en', abbr: ['Dr', 'Prof', 'Hr', 'Fr', 'Nr', 'S', 'z', 'd'] };

const PROFILES = {
  es: { ...iberian, abbr: ABBR_ES, refs: REFS_ES },
  ca: iberian,
  gl: iberian,
  eu: iberian,
  en: { ...western, quotes: CURLY, dash: 'closed', abbr: ABBR_EN, refs: REFS_EN },
  'en-GB': { ...western, quotes: ['‘’', '“”'], dash: 'en', abbr: ABBR_EN, refs: REFS_EN },
  fr: french,
  'fr-CA': { ...french, punct: 'fr-CA' },
  'fr-CH': { ...french, quotes: ['«»', '‹›'] },
  de: german,
  'de-CH': { ...german, quotes: ['«»', '‹›'] },
  it: { ...western, quotes: ANGULAR, dash: 'en' },
  'it-CH': { ...western, quotes: ['«»', '‹›'], dash: 'en' },
  pt: { ...western, quotes: CURLY, dash: 'em', dialogue: { mark: '—', gap: NBSP } },
  'pt-PT': { ...western, quotes: ANGULAR, dash: 'em', dialogue: { mark: '—', gap: NBSP } },
  nl: { ...western, quotes: CURLY, dash: 'en' },
  pl: { ...western, quotes: ['„”', '«»'], dash: 'en', dialogue: { mark: '–', gap: NBSP }, glueShort: 'aiouwz' },
  cs: { ...western, quotes: LOW, dash: 'en', glueShort: 'kosuvz' },
  sk: { ...western, quotes: LOW, dash: 'en', glueShort: 'kosuvz' },
  sv: { ...western, quotes: ['””', '’’'], dash: 'en' },
  fi: { ...western, quotes: ['””', '’’'], dash: 'en' },
  da: { ...western, quotes: ['””', '’’'], dash: 'en' },
  nb: { ...western, quotes: ['«»', '‘’'], dash: 'en' },
  ru: { ...western, quotes: ['«»', '„“'], dash: 'em', dialogue: { mark: '—', gap: NBSP } },
  uk: { ...western, quotes: ['«»', '„“'], dash: 'em', dialogue: { mark: '—', gap: NBSP } },
  // En CJK solo cambia la composición; el texto no se toca.
  ja: { ...base, layout: cjk('1em') },
  zh: { ...base, layout: cjk('2em') },
  ko: { ...base, layout: cjk('1em') },
};
PROFILES.no = PROFILES.nb;
PROFILES.nn = PROFILES.nb;

// Variantes con norma propia distinta de la del código de idioma a secas.
const REGION_ALIAS = { 'en-AU': 'en-GB', 'en-IE': 'en-GB', 'en-NZ': 'en-GB', 'en-ZA': 'en-GB', 'pt-AO': 'pt-PT', 'pt-MZ': 'pt-PT' };

export const QUOTE_STYLES = { angular: ANGULAR, curly: CURLY, single: ['‘’', '“”'], low: LOW };

export const LANGUAGES = ['es', 'es-MX', 'en-US', 'en-GB', 'fr', 'fr-CA', 'fr-CH', 'de', 'de-CH', 'it', 'pt-PT', 'pt-BR', 'ca', 'gl', 'eu', 'nl', 'pl', 'cs', 'sk', 'sv', 'da', 'nb', 'fi', 'ru', 'uk', 'ja', 'zh-Hans', 'zh-Hant', 'ko'];

/** Devuelve siempre un perfil; un idioma desconocido recibe uno neutro que no toca el texto. */
export function profileFor(lang) {
  if (!lang) return base;
  let loc;
  try { loc = new Intl.Locale(lang); } catch { return base; }
  const tag = loc.region ? `${loc.language}-${loc.region}` : loc.language;
  return PROFILES[REGION_ALIAS[tag] ?? tag] ?? PROFILES[loc.language] ?? base;
}
