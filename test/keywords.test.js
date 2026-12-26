import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { keywords } from '../src/reader/keywords.js';
import { articleMarkdown } from '../src/reader/markdown.js';

const dom = (html) => new JSDOM(html).window.document.body;
const text = `<p>La ballena azul es una ballena que vive en el océano. Las ballenas cantan.</p><p>Océano y más océano:
  la IA estudia el canto. La IA y la IA.</p><pre>código código código código</pre><cite>Editorial, Editorial, Editorial</cite>`;

test('palabras clave: las frecuentes que no son gramaticales, con el plural unido', () => {
  assert.deepEqual(keywords(dom(text), { lang: 'es-ES' }), ['ia', 'ballena', 'océano']);
});

test('palabras clave: las del título pesan más y les bastan dos apariciones', () => {
  assert.deepEqual(keywords(dom('<p>canto mar canto mar mar</p>'), { title: 'El canto', lang: 'es' }), ['canto', 'mar']);
  assert.deepEqual(keywords(dom('<p>canto</p>'), { title: 'El canto', lang: 'es' }), []);
});

test('palabras clave: inglés, sin contracciones ni posesivos', () => {
  const html = "<p>The whale’s song. Whales don’t, don't, don't sing; a whale is the whale.</p>";
  assert.deepEqual(keywords(dom(html), { lang: 'en' }), ['whale']);
});

test('palabras clave: nada en un idioma sin lista, y como mucho cinco', () => {
  assert.deepEqual(keywords(dom(text), { lang: 'fi' }), []);
  assert.deepEqual(keywords(dom(text), {}), []);
  assert.equal(keywords(dom('uno mar sol pez red luz sal ola '.repeat(3)), { lang: 'es' }).length, 5);
});

test('palabras clave: no dejan pasar código ni bloques pegados, ni cambian el DOM', () => {
  const body = dom('<p>${mar}</p><p>${mar}</p><p>${mar}</p><p>ma<b>r</b></p>');
  const before = body.innerHTML;
  assert.deepEqual(keywords(body, { lang: 'es' }), ['mar']);
  assert.equal(body.innerHTML, before);
});

test('etiquetas: no se repiten aunque cambien las mayúsculas', () => {
  const out = articleMarkdown({ article: { title: 'T', url: 'https://example.org/', savedAt: 0 }, authors: [], title: 'T', lang: 'es', content: dom('<p>a</p>'), tags: 'IA, mar ia mar' });
  assert.match(out, /\ntags: \["IA","mar"\]\n/);
});

test('palabras clave: un nombre propio pesa el doble; la mayúscula de inicio de frase no cuenta', () => {
  const names = '<p>el canal de Ágora, el canal y el canal. En Ágora, con Ágora. Canal, canal.</p>';
  assert.deepEqual(keywords(dom(names), { lang: 'es' }), ['ágora', 'canal']);
  const starts = '<p>Mensaje uno. Mensaje dos</p><p>Mensaje tres</p><p>canal, canal, canal, canal</p>';
  assert.deepEqual(keywords(dom(starts), { lang: 'es' }), ['canal', 'mensaje']);
});

test('palabras clave: ni «century» ni las palabras vacías de los títulos citados en inglés', () => {
  const html = '<p>The whale of the century, a century of whale and century whale.</p>';
  assert.deepEqual(keywords(dom(html), { lang: 'en' }), ['whale']);
  const cited = '<p>Whales and Men, Ships and Men, Sea and Men: el mar, un mar y otro mar.</p>';
  assert.deepEqual(keywords(dom(cited), { lang: 'es' }), ['men', 'mar']);
});

test('palabras clave: las formas verbales y los conectores no pasan, pero sí los nombres parecidos', () => {
  const es = '<p>faro estuvo hicieron tuviera, acuerdo ahora hubiese verdad.</p>'.repeat(3);
  assert.deepEqual(keywords(dom(es), { lang: 'es' }), ['faro', 'acuerdo', 'verdad']);
  const en = '<p>lighthouse nevertheless otherwise whereas, name moreover front.</p>'.repeat(3);
  assert.deepEqual(keywords(dom(en), { lang: 'en' }), ['lighthouse', 'name', 'front']);
});
