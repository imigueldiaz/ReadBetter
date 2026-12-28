import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { cite } from '../src/reader/citation.js';
import { articleMarkdown, fileName, quote, toMarkdown } from '../src/reader/markdown.js';

const parseHTML = (html) => new JSDOM(html).window;

const dom = (html) => parseHTML(`<html><body><div id="c">${html}</div></body></html>`).document.querySelector('#c');
const md = (html) => toMarkdown(dom(html));
const cases = (name, list) => test(name, () => {
  for (const [html, expected] of list) assert.equal(md(html), expected, html);
});

cases('texto y énfasis', [
  ['<p>Uno\n   dos</p>\n<p>Tres</p>', 'Uno dos\n\nTres'],
  ['<p>a <em>b</em> <strong> c </strong>d</p>', 'a *b* **c** d'],
  ['<p><b><i>a</i></b></p>', '***a***'],
  ['<p>—<em>hola</em>—</p>', '—*hola*—'],
  ['<p><b>Nota:</b>texto</p>', '<strong>Nota:</strong>texto'],
  ['<p><b>Nota:</b> texto</p>', '**Nota:** texto'],
  ['<p><b>a <strong>b</strong></b></p>', '**a b**'],
  ['<p><i>a</i><i>b</i></p>', '*a*<em>b</em>'],
  ['<p>50\u00a0% y «\u202fa\u202f»</p>', '50\u00a0% y «\u202fa\u202f»'],
  ['<p>x<sup>2</sup> <del>no</del></p>', 'x<sup>2</sup> ~~no~~'],
  ['<p>a<br>b<br></p>', 'a\\\nb'],
  ['<p>a<br><br>b</p>', 'a\n\nb'],
  ['<p><b>a<br></b>b <i>c<br><br>d</i></p>', '**a**\\\nb *c\\\nd*'],
  ['<div>suelto <span><p>dentro</p></span> fin</div>', 'suelto\n\ndentro\n\nfin'],
]);
cases('signos con significado en Markdown', [
  ['<p>2 * 3 * 4 [1] snake_case _x_ `a` &lt;b> \\ &amp;amp;</p>', '2 \\* 3 \\* 4 \\[1\\] snake_case \\_x\\_ \\`a\\` \\<b> \\\\ \\&amp;'],
  ['<p>- Hola</p><p># uno</p><p>1. dos</p><p>> tres</p>', '\\- Hola\n\n\\# uno\n\n1\\. dos\n\n\\> tres'],
  ['<p>—Hola - dijo</p><p>#hashtag</p><p>1.5 km</p><p>-5 °C</p>', '—Hola - dijo\n\n#hashtag\n\n1.5 km\n\n-5 °C'],
  ['<p>a<br>---</p>', 'a\\\n\\---'],
]);
cases('expresiones de SilverBullet: no deben ejecutarse', [
  ['<p>a ${x()} b</p>', 'a $\\{x()} b'],
  ['<p>a <span>$</span><span>{x()}</span></p>', 'a $\\{x()}'],
  ['<p>5 $ {a} $x</p>', '5 $ {a} $x'],
  ['<p><a href="https://a.es/${x}">a</a> https://a.es/${x}</p>', '[a](https://a.es/$%7Bx%7D) <https://a.es/$%7Bx}>'],
  ['<p><math alttext="{\\displaystyle x}"></math></p>', '$\\relax{\\displaystyle x}$'],
  ['<p>a <math alttext="x\n  \\text{si $y$ \\$ ${z}}"></math> b</p>', 'a $x \\text{si \\$y\\$ \\$ \\$\\relax{z}}$ b'],
]);
cases('enlaces e imágenes', [
  ['<p><a href="https://a.es/x_(y)">a <b>b</b></a>.</p>', '[a **b**](https://a.es/x_%28y%29).'],
  ['<p>¡Mira!<a href="https://a.es/">esto</a></p>', '¡Mira\\![esto](https://a.es/)'],
  ['<p>En https://a.es/~x_(y) y https://a.es/b_c.</p>', 'En <https://a.es/~x_(y)> y https://a.es/b_c.'],
  ['<p><a href="https://a.es/~x">https://a.es/~x</a></p>', '[https://a.es/\\~x](https://a.es/~x)'],
  ['<p>nota<sup><a href="#user-content-1">1</a></sup></p>', 'nota<sup>1</sup>'],
  ['<figure><img src="https://a.es/i.png" alt="Un [gato]"><figcaption>Pie</figcaption></figure>', '![Un \\[gato\\]](https://a.es/i.png)\n\nPie'],
  ['<p><img src="data:image/png;base64,AA" alt="x">a</p>', 'a'],
  ['<a href="https://a.es/"><h3>T</h3><p>P</p></a>', '[T P](https://a.es/)'],
]);
cases('bloques', [
  ['<h2>Uno <br>dos</h2><hr><blockquote><p>a</p><p>b</p></blockquote>', '## Uno dos\n\n---\n\n> a\n>\n> b'],
  ['<ul><li>a<ul><li>b</li></ul></li><li>c</li></ul>', '- a\n  - b\n- c'],
  ['<ul><li>a</li><ul><li>b</li></ul></ul>', '- a\n  - b'],
  ['<ol start="9"><li><p>a</p><p>b</p></li><li>c</li></ol>', '9. a\n\n   b\n\n10. c'],
  ['<pre><code>si `a`\n\n  b\n</code></pre>', '```\nsi `a`\n\n  b\n```'],
  ['<pre>a<br>```</pre>', '````\na\n```\n````'],
  ['<p><code>a`b</code> <code>`</code></p>', '``a`b`` `` ` ``'],
  ['<p><code>a</code><code>b</code></p>', '`a`<!-- -->`b`'],
  ['<dl><dt>T</dt><dd>D</dd></dl>', '**T**\n\nD'],
]);
cases('tablas', [
  ['<table><tr><th>A</th><th>B</th></tr><tr><td>1|2</td><td>x<br>y</td></tr></table>', '| A | B |\n| --- | --- |\n| 1\\|2 | x<br>y |'],
  ['<table><tr><td rowspan="2">a</td><td>b</td></tr><tr><td>c</td></tr><tr><td colspan="2">d</td></tr></table>',
    '|  |  |\n| --- | --- |\n| a | b |\n|  | c |\n| d |  |'],
  ['<table><tr><td><p>uno</p><p>dos</p></td></tr></table>', 'uno\n\ndos'],
]);

test('documento con metadatos y cita', () => {
  const article = { title: 'El "caso" *A*', siteName: 'El País', published: '2026-12-20T10:00:00Z', url: 'https://a.es/b_c?utm_source=x', savedAt: new Date(2026, 11, 24, 12).getTime() };
  const authors = 'García Márquez, Gabriel';
  const make = (style) => articleMarkdown({ article, authors, title: 'El «caso» *A*', lang: 'es', content: dom('<p>Hola</p>'), style, citation: style && cite(style, { ...article, authors, accessedAt: article.savedAt }, 'es') });
  const head = `---
title: "El \\"caso\\" *A*"
displayName: "El «caso» *A*"
author: ["Gabriel García Márquez"]
site: "El País"
published: "2026-12-20"
source: "https://a.es/b_c"
accessed: "2026-12-24"
lang: "es"
content: full
typography: corrected
---

# El «caso» \\*A\\*

Hola
`;
  assert.equal(make(null), head);
  assert.equal(make('apa'), `${head}
---

García Márquez, G. (2026, 20 de diciembre). *El "caso" \\*A\\**. El País. <https://a.es/b_c>
`);
  assert.match(make('chicago'), /<https:\/\/a\.es\/b_c>\.\n$/);
  assert.match(make('bibtex'), /\n```bibtex\n@online\{[^]+\}\n```\n$/);
});
test('fragmento con nota, licencia y etiquetas', () => {
  const article = { title: 'T ${x}', siteName: 'S', url: 'https://a.es/', savedAt: new Date(2026, 11, 24, 12).getTime(), license: 'https://creativecommons.org/licenses/by/4.0/' };
  const make = (changes) => articleMarkdown({ article, title: ' T ${y}', lang: 'es', content: dom('<p>Uno</p><p>Dos</p>'), tags: '#captura, ia', corrected: false, excerpt: true, note: ' Mi *nota*\n', ...changes });
  assert.equal(make(), `---
title: "T $\\u007bx}"
displayName: "T $\\u007by}"
site: "S"
source: "https://a.es/"
accessed: "2026-12-24"
lang: "es"
license: "https://creativecommons.org/licenses/by/4.0/"
content: excerpt
typography: original
tags: ["captura","ia"]
---

# T $\\{y}

> Uno
>
> Dos

Mi *nota*
`);
  assert.doesNotMatch(make({ article: { ...article, license: 'javascript:alert(1)' } }), /license/);
});
test('cita en bloque', () => assert.equal(quote('a\n\nb'), '> a\n>\n> b'));
test('nombre de archivo', () => {
  for (const [title, expected] of [
    ['¿Qué es? A/B: «fin»...', '¿Qué es A B «fin».md'],
    ['CON', 'ReadBetter CON.md'],
    ['???', 'ReadBetter.md'],
    ['ñ'.repeat(200), `${'ñ'.repeat(100)}.md`],
  ]) assert.equal(fileName(title), expected.normalize(), title);
});

test('los iconos de copia no entran en el Markdown', () => {
  assert.equal(md('<div class="copy-tools"><button><svg></svg></button></div><p>Hola</p>'), 'Hola');
  const eq = '<div class="equation"><span><math alttext="a"><mi>a</mi></math></span><span>(1)</span>';
  assert.equal(md(`${eq}<div class="copy-tools"><button><svg></svg></button></div></div>`), md(`${eq}</div>`));
});
