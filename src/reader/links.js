// Los enlaces del artículo, en orden y sin repetir. Solo lee el DOM ya saneado: no hace ninguna petición.

/** { text, url, host } de cada enlace web. Las notas internas (#…) y los protocolos ajenos a la web se dejan fuera. */
export function articleLinks(root, baseUrl) {
  const seen = new Set();
  const links = [];
  for (const a of root.querySelectorAll('a[href]')) {
    const raw = a.getAttribute('href').trim();
    if (raw.startsWith('#')) continue;
    let url;
    try { url = new URL(raw, baseUrl || undefined); } catch { continue; } // relativo sin base o mal formado
    if (!/^https?:$/.test(url.protocol) || seen.has(url.href)) continue;
    seen.add(url.href);
    const label = a.textContent || a.querySelector('img')?.getAttribute('alt') || '';
    links.push({ text: label.replace(/\s+/g, ' ').trim() || url.hostname, url: url.href, host: url.hostname });
  }
  return links;
}
