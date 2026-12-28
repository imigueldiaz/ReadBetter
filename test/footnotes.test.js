import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { findNotes } from '../src/reader/footnotes.js';

const notes = (html) => {
  const { document } = new JSDOM(`<div id="content">${html}</div>`).window;
  return findNotes(document.getElementById('content')).map(({ link, body }) => [link.textContent, body.textContent.trim()]);
};

test('notas: superíndice, corchetes y varias llamadas a la misma, sin enlaces de vuelta', () => {
  assert.deepEqual(notes(`<p>Uno<sup id="r1"><a href="#n1">1</a></sup> y otra vez<sup id="r2"><a href="#n1">1</a></sup></p>
    <ol><li id="n1"><span><a href="#r1">^</a></span> <sup><a href="#r2">b</a></sup> <span>Primera nota.</span></li></ol>`),
    [['1', '1 Primera nota.'], ['1', '1 Primera nota.']]);
  assert.deepEqual(notes('<p>Dos<a href="#_ftn1" name="_ftnref1">[1]</a></p><p><a href="#_ftnref1" name="_ftn1">[1]</a> Nota de Word.</p>'),
    [['[1]', '1 Nota de Word.']]);
  assert.deepEqual(notes('<p>Tres <cite>[<a href="#b">2</a>]</cite></p><ul><li id="b"><span>[2]</span> Autora, A.</li></ul>'),
    [['2', '[2] Autora, A.']]);
});

test('notas: no lo son los enlaces a figuras, tablas o apartados ni los de texto corrido', () => {
  assert.deepEqual(notes(`<p><a href="#f">1</a> <sup><a href="#f">1</a></sup> <sup><a href="#s">2</a></sup> <a href="#p">véase más abajo</a></p>
    <figure id="f"><figcaption>Figura 1</figcaption></figure><section id="s"><h2>Apartado</h2><p>x</p></section><p id="p">Párrafo</p>`), []);
});
