// Se inyecta en la página tras Readability.js. Su última expresión es lo que recibe background.js.
(() => {
  if (!document.body) return null;
  const parsed = new Readability(document.cloneNode(true)).parse();
  if (!parsed?.content) return null;

  const meta = (selector) => document.querySelector(selector)?.content;
  // Un <article lang> es más fiable que el <html lang> de la plantilla del sitio.
  const articles = document.querySelectorAll('article');
  const own = articles.length === 1 ? articles[0].closest('[lang]')?.lang : null;

  return {
    url: location.href,
    title: parsed.title || document.title,
    byline: parsed.byline ?? null,
    published: parsed.publishedTime || document.querySelector('article time[datetime], main time[datetime]')?.dateTime || null,
    siteName: parsed.siteName || location.hostname,
    dir: parsed.dir || document.documentElement.dir || null,
    langs: [
      own,
      document.documentElement.lang,
      document.body.lang,
      meta('meta[http-equiv="content-language" i]'),
      meta('meta[property="og:locale"]'),
    ].filter(Boolean),
    content: parsed.content,
  };
})();
