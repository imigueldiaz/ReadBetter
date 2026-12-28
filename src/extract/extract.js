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

  // Metadatos académicos (etiquetas citation_* que lee Google Scholar): revistas, repositorios y preprints.
  const metas = (name) => [...document.querySelectorAll(`meta[name="${name}" i]`)].map((m) => m.content.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const first = (...names) => names.flatMap(metas)[0];
  let authors = metas('citation_author');
  if (!authors.length) authors = metas('citation_authors').flatMap((list) => list.split(/\s*;\s*/)).filter(Boolean);
  // LaTeXML (arXiv en HTML, ar5iv) no lleva esas etiquetas, y Readability toma por autoría la dirección de la filiación.
  // shortcut: un solo <span> con varios nombres se parte por comas, «&» y «and»; no distingue «Jr.».
  const latexml = authors.length ? [] : [...document.querySelectorAll('.ltx_authors .ltx_role_author .ltx_personname')].flatMap((el) => {
    const name = el.cloneNode(true);
    name.querySelectorAll('.ltx_note, sup, math').forEach((n) => n.remove());
    for (const br of name.querySelectorAll('br')) br.replaceWith('\u0000'); // tras el salto va la filiación
    return name.textContent.split('\u0000')[0].replace(/\s+/g, ' ').split(/\s*(?:[,;&]|\band\b)\s*/).map((n) => n.trim()).filter(Boolean);
  });
  if (latexml.length) authors = latexml;
  // La fecha de la versión, en la marca de agua de arXiv: «29 Sep 2005» → «2005 Sep 29».
  const stamp = latexml.length ? document.querySelector('#watermark-tr')?.textContent.match(/(\d{1,2}) ([A-Z][a-z]{2}) (\d{4})\s*$/) : null;
  const academic = Object.fromEntries(Object.entries({
    title: first('citation_title'),
    authors,
    journal: first('citation_journal_title'),
    volume: first('citation_volume'),
    issue: first('citation_issue'),
    firstPage: first('citation_firstpage'),
    lastPage: first('citation_lastpage'),
    doi: first('citation_doi')?.replace(/^(?:doi:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/i, '').match(/^10\.\d{4,9}\/\S+$/)?.[0],
    date: first('citation_publication_date', 'citation_date', 'citation_online_date') ?? (stamp && `${stamp[3]} ${stamp[2]} ${stamp[1]}`),
  }).filter(([, value]) => value?.length));

  // En una página que se actualiza (Wikipedia…), la bibliografía es de la última revisión, no de la publicación.
  const modified = meta('meta[property="article:modified_time"]')
    || schema.find((d) => /Article|Posting/.test(d?.['@type']) && typeof d.dateModified === 'string')?.dateModified
    || null;

  return {
    modified,
    academic,
    url: location.href,
    title: parsed.title || document.title,
    byline: latexml.join(', ') || (parsed.byline ?? null),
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
