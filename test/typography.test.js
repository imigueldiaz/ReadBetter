import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { typeset } from '../src/typography/typeset.js';
import { resolveLang, normalizeLang, suggestLang } from '../src/typography/language.js';
import { profileFor } from '../src/typography/profiles.js';

const parseHTML = (html) => new JSDOM(html).window;

const run = (html, lang, options) => {
  const { document } = parseHTML(`<html><body><main>${html}</main></body></html>`);
  const main = document.querySelector('main');
  typeset(main, lang, options);
  return main.innerHTML.replaceAll('&nbsp;', '\u00A0').replaceAll('&#160;', '\u00A0');
};
const cases = (lang, table) => {
  for (const [input, expected] of table) {
    test(`${lang}: ${input}`, () => {
      const once = run(`<p>${input}</p>`, lang);
      assert.equal(once, `<p>${expected}</p>`);
      assert.equal(run(once, lang), once, 'debe ser idempotente');
    });
  }
};

cases('es', [
  ['Ver <data>x</data> - Nota final', 'Ver <data>x</data> - Nota final'],
  ['Ver <ruby>漢<rt>kan</rt></ruby> - Nota final', 'Ver <ruby>漢<rt>kan</rt></ruby> - Nota final'],
  ['Genial :)', 'Genial :)'],
  ['Vale ;) , sí', 'Vale ;), sí'],
  ['Dijo "hola" y se fue', 'Dijo «hola» y se fue'],
  ['Dijo “hola ‘amigo’ mío” ayer', 'Dijo «hola “amigo” mío» ayer'],
  ['Leyó "el <em>"Quijote"</em> entero".', 'Leyó «el <em>“Quijote”</em> entero».'],
  ['Una "<a>cita</a>" con enlace', 'Una «<a>cita</a>» con enlace'],
  ['"¿Vienes?", preguntó', '«¿Vienes?», preguntó'],
  ['« hola » dijo', '«hola» dijo'],
  ['Una "cita que sigue en otro párrafo', 'Una "cita que sigue en otro párrafo'],
  ['Pantalla de 27" nueva', 'Pantalla de 27" nueva'],
  ["O'Donnell y D’Ors", 'O’Donnell y D’Ors'],
  ["significa 'casa' en vasco", 'significa ‘casa’ en vasco'],
  ['- Hola - dijo Juan -. Vamos.', '—Hola —dijo Juan—. Vamos.'],
  ['-Hola -dijo Juan.', '—Hola -dijo Juan.'],
  ['— Hola — dijo Juan.', '—Hola —dijo Juan.'],
  ['- Uno<br>- Dos', '—Uno<br>—Dos'],
  ['El perro - viejo y cansado - dormía', 'El perro —viejo y cansado— dormía'],
  ['El perro — viejo y cansado —, dormía', 'El perro —viejo y cansado—, dormía'],
  ['El perro—viejo y cansado—dormía', 'El perro —viejo y cansado— dormía'],
  ['El perro —viejo y cansado— dormía', 'El perro —viejo y cansado— dormía'],
  ['Madrid - Barcelona - Valencia', 'Madrid - Barcelona - Valencia'],
  ['Restar 5 - 3 es fácil', 'Restar 5 - 3 es fácil'],
  ['teórico-práctico y ex-ministro', 'teórico-práctico y ex-ministro'],
  ['usa npm --save siempre', 'usa npm --save siempre'],
  ['La guerra (1936-1939)', 'La guerra (1936-1939)'],
  ['Bueno... no sé', 'Bueno… no sé'],
  ['- ...pero no quiero - dijo Inés.', '—…pero no quiero —dijo Inés.'],
  ['Restar 5 - ... es fácil', 'Restar 5 - … es fácil'],
  ['Subió un 50 % ayer', 'Subió un 50\u00A0% ayer'],
  ['El Sr. Pérez vino', 'El Sr.\u00A0Pérez vino'],
  ['El informe - según el Sr. García - es malo.', 'El informe —según el Sr.\u00A0García— es malo.'],
  ['El acta - firmada por el Dr. Ruiz - y el informe - perdido - son clave.', 'El acta —firmada por el Dr.\u00A0Ruiz— y el informe —perdido— son clave.'],
  ['El perro - dijo. Luego - nada.', 'El perro\u00A0– dijo. Luego\u00A0– nada.'],
  ['¿ Qué tal ?', '¿Qué tal?'],
  ['Una escala de 3 : 1 , sin más', 'Una escala de 3 : 1, sin más'],
  ['Son dos : uno y otro', 'Son dos: uno y otro'],
  ['Escribe <code>"a" - "b"</code> y "ya"', 'Escribe <code>"a" - "b"</code> y «ya»'],
  ['Dijo <span lang="en">"hello"</span> "así"', 'Dijo <span lang="en">"hello"</span> «así»'],
]);
cases('en-US', [
  ['He said "it\'s fine" twice', 'He said “it’s fine” twice'],
  ['"She said \'no\' to me"', '“She said ‘no’ to me”'],
  ['‘He said “no” to me’', '‘He said “no” to me’'],
  ["the '90s and rock 'n' roll", 'the ’90s and rock ’n’ roll'],
  ['The dog - old and tired - slept', 'The dog—old and tired—slept'],
  ['World War (1939-1945), call 555-1234', 'World War (1939–1945), call 555-1234'],
]);
cases('en-GB', [
  ['He said "she said \'no\' again"', 'He said ‘she said “no” again’'],
  ['The dog — old — slept', 'The dog\u00A0– old\u00A0– slept'],
]);
cases('fr', [
  ['Il dit "bonjour" !', 'Il dit «\u202Fbonjour\u202F»\u202F!'],
  ["Quoi? L'\"ami\" vient: oui", 'Quoi\u202F? L’«\u202Fami\u202F» vient\u00A0: oui'],
  ['Voir https://a.fr/?q=1 à 12:30', 'Voir https://a.fr/?q=1 à 12:30'],
  ['Est-ce <code>x</code>? Oui <em>x</em>?', 'Est-ce <code>x</code>\u202F? Oui <em>x\u202F</em>?'],
]);
cases('de', [['Er sagte "ja" - sofort', 'Er sagte „ja“\u00A0– sofort'], ['Er sagte »ja« dann', 'Er sagte „ja“ dann']]);
cases('de-CH', [['Er sagte "ja"', 'Er sagte «ja»']]);
cases('pt-BR', [['- Olá, disse "ela"', '—\u00A0Olá, disse “ela”']]);
cases('ru', [['Он сказал "да"', 'Он сказал «да»'], ['Москва - столица', 'Москва\u00A0— столица']]);
cases('cs', [['Byl v domě', 'Byl v\u00A0domě']]);
cases('sv', [['Han sa "hej"', 'Han sa ”hej”']]);
cases('ja', [['彼は"はい"と...', '彼は"はい"と...']]);
cases('sw', [['Alisema "ndiyo" - leo...', 'Alisema "ndiyo" - leo...']]);

test('las opciones desactivan o cambian cada corrección', () => {
  assert.equal(run('<p>"a"... b</p>', 'es', { quotes: 'keep' }), '<p>"a"… b</p>');
  assert.equal(run('<p>"a"... b</p>', 'es', { quotes: 'curly', ellipsis: false }), '<p>“a”... b</p>');
});
test('ni títulos ni listas se convierten en diálogo', () => {
  assert.equal(run('<h2>- Hola</h2><ul><li>- Uno</li></ul><blockquote><p>— Cervantes</p></blockquote>', 'es'),
    '<h2>- Hola</h2><ul><li>- Uno</li></ul><blockquote><p>— Cervantes</p></blockquote>');
});
test('un bloque con lang propio usa su norma', () => {
  assert.equal(run('<p>"a"</p><p lang="de">"b"</p>', 'es'), '<p>«a»</p><p lang="de">„b“</p>');
});
test('prioridad de idioma', () => {
  assert.deepEqual(resolveLang({ page: ['es_ES'], browser: 'en' }), { lang: 'es-ES', source: 'page' });
  assert.deepEqual(resolveLang({ page: ['', 'x-default'], browser: 'fr' }), { lang: 'fr', source: 'browser' });
  assert.deepEqual(resolveLang({ page: [null], fallback: 'es', browser: 'en-US' }), { lang: 'es', source: 'fallback' });
  assert.equal(resolveLang({ override: 'de', page: ['es'] }).lang, 'de');
  assert.equal(normalizeLang('no es un idioma'), null);
});
test('las variantes regionales heredan', () => {
  assert.equal(profileFor('es-MX'), profileFor('es'));
  assert.equal(profileFor('en-AU'), profileFor('en-GB'));
  assert.equal(profileFor('zh-Hant-TW').layout.indent, '2em');
});

test('el idioma recordado para el sitio gana a la página, no a la elección manual', () => {
  assert.deepEqual(resolveLang({ site: 'es', page: ['en'] }), { lang: 'es', source: 'site' });
  assert.equal(resolveLang({ override: 'fr', site: 'es', page: ['en'] }).lang, 'fr');
});
test('solo se propone otro idioma si la detección es clara', () => {
  const found = (language, percentage, isReliable = true) => ({ isReliable, languages: [{ language, percentage }] });
  assert.equal(suggestLang('en-US', found('es', 97)), 'es');
  assert.equal(suggestLang('es-MX', found('es', 97)), null);
  assert.equal(suggestLang('nb', found('no', 97)), null);
  assert.equal(suggestLang('en', found('es', 60)), null);
  assert.equal(suggestLang('en', found('es', 97, false)), null);
  assert.equal(suggestLang('en', { isReliable: true, languages: [] }), null);
});
test('typeset informa de los tramos cambiados', () => {
  const marked = (html, lang = 'es') => {
    const { document } = parseHTML(`<html><body><main>${html}</main></body></html>`);
    const changes = typeset(document.querySelector('main'), lang);
    return [...changes].flatMap(([node, spans]) => spans.sort((a, b) => a.start - b.start).map((s) => node.data.slice(s.start, s.end)));
  };
  assert.deepEqual(marked('<p>Nada que cambiar</p>'), []);
  assert.deepEqual(marked('<p>Dijo "hola"... un 5 % y "ya"</p>'), ['«', '»', '…', '\u00A0', '«', '»']);
  assert.deepEqual(marked('<p>El perro - viejo - dormía</p>'), [' —', '— ']);
  assert.deepEqual(marked('<p>¿ Qué ?</p>'), ['', '']);
  assert.deepEqual(marked('<p>Una "<em>cita</em>" aquí</p>').sort(), ['«', '»']); // el orden entre nodos no importa
});

cases('en', [
  ['From 1990-1995', 'From 1990–1995'],
  ['Call 1900-1234', 'Call 1900-1234'],
  ['ISSN 2045-2322', 'ISSN 2045-2322'],
  ['ISSN: 0028-0836 (print), 1476-4687', 'ISSN: 0028-0836 (print), 1476-4687'],
]);

// Sustantivo y numeral: un espacio no separable, sin tocar las palabras que solo se parecen.
cases('es', [
  ['En el siglo XX y el año 2000', 'En el siglo\u00A0XX y el año\u00A02000'],
  ['Véase el tomo II, la tabla 3 y el capítulo IV.', 'Véase el tomo\u00A0II, la tabla\u00A03 y el capítulo\u00A0IV.'],
  ['El año pasado, tomo y lomo, siglo mi vida', 'El año pasado, tomo y lomo, siglo mi vida'],
  ['el siglo XXx no es numeral', 'el siglo XXx no es numeral'],
]);
// Abreviaturas nuevas: el tratamiento o el cargo se quedan con su nombre.
cases('es', [
  ['El Ud. Juan y el Lic. Pérez', 'El Ud.\u00A0Juan y el Lic.\u00A0Pérez'],
  ['Ud. vino tarde', 'Ud. vino tarde'],
]);
cases('en-US', [
  ['Mr. Smith and Jr. Brown', 'Mr.\u00A0Smith and Jr.\u00A0Brown'],
  ['Vol. 2 and Chapter IV', 'Vol.\u00A02 and Chapter\u00A0IV'],
  ['a chapter about it, the page ok', 'a chapter about it, the page ok'],
]);
cases('en-GB', [
  ['Chapter 3 and page 5 and Part I. Nothing here.', 'Chapter\u00A03 and page\u00A05 and Part\u00A0I. Nothing here.'],
]);
