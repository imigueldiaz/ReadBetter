// Los artículos viven solo en memoria (storage.session); los ajustes, en storage.local.
const api = globalThis.browser ?? globalThis.chrome;
const PREFIX = 'article:';
const MAX_ARTICLES = 8;

export const DEFAULTS = Object.freeze({
  theme: 'auto',
  font: 'literata',
  size: 20,
  width: 66,
  leading: 1.6,
  align: 'auto',
  paragraph: 'auto',
  gap: null, // espacio entre párrafos en em; null = el habitual del tipo de párrafo
  byLang: {}, // valores propios de un idioma: { es: { width, leading, gap } }
  hyphens: true,
  quotes: 'auto',
  dashes: true,
  ellipsis: true,
  spaces: true,
  fallbackLang: '',
  citation: 'apa',
  tags: '', // las que se añaden al frontmatter
  autoTags: false, // muestra las palabras clave del artículo y las añade a las etiquetas
  css: '', // hoja de estilos del usuario
  rules: '', // sus reglas por sitio, en JSON ya validado (user-rules.js)
  customBase: '', // tema del que partieron los colores a medida
  customBg: '#fdf6e3',
  customFg: '#2b2b2b',
  customLink: '#1a5fb4',
  customUnderline: true,
  customLinkFill: false,
  customLinkBg: '#dbe9fa',
});

export async function loadSettings() {
  const { settings } = await api.storage.local.get('settings');
  return { ...DEFAULTS, ...settings };
}
export const saveSettings = (settings) => api.storage.local.set({ settings });

/** Idiomas elegidos por el usuario para sitios concretos: { 'ejemplo.com': 'es' }. */
export async function loadSites() {
  return (await api.storage.local.get('sites')).sites ?? {};
}
export async function saveSiteLang(host, lang) {
  const sites = await loadSites();
  if (lang) sites[host] = lang;
  else delete sites[host];
  await api.storage.local.set({ sites });
}

export async function saveArticle(article) {
  const all = await api.storage.session.get(null);
  const kept = Object.keys(all)
    .filter((k) => k.startsWith(PREFIX))
    .sort((a, b) => all[b].savedAt - all[a].savedAt);
  const old = kept.splice(MAX_ARTICLES - 1);
  if (old.length) await api.storage.session.remove(old);
  const id = crypto.randomUUID();
  for (;;) {
    try {
      await api.storage.session.set({ [PREFIX + id]: { ...article, savedAt: Date.now() } });
      return id;
    } catch (error) {
      // Sin espacio: se sacrifica el artículo más antiguo y se reintenta.
      if (!kept.length) throw error;
      await api.storage.session.remove(kept.pop());
    }
  }
}

export async function loadArticle(id) {
  const key = PREFIX + id;
  return (await api.storage.session.get(key))[key] ?? null;
}
export const updateArticle = (id, article) => api.storage.session.set({ [PREFIX + id]: article });
