import test from 'node:test';
import assert from 'node:assert/strict';
import { articleAuthors, cite, cleanUrl, guessAuthors, parseDate, toPlain } from '../src/reader/citation.js';

const article = {
  authors: 'García Márquez, Gabriel; Pérez, José Luis',
  title: 'La soledad de América Latina',
  siteName: 'El País',
  published: '2026-12-24T23:30:00-05:00',
  accessedAt: new Date(2026, 11, 25, 12).getTime(),
  url: 'https://elpais.com/a?id=3&utm_source=x#pie',
};
const text = (style, lang, changes) => toPlain(cite(style, { ...article, ...changes }, lang));
const URL_ = 'https://elpais.com/a?id=3';

test('autoría a partir de la firma', () => {
  const es = { lang: 'es', siteName: 'El País' };
  for (const [byline, expected] of [
    ['Por Gabriel García Márquez', 'García Márquez, Gabriel'],
    ['José Luis Pérez', 'Pérez, José Luis'],
    ['Ana García y Luis Pérez', 'García, Ana; Pérez, Luis'],
    ['José Ortega y Gasset', 'Ortega y Gasset, José'],
    ['Santiago Ramón y Cajal', 'Ramón y Cajal, Santiago'],
    ['Ignacio de Miguel Díaz', 'de Miguel Díaz, Ignacio'],
    ['Silvia R. Pontevedra', 'Pontevedra, Silvia R.'],
    ['J. R. R. Tolkien', 'Tolkien, J. R. R.'],
    ['García, Ana', 'García, Ana'],
    ['Ana García, Luis Pérez', 'García, Ana; Pérez, Luis'],
    ['John Smith, PhD', 'Smith, John'],
    ['John Smith, M.D.', 'Smith, John'],
    ['Ana García, redactora', 'García, Ana'],
    ['Jane Doe, Senior Editor', 'Doe, Jane'],
    ['El País', 'El País'],
    ['Redacción El País', 'Redacción El País'],
    ['Elena Paisano', 'Paisano, Elena'],
    ['Redacción', 'Redacción'],
    ['https://facebook.com/x', ''],
    [null, ''],
  ]) assert.equal(guessAuthors(byline, es), expected, String(byline));
  assert.equal(guessAuthors('By Mary Ann Smith and John Doe', { lang: 'en' }), 'Smith, Mary Ann; Doe, John');
  assert.equal(guessAuthors('Martin Luther King, Jr.', { lang: 'en' }), 'King, Martin Luther');
});
test('autoría: se quitan las fechas de nacimiento y muerte', () => {
  for (const [byline, expected] of [
    ['Hobbes, Thomas, 1588-1679', 'Hobbes, Thomas'],
    ['Thomas Hobbes (1588–1679)', 'Hobbes, Thomas'],
    ['Atwood, Margaret, 1939-', 'Atwood, Margaret'],
    ['Homer, 751? BCE-651? BCE', 'Homer'],
    ['Marx, Karl, 1818-1883; Engels, Friedrich, 1820-1895', 'Marx, Karl; Engels, Friedrich'],
    ['Karl Marx (1818-1883) and Friedrich Engels (1820-1895)', 'Marx, Karl; Engels, Friedrich'],
    // No son fechas de vida: se quedan como estaban.
    ['Smith-Jones, Ana', 'Smith-Jones, Ana'],
    ['Colectivo 1936-1939', '1936-1939, Colectivo'],
    ['Hobbes, 1651', 'Hobbes, 1651'],
  ]) assert.equal(guessAuthors(byline, { lang: 'en' }), expected, byline);
});
test('APA', () => {
  assert.equal(text('apa', 'es'), `García Márquez, G. y Pérez, J. L. (2026, 24 de diciembre). La soledad de América Latina. El País. ${URL_}`);
  assert.equal(text('apa', 'en'), `García Márquez, G., & Pérez, J. L. (2026, December 24). La soledad de América Latina. El País. ${URL_}`);
  assert.equal(text('apa', 'es', { authors: '', published: null, title: '¿Quién?' }), `¿Quién? (s. f.). El País. ${URL_}`);
  assert.equal(text('apa', 'es', { authors: 'El País', published: '2026' }), `El País. (2026). La soledad de América Latina. ${URL_}`);
  assert.equal(text('apa', 'es', { siteName: ' El\n  País ' }), text('apa', 'es'), 'el nombre del sitio va en una línea');
  assert.deepEqual(cite('apa', article, 'es')[1], { i: article.title });
});
test('MLA', () => {
  assert.equal(text('mla', 'es'), `García Márquez, Gabriel, y José Luis Pérez. «La soledad de América Latina». El País, 24 dic. 2026, ${URL_}. Consultado el 25 dic. 2026.`);
  assert.equal(text('mla', 'en', { authors: 'A, B; C, D; E, F' }), `A, B, et al. “La soledad de América Latina.” El País, 24 Dec. 2026, ${URL_}. Accessed 25 Dec. 2026.`);
});
test('Chicago', () => {
  assert.equal(text('chicago', 'en'), `García Márquez, Gabriel, and José Luis Pérez. “La soledad de América Latina.” El País. December 24, 2026. ${URL_}.`);
  assert.equal(text('chicago', 'es', { published: null, authors: '' }), `«La soledad de América Latina». El País. Consultado el 25 de diciembre de 2026. ${URL_}.`);
});
test('muchos autores: APA y Chicago recortan la lista', () => {
  const many = (n) => ({ authors: Array.from({ length: n }, (_, i) => `A${i + 1}, B`).join('; ') });
  assert.ok(text('apa', 'en', many(20)).includes('A19, B., & A20, B.'));
  assert.ok(text('apa', 'en', many(25)).includes('A19, B., . . . A25, B. (2026'));
  assert.ok(text('chicago', 'en', many(6)).includes('B A5, and B A6.'));
  assert.ok(text('chicago', 'en', many(7)).startsWith('A1, B, B A2, B A3, et al. “'));
});
test('ISO 690', () => {
  assert.equal(text('iso690', 'es'), `GARCÍA MÁRQUEZ, Gabriel y PÉREZ, José Luis. La soledad de América Latina. El País [en línea]. 24 diciembre 2026 [consulta: 25 diciembre 2026]. Disponible en: ${URL_}`);
});
test('BibTeX', () => {
  assert.equal(text('bibtex', 'es', { authors: 'El País', title: 'I+D & 50 %' }), `@online{elpais2026web,
  author = {{El País}},
  title = {{I+D \\& 50 \\%}},
  organization = {El País},
  date = {2026-12-24},
  url = {${URL_}},
  urldate = {2026-12-25}
}`);
  assert.ok(text('bibtex', 'es', { title: '10^6 ~ {C} a_b' }).includes('title = {{10\\textasciicircum{}6 \\textasciitilde{} C a\\_b}}'));
  assert.ok(text('bibtex', 'es', { url: 'https://a.es/?q={y' }).includes('url = {https://a.es/?q=%7By}'));
});
test('fechas y direcciones', () => {
  assert.deepEqual(parseDate('2026-12-24T23:30:00Z'), { y: '2026', m: 12, d: 24 });
  for (const bad of ['ayer', '2026-13-01', '', null, '20261224']) assert.equal(parseDate(bad), null, String(bad));
  assert.equal(cleanUrl('https://a.es/?fbclid=1'), 'https://a.es/');
});

test('artículo de revista: metadatos académicos y DOI', () => {
  const academic = { title: 'Un estudio', journal: 'Revista de Pruebas', volume: '12', issue: '3', firstPage: '45', lastPage: '67', doi: '10.1234/abc_1', date: '2024/3/5' };
  const paper = (style, changes) => text(style, 'es', { authors: 'Pérez, Ana', academic: { ...academic, ...changes } });
  const doi = 'https://doi.org/10.1234/abc_1';
  assert.equal(paper('apa'), `Pérez, A. (2024). Un estudio. Revista de Pruebas, 12(3), 45–67. ${doi}`);
  assert.equal(paper('mla'), `Pérez, Ana. «Un estudio». Revista de Pruebas, vol. 12, núm. 3, 5 mar. 2024, pp. 45–67, ${doi}.`);
  assert.equal(paper('chicago'), `Pérez, Ana. «Un estudio». Revista de Pruebas 12, núm. 3 (2024): 45–67. ${doi}.`);
  assert.equal(paper('iso690'), `PÉREZ, Ana. Un estudio. Revista de Pruebas [en línea]. 2024, vol. 12, núm. 3, pp. 45–67 [consulta: 25 diciembre 2026]. DOI: 10.1234/abc_1. Disponible en: ${URL_}`);
  assert.equal(paper('bibtex'), `@article{perez2024estudio,
  author = {Pérez, Ana},
  title = {{Un estudio}},
  journal = {Revista de Pruebas},
  volume = {12},
  number = {3},
  pages = {45--67},
  date = {2024-03-05},
  doi = {10.1234/abc_1},
  url = {${URL_}},
  urldate = {2026-12-25}
}`);
  // Sin volumen, número ni páginas no quedan huecos.
  assert.equal(paper('apa', { volume: undefined, issue: undefined, firstPage: undefined }), `Pérez, A. (2024). Un estudio. Revista de Pruebas. ${doi}`);
});
test('DOI sin revista: sustituye a la dirección', () => {
  const academic = { doi: '10.1234/x#1' };
  assert.equal(text('apa', 'es', { academic }), text('apa', 'es').replace(URL_, 'https://doi.org/10.1234/x%231'));
  assert.ok(text('chicago', 'es', { academic }).endsWith('El País. 24 de diciembre de 2026. https://doi.org/10.1234/x%231.'));
});
test('fecha con el mes en letra', () => {
  assert.deepEqual(parseDate('2005 Aug 30'), parseDate('2005-08-30'));
  assert.deepEqual(parseDate('Dec 26, 2014'), parseDate('2014-12-26'));
  assert.deepEqual(parseDate('September 3, 2014'), parseDate('2014-09-03'));
  assert.deepEqual(parseDate('26 dic 2014'), parseDate('2014-12-26'));
  assert.deepEqual(parseDate('1 sept. 2014'), parseDate('2014-09-01'));
  assert.equal(parseDate('Volume 3, 2014'), null);
  assert.deepEqual(parseDate('2005 Agosto'), parseDate('2005'));
});
test('autoría de los metadatos académicos', () => {
  const authors = ['García Márquez, Gabriel José', 'Ana Pérez', 'The ATLAS Collaboration'];
  assert.equal(articleAuthors({ academic: { authors }, byline: 'Otra persona' }, 'en'), 'García Márquez, Gabriel José; Pérez, Ana; The ATLAS Collaboration');
  assert.equal(articleAuthors({ academic: {}, byline: 'Ana Pérez' }, 'es'), 'Pérez, Ana');
});
