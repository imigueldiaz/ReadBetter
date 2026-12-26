import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { markImages, removeImages } from '../src/reader/images.js';

const without = (html) => {
  const root = new JSDOM(`<main>${html}</main>`).window.document.querySelector('main');
  markImages(root);
  return removeImages(root).innerHTML;
};

test('quita las imágenes con su figura y su pie', () => {
  for (const html of [
    '<img src="a">',
    '<p><a href="b"><img src="a"></a></p>',
    '<figure><div><img src="a"></div><figcaption>Pie <b>de foto</b></figcaption></figure>',
    '<figure><video src="a"></video><figcaption>Pie</figcaption></figure>',
    '<div><figure><img src="a"><figcaption>Uno</figcaption></figure> <figure><img src="b"><figcaption>Dos</figcaption></figure></div>',
  ]) assert.equal(without(`<p>Antes</p>${html}<p>Después</p>`), '<p>Antes</p><p>Después</p>', html);
  assert.equal(without('<div>Suelto<figure><img src="a"></figure></div>'), '<div>Suelto</div>');
  assert.equal(without('<a href="b">Suelto</a><p>Uno</p><p><img src="a"></p><img src="b"><p>Dos</p>'), '<a href="b">Suelto</a><p>Uno</p><p>Dos</p>');
  assert.equal(without('<p><img src="a"><br>Texto</p>'), '<p><br>Texto</p>');
  assert.equal(without('<p>Texto <video src="a"></video></p>'), '<p>Texto </p>');
  assert.equal(without('<table><tbody><tr><td><img src="a"></td><td>1</td></tr></tbody></table>'), '<table><tbody><tr><td></td><td>1</td></tr></tbody></table>');
  assert.equal(without('<figure><img src="a"><pre>código</pre></figure>'), '<figure><pre>código</pre></figure>');
});

test('deja las imágenes de una frase, las tablas, el código y el audio', () => {
  for (const html of [
    '<p>Sea <img src="a" alt="x"> un número</p>',
    '<p>Sea <span><img src="a" alt="x"></span></p>',
    '<p><a href="b"><img src="a"> Enlace</a></p>',
    '<p>Uno<br><img src="a"> dos</p>',
    '<figure><table><tbody><tr><td>1</td></tr></tbody></table><figcaption>Tabla</figcaption></figure>',
    '<figure><pre>código</pre><figcaption>Lista</figcaption></figure>',
    '<figure><audio src="a"></audio><figcaption>Sonido</figcaption></figure>',
  ]) assert.equal(without(html).replaceAll(' class="image"', ''), html);
});
