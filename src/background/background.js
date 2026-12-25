import { saveArticle } from '../reader/store.js';

const api = globalThis.browser ?? globalThis.chrome;
const READER = api.runtime.getURL('reader/reader.html');

async function openReader(tab) {
  if (tab.url?.startsWith(READER)) return api.tabs.goBack(tab.id);

  let article = null;
  try {
    const [injection] = await api.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['vendor/Readability.js', 'extract/site-rules.js', 'extract/rules.js', 'extract/extract.js'],
    });
    article = injection?.result ?? null;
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
