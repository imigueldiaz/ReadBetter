import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { readability } from '../src/reader/readability.js';

const dom = (html) => new JSDOM(html).window.document.body;
const repeat = (sentence, times) => dom(`<p>${`${sentence} `.repeat(times)}</p>`);

test('legibilidad: el texto llano puntúa más fácil que el denso, en cada escala', () => {
  const samples = {
    es: ['El sol sale por la mañana y el gato come pan.', 'La institucionalización administrativa condiciona extraordinariamente las responsabilidades gubernamentales.'],
    en: ['The sun is up and the cat eats his bread.', 'Institutional administrative considerations substantially complicate governmental responsibilities.'],
    it: ['Il sole sale e il gatto mangia il pane.', 'Istituzionalizzazione amministrativa condiziona straordinariamente responsabilità governative.'],
  };
  for (const [lang, [plain, dense]] of Object.entries(samples)) {
    assert.equal(readability(repeat(plain, 40), lang).level, 'veryEasy', lang);
    assert.equal(readability(repeat(dense, 40), lang).level, 'veryHard', lang);
  }
});

test('legibilidad: sílabas con diptongos e hiatos, bloques y decimales', () => {
  // 7 sílabas en 4 palabras y una frase: 206.835 - 62.3 * 7 / 4 - 4 = 93,8.
  assert.equal(readability(repeat('Hoy el río sonaba.', 30), 'es').score, 94);
  // El código no cuenta, y «3.5» no parte la frase.
  assert.equal(readability(dom(`<p>${'uno 3.5 dos '.repeat(200)}</p><pre>${'x '.repeat(5000)}</pre>`), 'es').minutes, 3);
});

test('legibilidad: solo tiempo con poco texto o sin escala; nada sin palabras separadas', () => {
  assert.deepEqual(readability(dom('<p>Hola.</p>'), 'es-ES'), { minutes: 1 });
  assert.deepEqual(readability(repeat('مرحبا بالعالم.', 100), 'ar'), { minutes: 1 });
  assert.equal(readability(repeat('これは本です。', 100), 'ja'), null);
  assert.equal(readability(dom('<p></p>'), 'es'), null);
});
