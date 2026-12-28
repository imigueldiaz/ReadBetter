import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import {
  articleSources, bibliography, groupByHost, priceIndex, referenceYear, toBibtex, toRis,
} from '../src/reader/sources.js';

const root = (html) => new JSDOM(`<div id="c">${html}</div>`).window.document.getElementById('c');
const base = 'https://sitio.example/articulo';

test('la bibliografía es la lista o los párrafos de su apartado', () => {
  const texts = (html) => bibliography(root(html)).map((el) => el.textContent);
  assert.deepEqual(texts(`<ul><li>índice</li></ul><h2>7. References</h2><p>Intro</p><h3>Libros</h3>
    <ul><li>Uno<ul><li>anidada</li></ul></li></ul><ol><li>Dos</li></ol><h2>Véase también</h2><ul><li>no</li></ul>`),
  ['Unoanidada', 'Dos']);
  assert.deepEqual(texts('<h3>Bibliografía:</h3><p>Uno</p><p> </p><p>Dos</p>'), ['Uno', 'Dos']);
  assert.deepEqual(texts('<h2>Fuentes de energía</h2><ul><li>solar</li></ul><p>Sin apartado, 2020.</p>'), []);
});

test('el año de una referencia no es el de consulta, ni unas páginas, ni parte de un DOI', () => {
  assert.equal(referenceYear('Pérez, A. (2019a). Título sobre 1984. Revista, 3, 2001–2010.'), 2019);
  assert.equal(referenceYear('Smith J. Study. J Med. 2005;12(3):2004-9.'), 2005);
  assert.equal(referenceYear('“Page”. Site. 12 May 2016. Archived from the original on 4 May 2019. Retrieved 3 mar. 2021.'), 2016);
  assert.equal(referenceYear('Doe. Work. 2018-03-02. https://x.org/2023/a doi:10.1000/j.2022.1'), 2018);
  assert.equal(referenceYear('Doe. Sin fecha, pp. 2001–2003. Consultado el 2 de enero de 2024.'), null);
  assert.equal(referenceYear('Doe. Informe 2090.', 2027), null);
});

test('índice de Price: cinco años o menos, sobre las referencias con año', () => {
  const refs = ['A (2021)', 'B (2020)', 'C (2026)', 'D, sin año'];
  assert.deepEqual(priceIndex(refs, 2026), { total: 4, dated: 3, recent: 2, percent: 67 });
  assert.equal(priceIndex(['D'], 2026).percent, null);
});

const html = `<p><a href="https://www.uno.example/a">primero</a> <a href="#nota">nota</a>
  <a href="https://dos.example/x">x</a> <a href="/wiki/Otra">interno</a> <a href="https://www.sitio.example/mas">interno</a>
  Ver 10.1000/propio y 10.1000/abc(1).</p>
  <h2>Referencias</h2><ol>
  <li>Pérez (2020). Una obra. <a href="https://dos.example/x">PDF</a><a href="https://scholar.google.com/scholar_lookup?title=Una"></a></li>
  <li>Gil (2001). Otra. https://doi.org/10.1000/ABC(1)</li>
  <li>Roa (1999). <a href="https://dx.doi.org/10.1000/zz_9">Un título bastante largo</a></li></ol>`;

test('fuentes: enlaces y DOI sin repetir, con su referencia y agrupados por dominio', () => {
  const sources = articleSources(root(html), base, 'doi:10.1000/propio');
  assert.deepEqual(sources.map((s) => [s.host, s.text, s.year]), [
    ['uno.example', 'primero', null],
    ['dos.example', 'Pérez (2020). Una obra. PDF', 2020],
    ['doi.org', 'Un título bastante largo', 1999],
    ['doi.org', 'Gil (2001). Otra. https://doi.org/10.1000/ABC(1)', 2001],
  ]);
  assert.deepEqual(groupByHost(sources).map(([host, list]) => [host, list.length]), [['doi.org', 2], ['uno.example', 1], ['dos.example', 1]]);
});

test('exportación a BibTeX y RIS', () => {
  const savedAt = new Date(2026, 11, 28, 12).getTime();
  const source = {
    url: 'https://a.example/{x}', host: 'a.example', text: 'Sal & pimienta_1', doi: '', ref: 'Ref\nTY  - falsa', year: 2020,
  };
  assert.equal(toBibtex([source], savedAt), `@online{aexample2020_1,
  title = {{Sal \\& pimienta\\_1}},
  year = {2020},
  url = {https://a.example/%7Bx%7D},
  note = {Ref TY - falsa},
  urldate = {2026-12-28}
}
`);
  assert.equal(toRis([source], savedAt), [
    'TY  - ELEC', 'TI  - Sal & pimienta_1', 'PY  - 2020', 'UR  - https://a.example/{x}', 'N1  - Ref TY - falsa', 'Y2  - 2026/12/28', 'ER  - ', '',
  ].join('\r\n'));
});
