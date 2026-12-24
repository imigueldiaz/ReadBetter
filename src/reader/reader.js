import { DEFAULTS, loadSettings, saveSettings, loadArticle, updateArticle, loadSites, saveSiteLang } from './store.js';
import { THEMES, FONTS, themeColors } from './themes.js';
import { safeFragment } from './content.js';
import { CITATION_STYLES, cite, guessAuthors, toPlain } from './citation.js';
import { typeset } from '../typography/typeset.js';
import { resolveLang, suggestLang } from '../typography/language.js';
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
const isPrivate = Boolean(api.extension?.inIncognitoContext);

const uiLang = api.i18n.getUILanguage();
const languageNames = new Intl.DisplayNames([uiLang], { type: 'language' });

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

function applyStyle() {
  const colors = themeColors(settings, darkQuery.matches);
  root.style.colorScheme = colors.scheme;
  for (const name of ['bg', 'fg', 'muted', 'link', 'line']) root.style.setProperty(`--${name}`, colors[name]);
  root.style.setProperty('--font', (FONTS[settings.font] ?? FONTS.literata).stack);
  root.style.setProperty('--size', `${settings.size}px`);
  root.style.setProperty('--width', `${settings.width}ch`);
  root.style.setProperty('--leading', settings.leading);
  $('custom').hidden = settings.theme !== 'custom';
  if (!article) return;

  const { layout } = profileFor(currentLang().lang);
  const indented = settings.paragraph === 'indent' || (settings.paragraph === 'auto' && layout.indent !== null);
  const justified = settings.align === 'justify' || (settings.align === 'auto' && layout.justify);
  const main = $('article');
  const gap = settings.gap ?? (indented ? 0 : 1);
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
  $('content').replaceChildren(safeFragment(article.content, { embedLabel: t('embed') }));
  showChanges(view === 'original' ? null : typeset(main, lang, settings));
  document.title = $('title').textContent;
  $('langHint').textContent = t(`lang_${source}`, languageNames.of(lang));
}

// ── Cita ────────────────────────────────────────────────────────────────

let citation = [];

function renderCitation() {
  const style = settings.citation in CITATION_STYLES ? settings.citation : null;
  $('citation').hidden = !style;
  $('copyStatus').textContent = '';
  if (!style) return;
  const authors = article.authors ?? guessAuthors(article.byline, { siteName: article.siteName, lang: currentLang().lang });
  if (document.activeElement !== $('citationAuthors')) $('citationAuthors').value = authors;
  citation = cite(style, { ...article, authors, accessedAt: article.savedAt }, t('uiLang'));
  $('citationTitle').textContent = `${t('citation')} (${CITATION_STYLES[style]})`;
  $('citationText').classList.toggle('code', style === 'bibtex');
  $('citationText').replaceChildren(...citation.map((part) => {
    if (typeof part === 'string') return part;
    const italic = document.createElement('i');
    italic.textContent = part.i;
    return italic;
  }));
}

/** Copia con formato (para conservar la cursiva en un procesador de textos) y como texto simple. */
async function copyCitation() {
  try {
    const blobs = { 'text/plain': new Blob([toPlain(citation)], { type: 'text/plain' }) };
    if (settings.citation !== 'bibtex') blobs['text/html'] = new Blob([$('citationText').innerHTML], { type: 'text/html' });
    await navigator.clipboard.write([new ClipboardItem(blobs)]);
    $('copyStatus').textContent = t('copied');
  } catch (error) {
    console.warn('ReadBetter: no se pudo copiar', error);
    getSelection().selectAllChildren($('citationText'));
    $('copyStatus').textContent = t('copyFailed');
  }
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
  renderText();
  renderCitation();
  applyStyle();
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
  document.querySelector('[popovertarget]').remove();
}

function leave() {
  if (history.length > 1) history.back();
  else if (sourceUrl) location.href = sourceUrl;
}

// ── Panel ───────────────────────────────────────────────────────────────

function translate() {
  root.lang = t('uiLang');
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-label]')) el.setAttribute('aria-label', t(el.dataset.i18nLabel));
}

function buildPanel() {
  for (const id of ['auto', ...Object.keys(THEMES), 'custom']) {
    const label = document.createElement('label');
    const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'theme', value: id });
    const name = document.createElement('span');
    name.textContent = t(`theme_${id}`);
    if (THEMES[id]) Object.assign(label.style, { background: THEMES[id].bg, color: THEMES[id].fg });
    label.append(input, name);
    $('themes').append(label);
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
  showLangChoice();
}

function fillPanel() {
  for (const [name, value] of Object.entries(settings)) {
    const field = panel.elements[name];
    if (!field) continue;
    if (field.type === 'checkbox') field.checked = value;
    else field.value = value;
  }
}

const TEXT_SETTINGS = new Set(['quotes', 'dashes', 'ellipsis', 'spaces', 'fallbackLang']);

function onInput({ target }) {
  if (!(target.name in DEFAULTS)) return;
  const value = target.type === 'checkbox' ? target.checked : target.type === 'range' ? Number(target.value) : target.value;
  settings = { ...settings, [target.name]: value };
  if (target.name === 'paragraph') settings.gap = null; // cada tipo de párrafo tiene su espacio habitual
  if (TEXT_SETTINGS.has(target.name)) renderText();
  if (['citation', 'fallbackLang'].includes(target.name)) renderCitation();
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
  $('citationAuthors').addEventListener('input', ({ target }) => {
    article = { ...article, authors: target.value };
    renderCitation();
    updateArticle(articleId, article);
  });
  panel.addEventListener('input', onInput);
  panel.addEventListener('submit', (e) => e.preventDefault());
  $('articleLang').addEventListener('change', ({ target }) => chooseLang(target.value, $('rememberSite').checked));
  $('rememberSite').addEventListener('change', ({ target }) => chooseLang(chosenLang(), target.checked));
  $('view').addEventListener('change', ({ target }) => {
    view = target.value;
    renderText();
  });
  $('reset').addEventListener('click', () => {
    settings = { ...DEFAULTS };
    fillPanel();
    renderText();
    renderCitation();
    applyStyle();
    saveSettings(settings);
  });
  checkLang().catch((error) => console.warn('ReadBetter: no se pudo detectar el idioma', error));
} else showMissing();
