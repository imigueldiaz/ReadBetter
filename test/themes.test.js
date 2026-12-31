import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THEMES, luminance, customStart } from '../src/reader/themes.js';

const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
// Fondo de las palabras clave: el mismo color-mix de #keywords li en reader.css.
const mix = (a, b, share) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * share
  + parseInt(b.slice(i, i + 2), 16) * (1 - share)).toString(16).padStart(2, '0')).join('')}`;
for (const [name, theme] of Object.entries(THEMES)) {
  test(`contraste del tema ${name}`, () => {
    for (const key of ['fg', 'muted', 'link']) {
      const ratio = contrast(theme[key], theme.bg);
      assert.ok(ratio >= 4.5, `${key}: ${ratio.toFixed(2)}`);
    }
    const badge = contrast(theme.fg, mix(theme.link, theme.bg, 0.12));
    assert.ok(badge >= 4.5, `palabras clave: ${badge.toFixed(2)}`);
  });
}
test('las traducciones tienen las mismas claves', () => {
  const keys = (l) => Object.keys(JSON.parse(readFileSync(new URL(`../src/_locales/${l}/messages.json`, import.meta.url)))).sort();
  assert.deepEqual(keys('es'), keys('en'));
});

test('a medida parte del tema activo y conserva los retoques del mismo tema', () => {
  const colors = (id) => ({ customBase: id, customBg: THEMES[id].bg, customFg: THEMES[id].fg, customLink: THEMES[id].link });
  assert.deepEqual(customStart({ theme: 'ember', customBase: '' }, false), colors('ember'));
  assert.deepEqual(customStart({ theme: 'auto', customBase: '' }, true), colors('slate'));
  assert.deepEqual(customStart({ theme: 'auto', customBase: '' }, false), colors('paper'));
  assert.deepEqual(customStart({ theme: 'nord', customBase: 'ember' }, false), colors('nord'));
  assert.deepEqual(customStart({ theme: 'ember', customBase: 'ember' }, false), {}, 'los retoques se quedan');
  assert.deepEqual(customStart({ theme: 'custom', customBase: '' }, false), {}, 'ya estaba a medida');
});
