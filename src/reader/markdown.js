// Convierte a Markdown (CommonMark con tablas de GitHub) un árbol DOM ya saneado. No modifica el árbol.
// Donde Markdown no llega se usa HTML en línea, que el formato admite.
import { cleanUrl, isoDate, natural, parseAuthors, parseDate, localDate } from './citation.js';

const BLOCKS = new Set('address article aside blockquote center dd details div dl dt fieldset figcaption figure footer h1 h2 h3 h4 h5 h6 header hr li main nav ol p pre section summary table ul'.split(' '));
const MARKS = { em: '*', i: '*', cite: '*', dfn: '*', strong: '**', b: '**', del: '~~', s: '~~', strike: '~~' };
const TAGS = { '*': 'em', '**': 'strong', '~~': 'del' };
const AS_HTML = new Set(['sup', 'sub', 'q', 'kbd', 'mark']);
const SPACE = /[ \t\r\n\f]+/g; // \s incluiría los espacios duros, que hay que conservar
const BREAK = '\\\n';

const isElement = (node) => node.nodeType === 1;
const isBlock = (node) => isElement(node) && (BLOCKS.has(node.localName)
  || (node.localName !== 'a' && [...node.childNodes].some(isBlock)));
const longestRun = (text) => Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length));
const indent = (text, prefix) => text.replace(/\n(?!\n)/g, `\n${prefix}`);

// ── Texto ───────────────────────────────────────────────────────────────

const escapeSigns = (text) => text
  .replace(/[\\*`[\]<~]/g, '\\$&')
  .replace(/(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu, '\\_')
  .replace(/(\$|^)\{/g, '$1\\{') // SilverBullet ejecuta ${…}; el $ puede venir del nodo anterior
  .replace(/&(?=#?\w+;|$)/g, '\\&'); // o al final del nodo: el resto de la entidad puede ir en el siguiente

const URLS = /(https?:\/\/(?:\([^\s<>()]*\)|[^\s<>()])*(?:\([^\s<>()]*\)|[^\s<>().,;:!?'"»”’*\]\\]))/;

const autolink = (url) => `<${url.replaceAll('{', '%7B')}>`;

/** Una dirección suelta no admite signos escapados: si los necesita, va entre < >. */
const escapeText = (text) => text.split(URLS)
  .map((part, i) => (i % 2 && escapeSigns(part) !== part ? autolink(part) : escapeSigns(part))).join('');

/** Signos que solo significan algo a principio de línea. */
const escapeStart = (text) => text
  .replace(/^(?:>|[-+](?=\s|$)|#{1,6}(?=\s|$)|-{2,}\s*$|=+\s*$)/gm, '\\$&')
  .replace(/^(\d{1,9})([.)])(?=\s|$)/gm, '$1\\$2');

/** En una sola línea y sin un $ suelto que cierre la fórmula. SilverBullet ejecutaría ${…}. */
const formula = (tex) => `$${tex.replace(SPACE, ' ').trim().replace(/\\[^]|\$/g, (m) => (m === '$' ? '\\$' : m))}$`.replaceAll('${', '$\\relax{');

const target = (url) => url.trim().replace(/[\s()<>{}\\]/g, (c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0').toUpperCase()}`);
const isWeb = (url) => /^(?:https?|mailto):/i.test(url ?? '');

function code(text) {
  const clean = text.replace(SPACE, ' ');
  if (!clean.trim()) return '';
  const fence = '`'.repeat(longestRun(clean) + 1);
  const pad = /^`|`$/.test(clean) ? ' ' : '';
  return fence + pad + clean + pad + fence;
}

/** Cada pieza es texto, o { mark, text } si va resaltada y depende de lo que tenga al lado. */
function pieces(node) {
  if (node.nodeType === 3) return [escapeText(node.data.replace(SPACE, ' '))];
  if (!isElement(node)) return [];
  const name = node.localName;
  const attr = (key) => node.getAttribute(key);
  if (name === 'br') return [BREAK];
  if (name === 'hr') return [' '];
  if (name === 'code' || name === 'samp' || name === 'tt' || name === 'pre') return [code(node.textContent)];
  if (name === 'img') return isWeb(attr('src')) ? [`![${escapeText((attr('alt') ?? '').replace(SPACE, ' ').trim())}](${target(attr('src'))})`] : [];
  if (name === 'video' || name === 'audio') {
    const src = attr('src') ?? node.querySelector('source')?.getAttribute('src');
    return isWeb(src) ? [`<${target(src)}>`] : [];
  }
  if (name === 'math') return attr('alttext') ? [formula(attr('alttext'))] : [escapeText(node.textContent.replace(SPACE, ' '))];

  if (!(name in MARKS) && name !== 'a' && !AS_HTML.has(name)) {
    const inner = [...node.childNodes].flatMap(pieces);
    return isBlock(node) ? [' ', ...inner, ' '] : inner;
  }
  // Negrita dentro de negrita: basta con la de fuera.
  const same = Object.keys(MARKS).filter((key) => MARKS[key] === MARKS[name]).join();
  if (name in MARKS && node.parentNode.closest(same)) return [...node.childNodes].flatMap(pieces);
  // Los espacios y saltos de los extremos salen fuera: «** a**» no es negrita. Dentro no cabe un cambio de párrafo.
  const [, before, text, after] = inline(node).replace(/(?:\\\n *){2,}/g, BREAK).match(/^((?: |\\\n)*)([^]*?)((?: |\\\n)*)$/);
  if (!text) return [before];
  if (name === 'a') {
    if (!isWeb(attr('href'))) return [before, text, after];
    const label = text.replace(/<(https?:[^>]+)>/g, (_, url) => escapeSigns(url)); // un enlace no puede contener otro
    return [before, `[${label}](${target(attr('href'))})`, after];
  }
  return [before, AS_HTML.has(name) ? `<${name}>${text}</${name}>` : { mark: MARKS[name], text }, after];
}

const isWord = (char) => /[^\s\p{P}\p{S}]/u.test(char ?? '');

function join(list) {
  const parts = list.filter((p) => p !== '');
  let out = '';
  parts.forEach((part, i) => {
    if (typeof part === 'string') {
      const text = /(?:^|[ \n])$/.test(out) ? part.replace(/^ +/, '') : part;
      // «¡Mira!» seguido de un enlace se leería como una imagen.
      if (out.endsWith('!') && text.startsWith('[')) out = `${out.slice(0, -1)}\\!`;
      if (out.endsWith('`') && text.startsWith('`')) out += '<!-- -->'; // dos fragmentos de código pegados
      out += text;
      return;
    }
    const { mark, text } = part;
    const next = parts[i + 1]?.text ?? parts[i + 1] ?? '';
    // CommonMark no reconoce la marca entre un signo y una letra («**Nota:**texto») ni pegada a otra.
    const opens = !out.endsWith(mark[0]) && (isWord(text[0]) || !isWord(out.at(-1)));
    const closes = isWord(text.at(-1)) || !isWord(next[0]);
    out += opens && closes ? mark + text + mark : `<${TAGS[mark]}>${text}</${TAGS[mark]}>`;
  });
  return out;
}

const inline = (node) => join([...node.childNodes].flatMap(pieces));
const oneLine = (text) => text.replaceAll(BREAK, ' ').replace(/ +/g, ' ').trim();

// ── Bloques ─────────────────────────────────────────────────────────────

function paragraphs(text) {
  return text.split(/(?:\\\n *){2,}/) // dos saltos seguidos hacen las veces de párrafo
    .map((p) => escapeStart(p.replace(/^ *(?:\\\n *)+|(?:\\\n *)+$/g, '').trim()))
    .filter(Boolean);
}

function rawText(node) {
  if (node.nodeType === 3) return node.data;
  return node.localName === 'br' ? '\n' : [...node.childNodes].map(rawText).join('');
}

function list(node) {
  const ordered = node.localName === 'ol';
  let number = Number.parseInt(node.getAttribute('start') ?? '1', 10);
  if (!(number >= 0)) number = 1;
  const items = [];
  for (const child of [...node.childNodes].filter(isElement)) {
    // Una lista anidada fuera de su <li> es HTML incorrecto, pero frecuente: pertenece al elemento anterior.
    if (child.localName !== 'li' && items.length) items.at(-1).push(...block(child));
    else {
      const content = blocks(child);
      if (content.length) items.push(content);
    }
  }
  const isList = (text) => /^(?:- |\d+\. )/.test(text);
  const tight = items.every((content) => content.slice(1).every(isList));
  const lines = items.map((content) => {
    const marker = ordered ? `${number++}. ` : '- ';
    return marker + indent(content.join(tight ? '\n' : '\n\n'), ' '.repeat(marker.length));
  });
  return lines.length ? [lines.join(tight ? '\n' : '\n\n')] : [];
}

function table(node) {
  const own = (selector) => [...node.querySelectorAll(selector)].filter((el) => el.closest('table') === node);
  const rows = own('tr');
  const cellsOf = (row) => [...row.childNodes].filter((c) => c.localName === 'td' || c.localName === 'th');
  const single = rows.every((row) => cellsOf(row).length < 2);
  if (single || node.querySelector('table')) return own('caption, td, th').flatMap(blocks); // es maquetación, no datos

  const grid = rows.map(() => []);
  rows.forEach((row, y) => {
    let x = 0;
    for (const cell of cellsOf(row)) {
      while (grid[y][x] !== undefined) x++;
      const span = (key) => Math.min(100, Math.max(1, Number.parseInt(cell.getAttribute(key) ?? '1', 10) || 1));
      const [width, height] = [span('colspan'), span('rowspan')];
      const text = inline(cell).replace(/^(?: |\\\n)+|(?: |\\\n)+$/g, '').replaceAll(BREAK, '<br>').replace(/\|/g, '\\|');
      // Markdown no combina celdas: el contenido va en la primera y las demás quedan vacías.
      for (let dy = 0; dy < height && y + dy < rows.length; dy++) {
        for (let dx = 0; dx < width; dx++) grid[y + dy][x + dx] = dy || dx ? '' : text;
      }
      x += width;
    }
  });
  const width = Math.max(...grid.map((row) => row.length));
  const line = (row) => `| ${Array.from({ length: width }, (_, i) => row[i] ?? '').join(' | ')} |`;
  const hasHead = cellsOf(rows[0]).every((c) => c.localName === 'th') || rows[0].parentNode.localName === 'thead';
  const head = hasHead ? grid.shift() : [];
  return [...own('caption').flatMap(blocks), [line(head), line(Array(width).fill('---')), ...grid.map(line)].join('\n')];
}

function block(node) {
  const name = node.localName;
  if (/^h[1-6]$/.test(name)) {
    const text = oneLine(inline(node));
    return text ? [`${'#'.repeat(name[1])} ${text.replace(/#+$/, '\\$&')}`] : [];
  }
  if (name === 'ul' || name === 'ol') return list(node);
  if (name === 'table') return table(node);
  if (name === 'hr') return ['---'];
  if (name === 'dt') {
    const text = oneLine(inline(node));
    return text ? [join([{ mark: '**', text }])] : [];
  }
  if (name === 'blockquote') {
    const inner = blocks(node);
    return inner.length ? [quote(inner.join('\n\n'))] : [];
  }
  if (name === 'pre') {
    const text = rawText(node).replace(/^\n|\s+$/g, '');
    const fence = '`'.repeat(Math.max(3, longestRun(text) + 1));
    return text ? [`${fence}\n${text}\n${fence}`] : [];
  }
  return blocks(node);
}

function blocks(node) {
  const out = [];
  let run = [];
  const flush = () => {
    out.push(...paragraphs(join(run)));
    run = [];
  };
  for (const child of node.childNodes) {
    if (isBlock(child)) {
      flush();
      out.push(...block(child));
    } else run.push(...pieces(child));
  }
  flush();
  return out;
}

export const quote = (text) => text.split('\n').map((line) => (line ? `> ${line}` : '>')).join('\n');
export const toMarkdown = (node) => blocks(node).join('\n\n');

// ── Documento ───────────────────────────────────────────────────────────

function citationMarkdown(parts, style) {
  if (style === 'bibtex') return `\`\`\`bibtex\n${parts.join('')}\n\`\`\``;
  return escapeStart(join(parts.map((part) => (part.i ? { mark: '*', text: escapeText(part.i) }
    : part.split(/(https?:\/\/\S+?)(?=[.,]?(?:\s|$))/).map((s, i) => (i % 2 ? autolink(s) : escapeText(s))).join('')))));
}

/**
 * Documento completo: metadatos YAML, título, texto y, si las hay, nota y cita.
 * Con `excerpt`, `content` es solo un fragmento y va como cita en bloque. La nota es del usuario: no se escapa.
 */
export function articleMarkdown({ article, authors, title, lang, content, citation, style, tags = '', corrected = true, excerpt = false, note = '' }) {
  const published = parseDate(article.academic?.date) ?? parseDate(article.published);
  // Una cadena JSON es también una cadena YAML.
  const string = (value) => JSON.stringify(value).replaceAll('${', '$\\u007b');
  const heading = title.replace(SPACE, ' ').trim();
  const meta = {
    title: string(article.title),
    // Título que muestra SilverBullet en lugar del nombre de la página.
    displayName: heading && string(heading),
    author: string(parseAuthors(authors).map(natural)),
    site: article.siteName && string(article.siteName),
    published: published && string(isoDate(published)),
    journal: article.academic?.journal && string(article.academic.journal),
    doi: article.academic?.doi && string(article.academic.doi),
    source: string(cleanUrl(article.url)),
    accessed: string(isoDate(localDate(article.savedAt))),
    lang: string(lang),
    license: isWeb(article.license) && string(article.license),
    content: excerpt ? 'excerpt' : 'full',
    typography: corrected ? 'corrected' : 'original',
    // Sin repetidas, aunque cambien las mayúsculas: queda la primera.
    tags: string(tags.split(/[\s,#]+/).filter((tag, i, all) => tag && all.findIndex((other) => other.toLowerCase() === tag.toLowerCase()) === i)),
  };
  const front = Object.entries(meta).filter(([, v]) => v && v !== '[]').map(([k, v]) => `${k}: ${v}`).join('\n');
  const parts = [`---\n${front}\n---`, `# ${escapeText(heading)}`, excerpt ? quote(toMarkdown(content)) : toMarkdown(content), note.trim()];
  if (citation) parts.push('---', citationMarkdown(citation, style));
  return `${parts.filter(Boolean).join('\n\n')}\n`;
}

/** Nombre de archivo válido en Windows, macOS y Linux. */
export function fileName(title) {
  const clean = [...title.replace(/[\p{Cc}<>:"/\\|?*]+/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, 100).join('').replace(/^\.+|[. ]+$/g, '');
  return `${!clean || /^(?:con|prn|aux|nul|com\d|lpt\d)$/i.test(clean) ? `ReadBetter ${clean}`.trim() : clean}.md`;
}
