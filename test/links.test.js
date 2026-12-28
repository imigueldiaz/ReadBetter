import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { articleLinks } from '../src/reader/links.js';
import { linkList } from '../src/reader/markdown.js';

const root = (html) => new JSDOM(`<main>${html}</main>`).window.document.querySelector('main');

test('recoge los enlaces web en orden, sin repetir', () => {
  const links = articleLinks(root(`
    <a href="https://a.org/x">Uno</a>
    <a href="https://b.org/">Dos</a>
    <a href="https://a.org/x">Otra vez</a>`), 'https://origen.org/p');
  assert.deepEqual(links, [
    { text: 'Uno', url: 'https://a.org/x', host: 'a.org' },
    { text: 'Dos', url: 'https://b.org/', host: 'b.org' },
  ]);
});

test('resuelve las rutas relativas con la dirección del artículo', () => {
  assert.deepEqual(articleLinks(root('<a href="../datos/tabla.csv">Datos</a>'), 'https://origen.org/a/b/c.html'),
    [{ text: 'Datos', url: 'https://origen.org/a/datos/tabla.csv', host: 'origen.org' }]);
});

test('deja fuera las notas internas, los correos y los protocolos ajenos a la web', () => {
  const links = articleLinks(root(`
    <a href="#user-content-n1">[1]</a>
    <a href="mailto:a@b.org">correo</a>
    <a href="javascript:alert(1)">script</a>
    <a href="tel:+34600000000">teléfono</a>
    <a href="https://c.org/">Sí</a>`), 'https://origen.org/');
  assert.deepEqual(links.map((l) => l.url), ['https://c.org/']);
});

test('un enlace sin texto toma el de su imagen o, en último caso, su dominio', () => {
  const links = articleLinks(root('<a href="https://d.org/1"><img alt="Mapa de la ciudad"></a><a href="https://d.org/2"></a>'), 'https://origen.org/');
  assert.deepEqual(links.map((l) => l.text), ['Mapa de la ciudad', 'd.org']);
});

test('el texto del enlace se normaliza: espacios de sobra fuera', () => {
  assert.equal(articleLinks(root('<a href="https://e.org/">  Un   texto\n largo </a>'), null)[0].text, 'Un texto largo');
});

test('la lista Markdown escapa el texto y codifica la dirección', () => {
  const md = linkList([{ text: 'Guía [v2] ${x}', url: 'https://f.org/a (b)' }]);
  assert.equal(md, '- [Guía \\[v2\\] $\\{x}](https://f.org/a%20%28b%29)');
});
