import { DEFAULTS, loadSettings, saveSettings, loadArticle, updateArticle, loadSites, saveSiteLang } from './store.js';
import { THEMES, FONTS, themeColors, customStart } from './themes.js';
import { parseRules } from './user-rules.js';
import '../extract/site-rules.js'; // deja globalThis.siteRules, para enseñarlas
import { safeFragment } from './content.js';
import { removeImages } from './images.js';
import { setupFootnotes } from './footnotes.js';
import { CITATION_STYLES, cite, articleAuthors, parseDate, toPlain } from './citation.js';
import { articleMarkdown, fileName, quote, linkList, formula } from './markdown.js';
import { keywords } from './keywords.js';
import { isDataTable, tableGrid, delimited, cellText } from './tables.js';
import { articleSources, bibliography, groupByHost, priceIndex, toBibtex, toRis } from './sources.js';
import { displayEquations } from './equations.js';
import { readability } from './readability.js';
import { typeset } from '../typography/typeset.js';
import { baseLang, resolveLang, suggestLang } from '../typography/language.js';
import { profileFor, LANGUAGES } from '../typography/profiles.js';

const api = globalThis.browser ?? globalThis.chrome;
const t = (key, ...args) => api.i18n.getMessage(key, args) || key;
const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const panel = $('panel');
const darkQuery = matchMedia('(prefers-color-scheme: dark)');

const params = new URLSearchParams(location.search);
const articleId = params.get('id');
const sourceUrl = /^https?:/i.test(params.get('src') ?? '') ? params.get('src') : null;

let settings;
let article;
let host = '';
let siteLang = null;
let view = 'corrected'; // 'corrected' | 'changes' | 'original'; no se guarda
let images = true; // tampoco se guarda
const isPrivate = Boolean(api.extension?.inIncognitoContext);

const uiLang = api.i18n.getUILanguage();
const languageNames = new Intl.DisplayNames([uiLang], { type: 'language' });

const renderFootnotes = setupFootnotes({
  main: $('article'), content: $('content'), popup: $('notePopup'), write: writeClipboard,
  labels: { go: t('goToNote'), copy: t('copyFootnote'), copied: t('copied'), failed: t('copyError') },
});

// ── Presentación ────────────────────────────────────────────────────────

function currentLang() {
  return resolveLang({
    override: article.langOverride,
    site: siteLang,
    page: article.langs,
    fallback: settings.fallbackLang,
    browser: uiLang,
  });
}

// Ajustes que un idioma puede tener propios; si no los tiene, valen los generales.
const LANG_SETTINGS = ['width', 'leading', 'gap'];
const langKey = () => baseLang(currentLang().lang);
const effective = () => ({ ...settings, ...(article && settings.byLang[langKey()]) });

function saveByLang(values) {
  const { [langKey()]: _, ...others } = settings.byLang;
  settings = { ...settings, byLang: values ? { ...others, [langKey()]: values } : others };
}

/** Cambia un ajuste donde esté en vigor: en el idioma del texto, si tiene valores propios, o en los generales. */
function change(name, value) {
  const own = settings.byLang[langKey()];
  if (own && LANG_SETTINGS.includes(name)) saveByLang({ ...own, [name]: value });
  else settings = { ...settings, [name]: value };
}

function applyStyle() {
  const { width, leading, gap: chosenGap } = effective();
  const colors = themeColors(settings, darkQuery.matches);
  root.style.colorScheme = colors.scheme;
  for (const name of ['bg', 'fg', 'muted', 'link', 'line']) root.style.setProperty(`--${name}`, colors[name]);
  root.style.setProperty('--link-bg', colors.linkBg ?? 'transparent');
  root.style.setProperty('--link-line', colors.underline === false ? 'none' : 'underline');
  root.style.setProperty('--font', (FONTS[settings.font] ?? FONTS.literata).stack);
  root.style.setProperty('--size', `${settings.size}px`);
  root.style.setProperty('--width', `${width}ch`);
  root.style.setProperty('--leading', leading);
  $('userCss').textContent = location.hash === '#safe' ? '' : settings.css; // rescate si el CSS propio oculta el panel
  if (!article) return; // sin artículo tampoco hay panel
  $('custom').hidden = settings.theme !== 'custom';

  const { layout } = profileFor(currentLang().lang);
  const indented = settings.paragraph === 'indent' || (settings.paragraph === 'auto' && layout.indent !== null);
  const justified = settings.align === 'justify' || (settings.align === 'auto' && layout.justify);
  const main = $('article');
  const gap = chosenGap ?? (indented ? 0 : 1);
  main.style.setProperty('--indent', layout.indent ?? '1.5em');
  main.style.setProperty('--gap', `${gap}em`);
  panel.elements.gap.value = gap;
  main.classList.toggle('indented', indented);
  main.classList.toggle('indent-first', indented && layout.indentFirst);
  main.classList.toggle('justified', justified);
  main.classList.toggle('hyphenated', settings.hyphens);
}

/** Siempre parte del HTML original: así cada corrección se puede activar y desactivar. */
function renderText() {
  const { lang, source } = currentLang();
  const main = $('article');
  main.lang = lang; // dirige la partición silábica, las comillas de <q> y las variantes de glifos
  const rtl = new Intl.Locale(lang).language.match(/^(ar|fa|he|ur|yi|ps|ug|dv)$/);
  main.dir = /^(rtl|ltr)$/i.test(article.dir ?? '') ? article.dir : rtl ? 'rtl' : 'ltr';

  $('title').textContent = article.title;
  $('byline').textContent = article.byline ?? '';
  $('keywords').replaceChildren(); // que no se corrijan ni cuenten como cambios
  $('content').replaceChildren(safeFragment(article.content, { embedLabel: t('embed'), baseUrl: article.url }));
  $('images').hidden = !$('content').querySelector('.image');
  showChanges(view === 'original' ? null : typeset(main, lang, settings));
  renderKeywords();
  renderReadability(lang);
  renderExtras();
  renderFootnotes();
  document.title = $('title').textContent;
  $('langHint').textContent = t(`lang_${source}`, languageNames.of(lang));
}

/** Las palabras clave del artículo entero, de más a menos peso, si el usuario las pide. */
const articleKeywords = () => (settings.autoTags
  ? keywords($('content'), { title: $('title').textContent, lang: currentLang().lang }) : []);

function renderKeywords() {
  $('keywords').replaceChildren(...articleKeywords().map((word) => {
    const badge = document.createElement('li');
    badge.textContent = word;
    return badge;
  }));
}

// Iconos de copia, sin texto: la etiqueta va en title y aria-label, y el signo, en CSS, así no cuenta como texto del artículo.
const SVG_NS = 'http://www.w3.org/2000/svg';
const ICONS = {
  grid: [['rect', { x: 3, y: 4, width: 18, height: 16, rx: 2 }], ['path', { d: 'M3 10h18M9 4v16' }]],
  doc: [['rect', { x: 9, y: 9, width: 11, height: 11, rx: 2 }], ['path', { d: 'M5 15V5a2 2 0 0 1 2-2h10' }]],
};

function svgIcon(name) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  for (const [tag, attrs] of ICONS[name]) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
    svg.append(el);
  }
  return svg;
}

/** Una barra de iconos: [{ icon, glyph, label, onClick }]. */
function copyTools(items) {
  const bar = document.createElement('div');
  bar.className = 'copy-tools';
  bar.setAttribute('role', 'toolbar');
  for (const { icon, glyph, label, onClick } of items) {
    const button = document.createElement('button');
    button.type = 'button';
    button.title = label;
    button.setAttribute('aria-label', label);
    button.append(svgIcon(icon));
    if (glyph) {
      const mark = document.createElement('span');
      mark.className = 'glyph';
      mark.dataset.glyph = glyph;
      button.append(mark);
    }
    button.addEventListener('click', onClick);
    bar.append(button);
  }
  return bar;
}

const TABLE_COPIES = [['copyCsv', ',', ','], ['copyCsvSemicolon', ';', ';'], ['copyTsv', '\u21E5', '\t']];
const EQUATION_COPIES = [['copyLatex', '{}', (tex) => formula(tex).slice(1, -1)], ['copyMath', '$', formula]];

// ── Tablas, ecuaciones y enlaces ────────────────────────────────────────
// El panel #extras queda fuera de #article, así que la corrección tipográfica no lo toca. Los iconos sí van dentro
// del texto, y markdown.js los omite al exportar.

let currentSources = [];

// Solo en artículos con bibliografía. Los cinco años se cuentan desde la publicación del artículo: sin su fecha no hay
// índice.
function renderPrice(content) {
  const references = bibliography(content).map((el) => el.textContent);
  $('price').hidden = !references.length;
  if (!references.length) return;
  const date = parseDate(article.academic?.date) ?? parseDate(article.modified) ?? parseDate(article.published);
  if (!date) {
    $('price').textContent = t('priceNoDate');
    return;
  }
  const { total, dated, recent, percent } = priceIndex(references, Number(date.y));
  const lines = [dated ? t('priceIndex', String(percent), String(recent), String(dated), String(date.y - 5)) : t('priceNoYears')];
  if (dated && total > dated) lines.push(t('priceUndated', String(total - dated)));
  $('price').textContent = lines.join(' ');
}

function renderExtras() {
  const content = $('content');
  const tables = [...content.querySelectorAll('table')].filter(isDataTable);
  const equations = displayEquations(content);
  const groups = groupByHost(articleSources(content, article.url, article.academic?.doi));
  currentSources = groups.flatMap(([, sources]) => sources);
  renderPrice(content); // antes de añadir los iconos al texto

  // El índice del panel: solo texto, sin botones. Se construye antes de añadir los iconos al texto.
  const item = (text) => { const li = document.createElement('li'); li.textContent = text; return li; };
  $('tableList').replaceChildren(...tables.map((table, i) => {
    const caption = table.caption?.textContent.replace(/\s+/g, ' ').trim();
    return item(`${t('tableWord')} ${i + 1}${caption ? `: ${caption}` : ''}`);
  }));
  $('equationList').replaceChildren(...equations.map(({ node }) => {
    const li = document.createElement('li');
    // Copia sin ids, para no duplicarlos en la página.
    const copy = node.cloneNode(true);
    for (const el of [copy, ...copy.querySelectorAll('[id]')]) el.removeAttribute('id');
    li.append(copy);
    return li;
  }));
  $('linkList').replaceChildren(...groups.flatMap(([host, sources]) => {
    const heading = document.createElement('h3');
    heading.textContent = `${host} (${sources.length})`;
    const list = document.createElement('ol');
    list.append(...sources.map(({ url, text }) => {
      const li = document.createElement('li');
      const link = document.createElement('a');
      link.href = url;
      link.rel = 'noreferrer';
      link.textContent = text;
      li.append(link);
      return li;
    }));
    return [heading, list];
  }));

  // Los iconos junto a cada tabla y ecuación del texto. markdown.js los deja fuera de la exportación.
  for (const table of tables) {
    const { grid } = tableGrid(table, cellText);
    table.before(copyTools(TABLE_COPIES.map(([label, glyph, separator]) => ({
      icon: 'grid', glyph, label: t(label), onClick: () => copyAndTell('copiedTable', delimited(grid, separator)),
    }))));
  }
  for (const { node, tex } of equations) {
    if (!tex) continue;
    const bar = copyTools(EQUATION_COPIES.map(([label, glyph, toText]) => ({
      icon: 'doc', glyph, label: t(label), onClick: () => copyAndTell('copiedEquation', toText(tex)),
    })));
    if (node.matches('.equation')) node.append(bar);
    else node.before(bar);
  }

  $('tablesTitle').textContent = `${t('tablesTitle')} (${tables.length})`;
  $('equationsTitle').textContent = `${t('equationsTitle')} (${equations.length})`;
  $('linksTitle').textContent = `${t('linksTitle')} (${currentSources.length})`;
  $('tablesBox').hidden = !tables.length;
  $('equationsBox').hidden = !equations.length;
  $('linksBox').hidden = !currentSources.length;
  $('extras').hidden = !tables.length && !equations.length && !currentSources.length && $('price').hidden;
}

function renderReadability(lang) {
  const estimate = readability($('content'), lang);
  $('readability').hidden = !estimate;
  if (!estimate) return;
  const { minutes, level, formula, score } = estimate;
  const time = t('readingTime', String(minutes));
  $('readabilityText').textContent = level ? `${time} · ${t(`level_${level}`)}` : time;
  $('readabilityTip').textContent = level ? t('estimateTip', formula, String(score)) : t('estimateTimeTip');
}

// ── Cita ────────────────────────────────────────────────────────────────

let citation = [];

const citationStyle = () => (settings.citation in CITATION_STYLES ? settings.citation : null);
const currentAuthors = () => article.authors ?? articleAuthors(article, currentLang().lang);
const citeAs = (style) => cite(style, { ...article, authors: currentAuthors(), accessedAt: article.savedAt }, t('uiLang'));

const citationNodes = (parts) => parts.map((part) => {
  if (typeof part === 'string') return part;
  const italic = document.createElement('i');
  italic.textContent = part.i;
  return italic;
});

function renderCitation() {
  const style = citationStyle();
  $('citation').hidden = !style;
  $('copyStatus').textContent = '';
  if (!style) return;
  if (document.activeElement !== $('citationAuthors')) $('citationAuthors').value = currentAuthors();
  citation = citeAs(style);
  $('citationTitle').textContent = `${t('citation')} (${CITATION_STYLES[style]})`;
  $('citationText').classList.toggle('code', style === 'bibtex');
  $('citationText').replaceChildren(...citationNodes(citation));
}

/** Copia como texto simple y, si se da, con formato (conserva la cursiva en un procesador de textos). */
function writeClipboard(plain, html) {
  const blobs = { 'text/plain': new Blob([plain], { type: 'text/plain' }) };
  if (html) blobs['text/html'] = new Blob([html], { type: 'text/html' });
  return navigator.clipboard.write([new ClipboardItem(blobs)]);
}

async function copyCitation() {
  try {
    await writeClipboard(toPlain(citation), settings.citation !== 'bibtex' && $('citationText').innerHTML);
    $('copyStatus').textContent = t('copied');
  } catch (error) {
    console.warn('ReadBetter: no se pudo copiar', error);
    getSelection().selectAllChildren($('citationText'));
    $('copyStatus').textContent = t('copyFailed');
  }
}

// ── Exportar y copiar fragmentos ────────────────────────────────────────

let toastTimer;
function toast(message) {
  $('toast').textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 4000);
}

async function copyAndTell(message, plain, html) {
  try {
    await writeClipboard(plain, html);
    toast(t(message));
    return true;
  } catch (error) {
    console.warn('ReadBetter: no se pudo copiar', error);
    toast(t('copyError'));
  }
}

/** Las etiquetas del usuario y, si lo pide, las palabras clave: siempre las del artículo entero, también en un fragmento. */
const exportTags = () => [settings.tags, ...articleKeywords()].join(' ');

/** Exporta el texto tal como se ve: corregido u original, con imágenes o sin ellas. */
const markdown = (options) => articleMarkdown({
  article,
  authors: currentAuthors(),
  title: $('title').textContent,
  lang: currentLang().lang,
  content: images ? $('content') : removeImages($('content').cloneNode(true)),
  citation: citationStyle() && citation,
  style: citationStyle(),
  tags: exportTags(),
  corrected: view !== 'original',
  ...options,
});

function download(content, type, extension) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }));
  link.download = fileName($('title').textContent).replace(/md$/, extension);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

function downloadMarkdown() {
  download(markdown(), 'text/markdown', 'md');
}

/** La parte de la selección que cae dentro del texto del artículo, o null. */
function selectedRange() {
  const selection = getSelection();
  const content = $('content');
  if (!selection.rangeCount || !selection.getRangeAt(0).intersectsNode(content)) return null;
  const selected = selection.getRangeAt(0);
  // Rango nuevo, no cloneRange(): en Gecko el clon de la selección conserva el final antiguo tras recortarlo.
  const range = document.createRange();
  range.selectNodeContents(content);
  if (selected.compareBoundaryPoints(Range.START_TO_START, range) > 0) range.setStart(selected.startContainer, selected.startOffset);
  if (selected.compareBoundaryPoints(Range.END_TO_END, range) < 0) range.setEnd(selected.endContainer, selected.endOffset);
  return range.toString().trim() ? range : null;
}

function placeFragmentTools() {
  const tools = $('fragment');
  const range = selectedRange();
  tools.hidden = !range;
  if (!range) return;
  const box = [...range.getClientRects()].at(-1) ?? range.getBoundingClientRect();
  // Junto al final de la selección, pero siempre a la vista. En táctil, por debajo de los tiradores.
  const gap = matchMedia('(pointer: coarse)').matches ? 32 : 8;
  const top = Math.min(Math.max(box.bottom + gap, 60), innerHeight - tools.offsetHeight - 8);
  const left = Math.min(Math.max(box.right - tools.offsetWidth / 2, 8), root.clientWidth - tools.offsetWidth - 8);
  tools.style.top = `${top + scrollY}px`;
  tools.style.left = `${left + scrollX}px`;
}

/** Copia de lo seleccionado en un <blockquote>. */
function fragmentBlock(range) {
  const block = document.createElement('blockquote');
  block.lang = $('article').lang;
  block.append(range.cloneContents());
  if (!images) removeImages(block);
  for (const bar of block.querySelectorAll('.copy-tools')) bar.remove(); // botones de tablas y ecuaciones
  for (const a of block.querySelectorAll('a[href^="#"]')) a.replaceWith(...a.childNodes); // notas: fuera del artículo no llevan a nada
  return block;
}

/** Copia la selección como cita en bloque, seguida de la referencia. */
async function copyFragment() {
  const range = selectedRange();
  if (!range) return;
  const selection = getSelection();
  $('fragment').hidden = true;
  selection.removeAllRanges();
  selection.addRange(range); // se copia exactamente lo que queda seleccionado
  const text = selection.toString().replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

  const style = citationStyle() ?? 'apa';
  const parts = citeAs(style);
  const block = fragmentBlock(range);
  const reference = document.createElement(style === 'bibtex' ? 'pre' : 'p');
  reference.append(...citationNodes(parts));
  await copyAndTell('copiedFragment', `${quote(text)}\n\n${toPlain(parts)}`, block.outerHTML + reference.outerHTML);
}

let noted = null; // fragmento a la espera de la nota: al escribirla se pierde la selección

function showBuiltin(title, code) {
  $('builtinTitle').textContent = t(title);
  $('builtinCode').textContent = code;
  $('builtin').showModal();
}

function openNote() {
  const range = selectedRange();
  if (!range) return;
  noted = fragmentBlock(range);
  $('fragment').hidden = true;
  $('note').value = '';
  $('noteDialog').showModal();
}

/** Copia el fragmento como documento Markdown con metadatos, nota y cita. */
async function copyNote() {
  $('noteDialog').close();
  const style = citationStyle() ?? 'apa';
  const copied = await copyAndTell('copiedNote', markdown({ content: noted, excerpt: true, note: $('note').value, style, citation: citeAs(style) }));
  if (!copied) $('noteDialog').showModal(); // la nota sigue escrita: se puede reintentar
}

// ── Correcciones a la vista ─────────────────────────────────────────────

/** Marca los cambios con la API de resaltado, que pinta sin tocar el DOM. */
function showChanges(changes) {
  const canHighlight = Boolean(globalThis.CSS?.highlights);
  CSS.highlights?.delete('changes');
  $('view').hidden = !canHighlight;
  if (!changes || !canHighlight) return;

  const ranges = [];
  for (const [node, spans] of changes) {
    for (const { start, end } of spans) {
      const range = document.createRange();
      // Si solo se borró algo, se marca el carácter contiguo para que se vea dónde.
      const from = start === end ? Math.max(0, start - 1) : start;
      range.setStart(node, from);
      range.setEnd(node, Math.min(node.length, Math.max(end, from + 1)));
      if (!range.collapsed) ranges.push(range);
    }
  }
  $('view').options[1].textContent = t('viewChanges', String(ranges.length));
  if (view === 'changes') CSS.highlights.set('changes', new Highlight(...ranges));
}

// ── Idioma del texto y del sitio ────────────────────────────────────────

const chosenLang = () => article.langOverride ?? siteLang ?? '';

function showLangChoice() {
  const select = $('articleLang');
  const lang = chosenLang();
  // Un idioma detectado puede no estar en la lista («en», «tr»…).
  if (lang && ![...select.options].some((o) => o.value === lang)) select.add(new Option(languageNames.of(lang), lang));
  select.value = lang;
  $('siteRow').hidden = isPrivate || !host; // en privado no se deja rastro del sitio visitado
  $('rememberLabel').textContent = t('rememberSite', host);
  $('rememberSite').checked = Boolean(siteLang);
  $('rememberSite').disabled = !lang;
}

/** Aplica el idioma al artículo y, si `remember`, también al sitio. Sin idioma vuelve a lo detectado. */
async function chooseLang(lang, remember) {
  const previous = siteLang;
  article = { ...article, langOverride: lang || null, langChecked: true };
  siteLang = remember && lang ? lang : null;
  $('langNotice').hidden = true;
  repaint();
  showLangChoice();
  await Promise.all([
    updateArticle(articleId, article),
    !isPrivate && siteLang !== previous && saveSiteLang(host, siteLang),
  ]);
}

async function checkLang() {
  const { lang, source } = currentLang();
  if (article.langChecked || source === 'override' || source === 'site') return;
  const sample = [...$('content').querySelectorAll('p')].map((p) => p.textContent).join('\n').slice(0, 5000);
  if (sample.length < 200) return; // con poco texto la detección no es fiable
  const detected = suggestLang(lang, await api.i18n.detectLanguage(sample)); // local: no envía nada
  if (!detected || article.langChecked) return;
  const name = languageNames.of(detected);
  $('langNoticeText').textContent = t('langNotice', name, languageNames.of(lang));
  $('useLang').textContent = t('useLang', name);
  $('useLangSite').textContent = t('useLangSite', host);
  $('useLangSite').hidden = isPrivate || !host;
  $('useLang').onclick = () => chooseLang(detected, false);
  $('useLangSite').onclick = () => chooseLang(detected, true);
  $('keepLang').onclick = () => {
    article = { ...article, langChecked: true };
    $('langNotice').hidden = true;
    updateArticle(articleId, article);
  };
  $('langNotice').hidden = false;
}

function showMissing() {
  $('title').textContent = t('expired');
  $('panel').remove();
  for (const button of document.querySelectorAll('[popovertarget]')) button.remove();
}

function leave() {
  // Con un ancla (una nota al pie, #safe), «atrás» solo la desharía, sin salir del lector.
  if (sourceUrl && (location.hash || history.length === 1)) location.href = sourceUrl;
  else history.back();
}

// ── Panel ───────────────────────────────────────────────────────────────

function translate() {
  root.lang = t('uiLang');
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-label]')) el.setAttribute('aria-label', t(el.dataset.i18nLabel));
  for (const el of document.querySelectorAll('.bar button')) el.title = el.ariaLabel; // solo llevan icono
}

function buildPanel() {
  // Cada tema en su grupo, claros u oscuros, por orden alfabético.
  const themes = Object.keys(THEMES).sort((a, b) => t(`theme_${a}`).localeCompare(t(`theme_${b}`), uiLang));
  for (const id of ['auto', 'custom', ...themes]) {
    const label = document.createElement('label');
    const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'theme', value: id });
    const name = document.createElement('span');
    name.textContent = t(`theme_${id}`);
    if (THEMES[id]) Object.assign(label.style, { background: THEMES[id].bg, color: THEMES[id].fg });
    label.append(input, name);
    $(`${THEMES[id]?.scheme ?? 'other'}Themes`).append(label);
  }
  for (const [id, font] of Object.entries(FONTS)) {
    panel.elements.font.add(new Option(font.label ?? t(`font_${id}`), id));
  }
  const byName = LANGUAGES.map((l) => [languageNames.of(l), l]).sort((a, b) => a[0].localeCompare(b[0], uiLang));
  for (const [id, name] of Object.entries(CITATION_STYLES)) panel.elements.citation.add(new Option(name, id));
  $('articleLang').add(new Option(t('detected'), ''));
  panel.elements.fallbackLang.add(new Option(t('browserLang'), ''));
  for (const [name, lang] of byName) {
    $('articleLang').add(new Option(name, lang));
    panel.elements.fallbackLang.add(new Option(name, lang));
  }
  // Las reglas nombran sitios: desde una ventana privada no se escriben en disco.
  panel.elements.rules.readOnly = isPrivate;
  $('rulesHint').textContent = t(isPrivate ? 'rulesPrivate' : 'rulesHint');
  showLangChoice();
}

function fillPanel() {
  for (const [name, value] of Object.entries(effective())) {
    const field = panel.elements[name];
    if (!field || value === null) continue; // el espacio automático lo pone applyStyle
    if (name === 'rules' && $('rulesError').textContent) continue; // hay un borrador sin guardar
    if (field.type === 'checkbox') field.checked = value;
    else field.value = value;
  }
  $('langDefault').checked = langKey() in settings.byLang;
  $('langDefaultLabel').textContent = t('langDefault', languageNames.of(langKey()));
}

/** Solo se guardan reglas válidas; si no lo son, dice por qué. */
function checkRules(text) {
  let problem = '';
  try { parseRules(text); } catch (error) { problem = t('rulesError', error.message); }
  $('rulesError').textContent = problem;
  panel.elements.rules.setAttribute('aria-invalid', Boolean(problem));
  return !problem;
}

function repaint() {
  fillPanel();
  renderText();
  renderCitation();
  applyStyle();
}

const TEXT_SETTINGS = new Set(['quotes', 'dashes', 'ellipsis', 'spaces', 'fallbackLang']);

function onInput({ target }) {
  if (!(target.name in DEFAULTS)) return;
  if (target.name === 'rules' && !checkRules(target.value)) return;
  const value = target.type === 'checkbox' ? target.checked : target.type === 'range' ? Number(target.value) : target.value;
  const fromTheme = target.name === 'theme' && value === 'custom' ? customStart(settings, darkQuery.matches) : {};
  settings = { ...settings, ...fromTheme };
  change(target.name, value);
  if (fromTheme.customBase) fillPanel(); // los selectores de color enseñan los del tema de partida
  if (target.name === 'paragraph') change('gap', null); // cada tipo de párrafo tiene su espacio habitual
  if (TEXT_SETTINGS.has(target.name)) renderText();
  if (target.name === 'autoTags') renderKeywords();
  if (['citation', 'fallbackLang'].includes(target.name)) renderCitation();
  if (target.name === 'fallbackLang') fillPanel();
  applyStyle();
  saveSettings(settings);
}

// ── Arranque ────────────────────────────────────────────────────────────

translate();
$('close').addEventListener('click', leave);
settings = await loadSettings();
article = articleId ? await loadArticle(articleId) : null;
if (article) {
  host = new URL(article.url).hostname;
  siteLang = (await loadSites())[host] ?? null;
}
applyStyle();
darkQuery.addEventListener('change', applyStyle);
addEventListener('hashchange', applyStyle);

const url = article?.url ?? sourceUrl;
if (url) {
  $('source').href = url;
  $('source').textContent = article?.siteName ?? new URL(url).hostname;
}

if (article) {
  buildPanel();
  fillPanel();
  renderText();
  renderCitation();
  $('copyCitation').addEventListener('click', copyCitation);
  $('copyLinks').addEventListener('click', () => copyAndTell('copiedLinks', linkList(currentSources)));
  $('exportBibtex').addEventListener('click', () => download(toBibtex(currentSources, article.savedAt), 'application/x-bibtex', 'bib'));
  $('exportRis').addEventListener('click', () => download(toRis(currentSources, article.savedAt), 'application/x-research-info-systems', 'ris'));
  $('copyMarkdown').addEventListener('click', () => {
    $('exportMenu').hidePopover();
    copyAndTell('copiedMarkdown', markdown());
  });
  $('downloadMarkdown').addEventListener('click', () => {
    $('exportMenu').hidePopover();
    downloadMarkdown();
  });
  let selectionTimer;
  document.addEventListener('selectionchange', () => {
    clearTimeout(selectionTimer);
    selectionTimer = setTimeout(placeFragmentTools, 150);
  });
  // Copiar entera una página de pago es dudoso: solo se ofrecen fragmentos.
  $('copyMarkdown').hidden = $('downloadMarkdown').hidden = Boolean(article.paywalled);
  $('paywalled').hidden = !article.paywalled;
  $('fragment').addEventListener('mousedown', (e) => e.preventDefault()); // que el clic no deshaga la selección
  $('copyFragment').addEventListener('click', copyFragment);
  $('noteFragment').addEventListener('click', openNote);
  $('copyNote').addEventListener('click', copyNote);
  $('cancelNote').addEventListener('click', () => $('noteDialog').close());
  $('citationAuthors').addEventListener('input', ({ target }) => {
    article = { ...article, authors: target.value };
    renderCitation();
    updateArticle(articleId, article);
  });
  $('readabilityInfo').addEventListener('keydown', (e) => { if (e.key === 'Escape') e.target.blur(); });
  panel.addEventListener('input', onInput);
  $('advanced').addEventListener('input', onInput);
  $('openAdvanced').addEventListener('click', () => $('advanced').showModal());
  $('closeAdvanced').addEventListener('click', () => $('advanced').close());
  $('showCss').addEventListener('click', () => {
    const { sheet } = document.querySelector('link[href="reader.css"]');
    showBuiltin('builtinCss', [...sheet.cssRules].map((rule) => rule.cssText).join('\n'));
  });
  $('showRules').addEventListener('click', () => showBuiltin('builtinRules', JSON.stringify(globalThis.siteRules, null, 2)));
  $('closeBuiltin').addEventListener('click', () => $('builtin').close());
  // Cambios hechos en otro lector: sin esto, el siguiente guardado de este los desharía.
  api.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes.settings || document.hasFocus()) return; // con el foco, el cambio es propio
    const previous = settings;
    settings = { ...DEFAULTS, ...changes.settings.newValue };
    const changed = (name) => settings[name] !== previous[name];
    fillPanel();
    // Recomponer el texto es lento: mover un control en un lector no debe bloquear los demás.
    if ([...TEXT_SETTINGS].some(changed)) renderText();
    else if (changed('autoTags')) renderKeywords();
    if (['citation', 'fallbackLang'].some(changed)) renderCitation();
    applyStyle();
  });
  panel.addEventListener('submit', (e) => e.preventDefault());
  $('articleLang').addEventListener('change', ({ target }) => chooseLang(target.value, $('rememberSite').checked));
  $('rememberSite').addEventListener('change', ({ target }) => chooseLang(chosenLang(), target.checked));
  $('langDefault').addEventListener('change', ({ target }) => {
    const now = effective();
    saveByLang(target.checked && Object.fromEntries(LANG_SETTINGS.map((name) => [name, now[name]])));
    fillPanel();
    applyStyle();
    saveSettings(settings);
  });
  $('view').addEventListener('change', ({ target }) => {
    view = target.value;
    renderText();
  });
  $('images').addEventListener('click', () => {
    images = !images;
    $('images').setAttribute('aria-pressed', images);
    $('article').classList.toggle('no-images', !images);
  });
  $('reset').addEventListener('click', () => {
    settings = { ...DEFAULTS, css: settings.css, rules: settings.rules, tags: settings.tags }; // lo escrito a mano no se puede recuperar
    repaint();
    saveSettings(settings);
  });
  checkLang().catch((error) => console.warn('ReadBetter: no se pudo detectar el idioma', error));
} else showMissing();
