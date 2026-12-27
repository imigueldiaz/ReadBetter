import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const scripts = ['node_modules/@mozilla/readability/Readability.js', 'src/extract/site-rules.js', 'src/extract/rules.js', 'src/extract/extract.js']
  .map((file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'));
const filler = 'Era una tarde de invierno, y la lluvia golpeaba los cristales de la biblioteca municipal. '.repeat(8);

function extract(url, head = '', extra = '') {
  const { window } = new JSDOM(`<html><head><title>T</title>${head}</head><body><article><p><span data-testid="storyReadTime">7 min read</span><img data-testid="authorPhoto" src="/a.jpg"></p><p>${filler}</p><figure><div role="button"><span class="speechify-ignore">Press enter</span><picture><img src="/foto.jpg"></picture></div><figcaption>Pie de foto</figcaption></figure>${extra}<p>Uno <mark>dos <b>tres</b></mark> cuatro. ${filler}</p></article></body></html>`, { url, runScripts: 'outside-only' });
  let result;
  for (let i = 0; i < 2; i++) for (const script of scripts) result = window.eval(script); // dos veces: como al volver a pulsar el botón
  assert.equal(window.document.querySelectorAll('mark').length, 1, 'la página no se modifica');
  return result.content;
}

test('En Medium se quitan los resaltes, sin perder su texto, el tiempo de lectura, la foto del autor y el aviso de las imágenes', () => {
  const app = '<meta property="al:android:package" content="com.medium.reader">';
  for (const [url, head] of [['https://medium.com/a'], ['https://autora.medium.com/a'], ['https://blog.ejemplo.com/a', app]]) {
    const content = extract(url, head);
    assert.doesNotMatch(content, /<mark|min read|a\.jpg|Press enter/, url);
    assert.match(content, /foto\.jpg[^]*Pie de foto/, url);
    assert.match(content, /Uno dos <b>tres<\/b> cuatro\./, url);
  }
});

test('En El País se quitan el título y la duración superpuestos a los vídeos, no la imagen ni el pie', () => {
  const video = '<figure class="a_m"><span class="_db"><div role="button" class="posicionador"><img alt="" src="/video.jpg"><div class="_pa _df ph-v_b"><svg></svg><div class="_df ph-v_c"><div class="ph-v_d _dib">01:00</div><div class="ph-v_t">Título del vídeo</div></div></div></div></span><figcaption class="a_m_p">Pie de foto <span class="a_m_m"><span>Foto:</span> Agencia</span></figcaption></figure>';
  const content = extract('https://elpais.com/a', '', video);
  assert.doesNotMatch(content, /01:00|Título del vídeo/);
  assert.match(content, /video\.jpg[^]*Pie de foto[^]*Agencia/);
  assert.match(extract('https://ejemplo.com/a', '', video), /01:00[^]*Título del vídeo/);
});

test('En los sitios de Webedia el pie es un <figcaption> y no entran menús ni formularios', () => {
  const extra = '<div class="article-asset-image"><div class="caption-img"><a href="/x"><img src="/captura.jpg"></a><span>Pantallazo</span></div></div><div class="section-deeplinking-container"><p>Temas de interés</p></div><div class="a-modal-wrapper"><p>Regístrate gratis</p></div>';
  const content = extract('https://xataka.com/a', '', extra);
  assert.match(content, /captura\.jpg[^]*<figcaption>Pantallazo<\/figcaption>/);
  assert.doesNotMatch(content, /Temas de interés|Regístrate/);
});

test('En otros sitios se respetan', () => {
  for (const url of ['https://ejemplo.com/a', 'https://notmedium.com/a', 'https://medium.com.ejemplo.com/a']) assert.match(extract(url), /7 min read[^]*a\.jpg[^]*Press enter[^]*<mark>/, url);
});

test('De un incrustado que bloquea Firefox queda su texto, sin el rótulo del bloqueo', () => {
  const blocked = '<div><div></div><div style="margin-top: 12px; background-color: light-dark(rgb(248, 248, 248), rgb(42, 42, 46));"><div>Contenido de un elemento incrustado bloqueado</div><div>Texto del tuit <a href="https://x.com/a/status/1">1 de enero</a></div></div></div>';
  const content = extract('https://ejemplo.com/a', '', blocked);
  assert.doesNotMatch(content, /bloqueado/);
  assert.match(content, /<blockquote>[^]*Texto del tuit[^]*status\/1[^]*<\/blockquote>/);
});

test('Una caja con ese estilo pero sin elementos dentro no rompe la extracción', () => {
  const alike = '<div><div></div><div style="background-color: light-dark(rgb(248, 248, 248), #000)">Aviso suelto</div></div>';
  assert.match(extract('https://ejemplo.com/a', '', alike), /Aviso suelto/);
});

test('Una regla puede eliminar elementos enteros', () => {
  const { window } = new JSDOM('<p>a</p><aside>b</aside>', { runScripts: 'outside-only' });
  window.eval(scripts[2]);
  window.applySiteRules(window.document, 'x.es', [{ hosts: ['x.es'], remove: 'aside' }]);
  assert.equal(window.document.body.innerHTML, '<p>a</p>');
});

test('Las reglas del usuario se suman a las incluidas', () => {
  const { window } = new JSDOM('<aside>x</aside><p class="ph-v_b">y</p>', { runScripts: 'outside-only' });
  for (const script of scripts.slice(1, 3)) window.eval(script);
  window.userRules = [{ hosts: ['elpais.com'], remove: 'aside' }];
  window.applySiteRules(window.document, 'elpais.com');
  assert.equal(window.document.body.children.length, 0);
});
