import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { parseRules } from '../src/reader/user-rules.js';

const { document } = new JSDOM('').window;
const parse = (rules) => parseRules(typeof rules === 'string' ? rules : JSON.stringify(rules), document);

test('Se aceptan las reglas válidas y el campo vacío', () => {
  const rules = [{ hosts: ['example.com'], remove: '.a, .b:not(.c)' }, { page: 'meta[name=x]', unwrap: 'mark' }];
  assert.deepEqual(parse(rules), rules);
  assert.deepEqual(parse('  \n'), []);
});

test('El error de una regla dice dónde está el fallo', () => {
  assert.throws(() => parse('[{'), SyntaxError);
  assert.throws(() => parse({ hosts: ['x.es'], remove: 'a' }), /\[ … \]/);
  assert.throws(() => parse([null]), /\[0\]/);
  const good = { hosts: ['x.es'], remove: 'a' };
  for (const [bad, where] of [
    [{ remove: 'p:nope(' }, /\[1\]\.remove: p:nope\(/],
    [{ unwrap: '' }, /\[1\]\.unwrap/],
    [{ remvoe: 'a' }, /\[1\]\.remvoe/],
    [{ remove: ['a'] }, /\[1\]\.remove/],
    [{ hosts: 'x.es' }, /\[1\]\.hosts/],
    [{ hosts: ['https://x.es/'] }, /\[1\]\.hosts/],
    [{ hosts: [] }, /\[1\]\.hosts/],
    [{ remove: undefined }, /\[1\]\.remove/],
  ]) assert.throws(() => parse([good, { ...good, ...bad }]), where);
});
