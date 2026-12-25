import { loadSettings, saveArticle } from '../reader/store.js';

const api = globalThis.browser ?? globalThis.chrome;
const READER = api.runtime.getURL('reader/reader.html');

async function extract(tabId, userRules) {
  const target = { tabId };
  await api.scripting.executeScript({ target, func: (rules) => { globalThis.userRules = rules; }, args: [userRules] });
  const [injection] = await api.scripting.executeScript({
    target,
    files: ['vendor/Readability.js', 'extract/site-rules.js', 'extract/rules.js', 'extract/extract.js'],
  });
  return injection?.result ?? null;
}

/** Como `leave` en reader.js: con un ancla, «atrás» solo la desharía; una pestaña duplicada puede no tener «atrás». */
function closeReader(tab) {
  const { hash, searchParams } = new URL(tab.url);
  const url = searchParams.get('src');
  if (!/^https?:/i.test(url ?? '')) return api.tabs.goBack(tab.id);
  const openSource = () => api.tabs.update(tab.id, { url });
  return hash ? openSource() : api.tabs.goBack(tab.id).catch(openSource);
}

async function openReader(tab) {
  if (tab.url?.startsWith(READER)) return closeReader(tab);

  let article = null;
  try {
    const rules = JSON.parse((await loadSettings()).rules || '[]');
    article = await extract(tab.id, rules);
    // Una regla del usuario que borre de más no debe dejarlo sin lector: es donde se corrige.
    if (!article && rules.length) article = await extract(tab.id, []);
  } catch (error) {
    console.warn('ReadBetter: página no accesible', error); // about:, tiendas de extensiones, visor de PDF…
  }
  if (!article) return showFailure(tab.id);

  let id;
  try {
    id = await saveArticle(article);
  } catch (error) {
    console.warn('ReadBetter: no se pudo guardar el artículo', error);
    return showFailure(tab.id);
  }
  const query = new URLSearchParams({ id, src: article.url });
  return api.tabs.update(tab.id, { url: `${READER}?${query}` });
}

async function showFailure(tabId) {
  await api.action.setBadgeBackgroundColor({ tabId, color: '#a33' });
  await api.action.setBadgeText({ tabId, text: '!' });
  await api.action.setTitle({ tabId, title: api.i18n.getMessage('noArticle') });
}

api.action.onClicked.addListener(openReader);
