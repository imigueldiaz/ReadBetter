import test from 'node:test';
import assert from 'node:assert/strict';

let data = {};
let capacity = 3; // artículos que caben en la memoria simulada
globalThis.browser = { storage: { session: {
  get: async () => ({ ...data }),
  set: async (items) => {
    if (Object.keys({ ...data, ...items }).length > capacity) throw new Error('quota');
    Object.assign(data, items);
  },
  remove: async (keys) => { for (const key of [keys].flat()) delete data[key]; },
} } };
const { saveArticle } = await import('../src/reader/store.js');

test('sin espacio se descarta el artículo más antiguo', async () => {
  data = { 'article:viejo': { savedAt: 1 }, 'article:medio': { savedAt: 2 }, 'article:nuevo': { savedAt: 3 } };
  const id = await saveArticle({ title: 'x' });
  assert.deepEqual(Object.keys(data).sort(), [`article:${id}`, 'article:medio', 'article:nuevo'].sort());
});

test('si no cabe ni solo, el error llega a quien guarda', async () => {
  data = {};
  capacity = 0;
  await assert.rejects(saveArticle({ title: 'x' }), /quota/);
});
