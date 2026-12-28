// Aplica las pasadas al DOM sin perder el marcado: cada bloque se lee como un único texto,
// de modo que «una <em>cita</em>» se entiende entera aunque ocupe varios nodos.
import { PASSES, OPAQUE, BREAK } from './passes.js';
import { profileFor, QUOTE_STYLES } from './profiles.js';
import { baseLang, normalizeLang } from './language.js';

const INLINE = new Set('A ABBR ACRONYM B BDI BDO BIG CITE DATA DEL DFN EM FONT I INS LABEL MARK NOBR Q RB RTC RUBY S SMALL SPAN STRIKE STRONG SUB SUP TIME U WBR'.split(' '));
const SKIP = new Set('AUDIO BUTTON CANVAS CODE IMG KBD MATH OBJECT PICTURE PRE RP RT SAMP SCRIPT STYLE SVG TEXTAREA TT VAR VIDEO'.split(' '));

/** options: { quotes: 'auto'|'keep'|estilo, dashes, ellipsis, spaces: boolean } */
function planFor(lang, options) {
  let profile = profileFor(lang);
  const style = QUOTE_STYLES[options.quotes];
  if (style && profile.quotes) profile = { ...profile, quotes: style };
  const names = Object.keys(PASSES).filter((n) => (n === 'quotes' ? options.quotes !== 'keep' : options[n] !== false));
  return { profile, passes: names.map((n) => PASSES[n]) };
}

/** Anota [from, from + length) como cambiado y desplaza lo ya anotado en el nodo. */
function recordChange(changes, node, from, to, length) {
  const shift = length - (to - from);
  let merged = { start: from, end: from + length };
  const rest = [];
  for (const span of changes.get(node) ?? []) {
    if (span.end < from || (span.end === from && span.start < span.end)) rest.push(span);
    else if (span.start >= to && span.start > from) rest.push({ start: span.start + shift, end: span.end + shift });
    else merged = { start: Math.min(span.start, merged.start), end: Math.max(span.end + shift, merged.end) };
  }
  changes.set(node, [...rest, merged]);
}

function applyEdits(segments, edits, changes) {
  for (const e of [...edits].reverse()) {
    let inserted = false;
    const touched = segments.filter((s) => s.node && (e.start === e.end
      ? s.start < e.start && e.start <= s.end
      : s.start < e.end && e.start < s.end));
    // Una inserción justo después de código u otro tramo intocable va al nodo que empieza ahí.
    if (!touched.length && e.start === e.end) {
      const next = segments.find((s) => s.node && s.start === e.start && s.end > s.start);
      if (next) touched.push(next);
    }
    // De izquierda a derecha: el primer nodo recibe el reemplazo y los demás solo pierden texto.
    for (const s of touched) {
      const from = Math.max(e.start, s.start) - s.start;
      const to = Math.min(e.end, s.end) - s.start;
      const data = s.node.data;
      const text = inserted ? '' : e.text;
      s.node.data = data.slice(0, from) + text + data.slice(to);
      recordChange(changes, s.node, from, to, text.length);
      inserted = true;
    }
  }
}

function typesetRun(run, plan, context, changes) {
  for (const pass of plan.passes) {
    let text = '';
    const segments = run.map((item) => {
      const start = text.length;
      text += item.node ? item.node.data : item.char;
      return { node: item.node, start, end: text.length };
    });
    if (!text.trim()) return;
    applyEdits(segments, pass(text, plan.profile, context), changes);
  }
}

/** Corrige el texto de `root` y devuelve un Map: nodo de texto → tramos cambiados (vacíos si solo se borró). */
export function typeset(root, lang, options = {}) {
  const changes = new Map();
  const plans = new Map();
  let run = [];

  const flush = (block, blockLang) => {
    if (run.some((item) => item.node)) {
      if (!plans.has(blockLang)) plans.set(blockLang, planFor(blockLang, options));
      const dialogue = /^(P|DIV)$/.test(block.tagName) && !block.closest('blockquote, figure, li');
      typesetRun(run, plans.get(blockLang), { dialogue }, changes);
    }
    run = [];
  };

  const visit = (parent, block, blockLang) => {
    for (const node of [...parent.childNodes]) {
      if (node.nodeType === 3) { run.push({ node }); continue; }
      if (node.nodeType !== 1) continue;
      const tag = node.tagName.toUpperCase();
      const own = normalizeLang(node.getAttribute('lang'));
      if (tag === 'BR') run.push({ char: BREAK });
      else if (SKIP.has(tag)) run.push({ char: OPAQUE });
      else if (INLINE.has(tag)) {
        if (own && baseLang(own) !== baseLang(blockLang)) run.push({ char: OPAQUE });
        else visit(node, block, blockLang);
      } else {
        flush(block, blockLang);
        visit(node, node, own ?? blockLang);
        flush(node, own ?? blockLang);
      }
    }
  };

  visit(root, root, lang);
  flush(root, lang);
  return changes;
}
