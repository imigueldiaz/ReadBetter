import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { unwrapEquations, displayEquations } from '../src/reader/equations.js';

const unwrap = (html) => {
  const root = new JSDOM(`<main>${html}</main>`).window.document.querySelector('main');
  return unwrapEquations(root).innerHTML;
};
const math = '<math display="block"><mi>a</mi></math>';

test('Una ecuación maquetada como tabla queda en un bloque con su número aparte', () => {
  assert.equal(unwrap(`<table id="E1"><tbody><tr><td></td><td>${math}</td><td></td><td><span>(1)</span></td></tr></tbody></table>`),
    `<div class="equation" id="E1"><span>${math}</span><span>(1)</span></div>`);
  assert.equal(unwrap(`<table><tbody><tr><td></td><td>${math}</td><td>${math}</td></tr><tr><td></td><td></td><td>${math}</td></tr></tbody></table>`),
    `<div class="equation"><span>${math}${math}</span><span></span></div><div class="equation"><span>${math}</span><span></span></div>`);
});

test('Las tablas de datos con fórmulas no se tocan', () => {
  for (const html of [
    `<table><tbody><tr><td>Masa</td><td>${math}</td></tr></tbody></table>`,
    `<table><tbody><tr><td></td><th>${math}</th></tr><tr><td></td><td>${math}</td></tr></tbody></table>`,
    `<table><tbody><tr><td></td><td>${math}</td><td>3,5</td></tr></tbody></table>`,
    `<table><tbody><tr><td></td><td>x</td></tr></tbody></table>`,
  ]) assert.equal(unwrap(html), html);
});

test('las fórmulas de visualización: cada bloque con su TeX, sin repetir las que van dentro de otro', () => {
  const doc = new JSDOM(`<main><table><tbody><tr><td></td><td><math display="block" alttext="a^2"><mi>a</mi></math></td><td></td><td>(1)</td></tr></tbody></table><p>Texto <math alttext="x"><mi>x</mi></math></p><div><math display="block" alttext="E=mc^2"><mi>E</mi></math></div></main>`).window.document;
  const root = doc.querySelector('main');
  unwrapEquations(root);
  assert.deepEqual(displayEquations(root).map(({ tex }) => tex), ['a^2', 'E=mc^2']);
});

test('una fórmula sin alttext se lista sin TeX', () => {
  const root = new JSDOM('<main><math display="block"><mi>a</mi></math></main>').window.document.querySelector('main');
  assert.deepEqual(displayEquations(root).map(({ tex }) => tex), ['']);
});
