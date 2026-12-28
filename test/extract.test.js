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

test('En MediaWiki se conserva el título de la bibliografía, sin su enlace de edición', () => {
  const extra = '<div class="mw-heading mw-heading2"><h2>References</h2><span class="mw-editsection">[<a href="/w/index.php">edit</a>]</span></div><div><ol><li>Price, D. (1963). Little science, big science.</li></ol></div>';
  const content = extract('https://en.wikipedia.org/wiki/A', '', extra);
  assert.match(content, /<h2>References<\/h2>/);
  assert.doesNotMatch(content, /index\.php/);
});

test('Lee la fecha de la última modificación, si la página la da', () => {
  const modified = (head) => {
    const { window } = new JSDOM(`<head>${head}</head><body><article><p>${filler}</p></article></body>`, { runScripts: 'outside-only' });
    return scripts.map((script) => window.eval(script)).at(-1).modified;
  };
  assert.equal(modified('<script type="application/ld+json">{"@type":"Article","dateModified":"2026-03-01"}</script>'), '2026-03-01');
  assert.equal(modified('<meta property="article:modified_time" content="2025-01-02">'), '2025-01-02');
  assert.equal(modified(''), null);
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

test('Lee los metadatos académicos y descarta un DOI mal formado', () => {
  const read = (head) => {
    const { window } = new JSDOM(`<head>${head}</head><body><article><p>${filler}</p></article></body>`, { url: 'https://revista.es/a', runScripts: 'outside-only' });
    let result;
    for (const script of scripts) result = window.eval(script);
    return JSON.parse(JSON.stringify(result.academic));
  };
  const tags = (list) => list.map(([name, content]) => `<meta name="${name}" content="${content}">`).join('');
  assert.deepEqual(read(tags([['citation_author', 'Pérez, Ana'], ['citation_author', 'Luis  Gil'], ['citation_journal_title', 'Revista'], ['citation_doi', 'https://doi.org/10.1234/abc'], ['citation_date', '2024/03/05']])),
    { authors: ['Pérez, Ana', 'Luis Gil'], journal: 'Revista', doi: '10.1234/abc', date: '2024/03/05' });
  assert.deepEqual(read(tags([['citation_authors', 'Pérez, Ana; Gil, Luis;'], ['citation_doi', 'sin DOI']])), { authors: ['Pérez, Ana', 'Gil, Luis'] });
  assert.deepEqual(read(''), {});
});

test('Una tabla de LaTeXML maquetada con <span> se vuelve tabla', () => {
  const cell = (text, extra = '') => `<span class="ltx_td ${extra}">${text}</span>`;
  const table = `<figure class="ltx_table"><p class="ltx_p"><span class="ltx_text">
    <span class="ltx_tabular"><span class="ltx_thead"><span class="ltx_tr">${cell('z', 'ltx_th')}${cell('Volumen', 'ltx_th ltx_colspan ltx_colspan_2')}</span></span>
    <span class="ltx_tbody"><span class="ltx_tr">${cell('0.1-0.7')}${cell('6.44')}${cell('<span class="ltx_text">57.0</span>')}</span></span></span>
  </span></p><figcaption>Tabla 3</figcaption></figure>`;
  const content = extract('https://arxiv.org/html/x', '', table);
  assert.match(content, /<table>\s*<thead><tr><th>z<\/th><th colspan="2">Volumen<\/th><\/tr><\/thead>/);
  assert.match(content, /<tbody><tr><td>0\.1-0\.7<\/td><td>6\.44<\/td><td><span>57\.0<\/span><\/td><\/tr><\/tbody>\s*<\/table>\s*<figcaption>Tabla 3/);
});

test('Una tabla de LaTeXML con cabecera deducida no se pierde', () => {
  const table = `<figure class="ltx_table"><figcaption>Tabla 1</figcaption><table class="ltx_tabular ltx_guessed_headers"><thead class="ltx_thead"><tr><th class="ltx_th">Parámetro</th></tr></thead><tbody><tr><td>0.049</td></tr></tbody></table></figure>`;
  assert.match(extract('https://arxiv.org/html/x', '', table), /<th>Parámetro<\/th>[\s\S]*<td>0\.049<\/td>/);
});

test('Una figura SVG incrustada con <object> se conserva como imagen', () => {
  const figure = `<figure class="ltx_figure"><object type="image/svg+xml" data="v1/plot.svg" width="234" height="237"></object><figcaption>Figura 3</figcaption></figure>`;
  assert.match(extract('https://arxiv.org/html/x', '', figure), /<img src="https:\/\/arxiv\.org\/html\/v1\/plot\.svg" width="234" height="237">/);
});

test('En el HTML de LaTeXML (arXiv) la autoría es el nombre, no la filiación', () => {
  const person = (name) => `<span class="ltx_creator ltx_role_author"><span class="ltx_personname">${name}</span><span class="ltx_author_notes"><span class="ltx_contact ltx_role_address">Address: Department of Physics, La Jolla, CA</span></span></span>`;
  const { window } = new JSDOM(`<div id="watermark-tr">arXiv:physics/0508025v5 [physics.soc-ph] 29 Sep 2005</div><article><div class="ltx_authors">${person('J. E. Hirsch\n')}${person('Ana Pérez<sup>1</sup> and Luis Gil<br>Universidad')}</div><p>${filler}</p></article>`, { url: 'https://arxiv.org/html/x', runScripts: 'outside-only' });
  let result;
  for (const script of scripts) result = window.eval(script);
  assert.equal(result.byline, 'J. E. Hirsch, Ana Pérez, Luis Gil');
  assert.deepEqual(JSON.parse(JSON.stringify(result.academic)), { authors: ['J. E. Hirsch', 'Ana Pérez', 'Luis Gil'], date: '2005 Sep 29' });
});

test('notas al pie de LaTeXML y de Substack: la llamada queda en la frase y la nota, aparte', () => {
  const filler = 'Texto de relleno para que el artículo tenga cuerpo suficiente. '.repeat(8);
  const content = extract('https://ejemplo.com/a', '', `<p>${filler}<span class="ltx_note ltx_role_footnote" id="f1"><sup class="ltx_note_mark">1</sup><span class="ltx_note_outer"><span class="ltx_note_content"><sup class="ltx_note_mark">1</sup><span class="ltx_tag ltx_tag_note">1</span>Nota de LaTeXML.</span></span></span> Sigue la frase.</p>
    <p>${filler}<a class="footnote-anchor" id="footnote-anchor-1" href="https://ejemplo.com/a#footnote-1">2</a></p>
    <div class="footnote"><a id="footnote-1" href="https://ejemplo.com/a#footnote-anchor-1" class="footnote-number">2</a><div class="footnote-content"><p>Nota de Substack.</p></div></div>`);
  assert.match(content, /<sup><a href="#ltx-footnote-1">1<\/a><\/sup> Sigue la frase/);
  assert.match(content, /id="ltx-footnote-1"><sup>1<\/sup> Nota de LaTeXML\./);
  assert.match(content, /<sup><a[^>]*href="https:\/\/ejemplo\.com\/a#footnote-1">2<\/a><\/sup>/);
  assert.match(content, /id="footnote-1"><a[^>]*>2<\/a> Nota de Substack\./);
});
