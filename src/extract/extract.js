// Se inyecta en la página tras Readability.js, site-rules.js y rules.js. Su última expresión es lo que recibe background.js.
(() => {
  if (!document.body) return null;
  const parsed = new Readability(applySiteRules(document.cloneNode(true), location.hostname)).parse();
  if (!parsed?.content) return null;

  const meta = (selector) => document.querySelector(selector)?.content;
  // Un <article lang> es más fiable que el <html lang> de la plantilla del sitio.
  const articles = document.querySelectorAll('article');
  const own = articles.length === 1 ? articles[0].closest('[lang]')?.lang : null;

  const schema = [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((script) => {
    try {
      const data = JSON.parse(script.textContent);
      return data?.['@graph'] ?? data;
    } catch { return []; }
  });
  const licenseLinks = new Set([...document.querySelectorAll('a[rel~="license"]')].map((a) => a.href));
  const license = document.querySelector('link[rel~="license"]')?.href
    || schema.filter((d) => /Article|Posting/.test(d?.['@type'])).map((d) => d.license?.url ?? d.license).find((l) => typeof l === 'string')
    || (licenseLinks.size === 1 ? [...licenseLinks][0] : null); // si hay varias, no se sabe cuál es la del texto

  return {
    url: location.href,
    title: parsed.title || document.title,
    byline: parsed.byline ?? null,
    published: parsed.publishedTime || document.querySelector('article time[datetime], main time[datetime]')?.dateTime || null,
    siteName: parsed.siteName || location.hostname,
    license,
    paywalled: schema.some((d) => /(?:^|\/)false$/i.test(d?.isAccessibleForFree)),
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
