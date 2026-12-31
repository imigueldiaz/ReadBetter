// Prueba la extensión en navegadores reales, con perfil temporal y sin ventana.
//   npm run test:e2e              Chrome y, si está instalado, LibreWolf/Firefox, en paralelo
//
// WebDriver BiDi aún no sabe pulsar el botón de una extensión en Firefox. Allí se usa una copia
// temporal que llama a la misma función cuando la URL pasa a terminar en #read; el clic en sí no queda cubierto.
//   SHOTS=carpeta npm run test:e2e   guarda además capturas
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import puppeteer from 'puppeteer-core';

const root = join(import.meta.dirname, '..');
const filler = 'Era una tarde de invierno y la lluvia golpeaba los cristales de la biblioteca municipal, donde los últimos lectores apuraban las páginas de sus novelas extraordinariamente voluminosas. ';
const body = `
  <h1>La biblioteca bajo la lluvia</h1>
  <p>El bibliotecario - viejo y cansado - dijo "buenas tardes" a todos... ${filler}</p>
  <p>- ¿Cierran ya? - preguntó Inés -. Aún me falta un capítulo.</p>
  <p>- Quedan diez minutos - respondió él.</p>
  <h2>El segundo piso</h2>
  <iframe src="//www.youtube.com/embed/abc"></iframe><iframe src="https://www.youtube.com:x/embed/abc"></iframe>
  <p>${filler}${filler}</p><p>${filler}El 50 % de las salas estaba vacío. <code>"a" - "b"</code>
  <math alttext="x^{2}"><semantics><msup><mi>x</mi><mn>2</mn></msup><annotation encoding="application/x-tex">TeX oculto</annotation></semantics></math></p>
  <p>${filler}<img src="x" onerror="document.title='pwned'"><a href="javascript:alert(1)">trampa</a></p>
  <p><img src="/foto.png" alt="Foto"></p><p>${filler}</p><figure><img src="/foto.png" alt="Foto"><figcaption>Pie</figcaption></figure>
  <p>* * *</p><p>Nota: ***</p><div id="blocked"><div></div><div><div>Contenido de un elemento incrustado bloqueado</div><div>Texto del tuit incrustado</div></div></div><script src="/blocked.js"></script><blockquote><p>${filler}</p></blockquote><p>${filler}<a href="#nota">1</a></p><p id="nota">${filler}</p>`;
const page = (attr, head = '') => `<!doctype html><html ${attr}><head><meta charset="utf-8"><link rel="license" href="https://creativecommons.org/licenses/by/4.0/">${head}<title>La biblioteca bajo la lluvia</title></head><body><nav>Menú</nav><article><p class="byline" rel="author">Gabriel García Márquez</p><time datetime="2026-12-20T23:30:00-05:00">20/12</time>${body}</article><script>1</script></body></html>`;

const tablesPage = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Tablas</title><meta property="article:published_time" content="2024-05-01T10:00:00Z"></head><body><article><p class="byline" rel="author">Ana</p><p>${filler}</p><table><caption>Población</caption><tr><th>Ciudad</th><th>Habitantes</th></tr><tr><td>Madrid</td><td>3,3 M</td></tr></table><table><tr><td></td><td><math display="block" alttext="a^2+b^2=c^2"><mi>a</mi></math></td><td></td><td>(1)</td></tr></table><p>Mira <a href="/otro">la fuente</a> y <a href="https://ejemplo.org/doc">el informe</a>.</p><h2>Referencias</h2><ol><li>Uno, A. (2022). Un estudio sobre las bibliotecas. https://doi.org/10.1000/xyz123</li><li>Dos, B. (2001). Otra cosa sobre la lluvia y los archivos.</li></ol></article></body></html>`;

const notesPage = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Notas</title></head><body><article><p class="byline" rel="author">Ana</p><p>${filler}Primera afirmación.<sup id="r1"><a href="#n1" role="doc-noteref">1</a></sup> ${filler}</p><p>${filler}Segunda afirmación.<sup id="r2"><a href="#n2" role="doc-noteref">2</a></sup></p><p>${filler}${filler}</p><section><ol><li id="n1">${filler}<a href="#r1">↩</a></li><li id="n2">Una nota corta con <a href="https://ejemplo.org/fuente">su fuente</a>. <a href="#r2">↩</a></li></ol></section></article></body></html>`;

const server = createServer((req, res) => {
  // El estilo lo pone un script, como en SmartBlock: así se comprueba cómo lo escribe cada navegador.
  if (req.url === '/blocked.js') return res.setHeader('content-type', 'text/javascript').end(`document.querySelector('#blocked > div + div').style.cssText = 'margin-top: 12px; background-color: light-dark(rgb(248, 248, 248), rgb(42, 42, 46));';`);
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('content-security-policy', "default-src 'self'"); // una CSP estricta no debe estorbar
  const paid = '<script type="application/ld+json">{"@graph":[{"@type":"WebSite"},{"@type":"NewsArticle","isAccessibleForFree":"False"}]}</script>';
  if (req.url.startsWith('/tablas')) return res.end(tablesPage);
  if (req.url.startsWith('/notas')) return res.end(notesPage);
  res.end(page(...({ '/es': ['lang="es_ES"'], '/mal': ['lang="en"'], '/pago': ['lang="es"', paid] }[req.url.split('?')[0]] ?? [''])));
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const origin = `http://127.0.0.1:${server.address().port}`;

const targets = [
  { name: 'chrome', dist: 'chrome', options: { channel: 'chrome', pipe: true, enableExtensions: true } },
];
const gecko = [process.env.FIREFOX, 'C:/Program Files/LibreWolf/librewolf.exe', 'C:/Program Files/Mozilla Firefox/firefox.exe'].find((p) => p && existsSync(p));
if (gecko) {
  targets.push({ name: 'gecko', dist: 'firefox', options: { browser: 'firefox', executablePath: gecko, env: { ...process.env, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1' }, extraPrefsFirefox: {
    // Evita el diálogo modal de LibreWolf «¿pedir las páginas en inglés?», que bloquea la primera carga.
    'privacy.spoof_english': 1,
  } } });
} else console.log('gecko: no hay LibreWolf ni Firefox; define FIREFOX=ruta');

function geckoTestCopy() {
  const dir = mkdtempSync(join(tmpdir(), 'readbetter-e2e-'));
  cpSync(join(root, 'dist/firefox'), dir, { recursive: true });
  const file = join(dir, 'manifest.json');
  const manifest = JSON.parse(readFileSync(file, 'utf8'));
  writeFileSync(file, JSON.stringify({ ...manifest, host_permissions: ['http://127.0.0.1/*'] }));
  appendFileSync(join(dir, 'background/background.js'), `
const seen = new Set();
api.tabs.onUpdated.addListener((id, change, tab) => {
  if (!change.url?.endsWith('#read') || seen.has(change.url)) return;
  seen.add(change.url);
  openReader(tab);
});`);
  return dir;
}

async function check({ name, dist, options }) {
  const isGecko = name === 'gecko';
  const dir = isGecko ? geckoTestCopy() : join(root, 'dist', dist);
  const downloads = mkdtempSync(join(tmpdir(), 'readbetter-descargas-'));
  const extraPrefsFirefox = { ...options.extraPrefsFirefox, 'browser.download.folderList': 2, 'browser.download.dir': downloads, 'browser.download.useDownloadDir': true, 'browser.download.always_ask_before_handling_new_types': false };
  const browser = await puppeteer.launch({ headless: true, ...options, ...(isGecko ? { extraPrefsFirefox } : { downloadBehavior: { policy: 'allow', downloadPath: downloads } }) });
  try {
    const extension = await browser.installExtension(dir);
    if (!isGecko) {
      // El clic se pierde si llega antes de que el service worker recién instalado registre su oyente.
      const worker = await (await browser.waitForTarget((t) => t.type() === 'service_worker')).worker();
      while (!(await worker.evaluate(() => chrome.action?.onClicked.hasListeners()))) await new Promise((r) => setTimeout(r, 50));
    }
    const tab = await browser.newPage();
    tab.setDefaultTimeout(10000);
    tab.on('pageerror', (e) => { if (!tab.url().startsWith('http')) console.error(`${name}: error en ${tab.url()}`, e); });
    await tab.setViewport({ width: 1100, height: 900 });
    const open = async (path) => {
      await tab.goto(origin + path);
      await tab.bringToFront();
      if (isGecko) await tab.evaluate(() => { location.hash = 'read'; });
      else await tab.triggerExtensionAction(extension);
      await tab.waitForSelector('#content p'); // waitForFunction usa eval y la CSP lo impide
    };
    const shot = async (label) => {
      if (!process.env.SHOTS) return;
      mkdirSync(process.env.SHOTS, { recursive: true });
      await tab.evaluate(async () => { await Promise.allSettled(document.getAnimations().map((a) => a.finished)); }); // sin fundidos a medias
      await tab.screenshot({ path: join(process.env.SHOTS, `${name}-${label}.png`) });
    };
    const set = (field, value) => tab.evaluate((f, v) => {
      const el = document.querySelector(`[name=${f}][value="${CSS.escape(v)}"]`) ?? document.querySelector(`[name=${f}]`);
      if (el.type === 'radio') el.checked = true; else el.value = v;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, field, value);

    await open('/es');
    const text = await tab.$eval('#content', (el) => el.textContent);
    const margins = await tab.$$eval('#content :is(p, figure):has(img)', (list) => list.map((el) => [el.className, parseFloat(getComputedStyle(el).marginTop) / parseFloat(getComputedStyle(el).fontSize)]));
    assert.deepEqual(margins.map(([name, em]) => [name, em > 2]), [['', false], ['media image', true], ['image', true]], 'aire en las imágenes, no en los párrafos con iconos');
    assert.match(text, /El bibliotecario —viejo y cansado— dijo «buenas tardes» a todos…/);
    assert.match(text, /—¿Cierran ya\? —preguntó Inés—\. Aún/);
    assert.match(text, /"a" - "b"/);
    assert.doesNotMatch(text, /TeX oculto/, 'la fuente de la fórmula no se ve');
    assert.equal(await tab.$$eval('#content hr', (all) => all.length), 1, 'los asteriscos sueltos son un separador; los que acompañan texto, no');
    assert.deepEqual(await tab.$$eval('#content blockquote', (all) => all.map((q) => q.textContent).filter((t) => /incrustado/.test(t))), ['Texto del tuit incrustado'], 'del incrustado bloqueado queda el texto, sin el rótulo');
    const state = await tab.evaluate(async () => {
      await document.fonts.ready;
      const second = document.querySelector('#content p + p');
      return {
        lang: document.querySelector('#article').lang,
        indent: parseFloat(getComputedStyle(second).textIndent),
        first: parseFloat(getComputedStyle(document.querySelector('#content p')).textIndent),
        font: [...document.fonts].some((f) => f.family.includes('Literata') && f.status === 'loaded'),
        unsafe: document.querySelectorAll('[onerror], a[href^="javascript"], #content script').length,
        title: document.title,
      };
    });
    assert.equal(state.lang, 'es-ES');
    assert.ok(state.indent > 0 && state.first === 0, 'sangría salvo en el primer párrafo');
    assert.ok(state.font, 'la fuente incluida se carga');
    assert.equal(state.unsafe, 0);
    assert.equal(await tab.$eval('#content a[href*="youtube"]', (el) => el.href), 'http://www.youtube.com/embed/abc', 'vídeo sin protocolo: queda como enlace');
    assert.equal(state.title, 'La biblioteca bajo la lluvia');
    await shot('es');

    const gap = () => tab.$eval('#content p', (el) => parseFloat(getComputedStyle(el).marginBottom) / parseFloat(getComputedStyle(el).fontSize));
    assert.equal(await gap(), 0, 'con sangría no hay espacio entre párrafos');
    await set('paragraph', 'spaced');
    assert.equal(await gap(), 1);
    await set('paragraph', 'auto');
    assert.equal(await gap(), 0, 'cambiar el tipo de párrafo recupera su espacio habitual');
    await set('gap', '0.5');
    assert.equal(await gap(), 0.5);

    const citation = () => tab.$eval('#citationText', (el) => el.textContent);
    assert.match(await citation(), /^García Márquez, G\. \(2026, (20 de diciembre|December 20)\)\. La biblioteca bajo la lluvia\. .*http:\/\/127/);
    await tab.evaluate(() => {
      window.copied = null;
      navigator.clipboard.write = async ([item]) => {
        window.copied = await Promise.all(['text/plain', 'text/html'].map(async (type) => (await item.getType(type)).text()));
      };
    });
    await tab.click('#copyCitation');
    await tab.waitForSelector('#copyStatus:not(:empty)');
    const [plain, html] = await tab.evaluate(() => window.copied);
    assert.equal(plain, await citation());
    assert.match(html, /<i>La biblioteca bajo la lluvia<\/i>/);

    // Copiar un fragmento: la selección se sale del artículo y se recorta a él
    const waitCopy = async () => {
      await tab.waitForSelector('#toast:not(:empty)');
      assert.doesNotMatch(await tab.$eval('#toast', (el) => el.textContent), /No se|Could not/);
      return tab.evaluate(() => { document.querySelector('#toast').textContent = ''; return window.copied; });
    };
    await tab.evaluate(() => {
      const last = document.querySelector('#content').querySelectorAll('p');
      getSelection().setBaseAndExtent(last[last.length - 1].firstChild, 0, document.querySelector('#citationTitle').firstChild, 2);
    });
    await tab.waitForSelector('#fragment:not([hidden])');
    const beside = await tab.evaluate(() => {
      const button = document.querySelector('#copyFragment').getBoundingClientRect();
      return button.bottom < document.querySelector('#citationTitle').getBoundingClientRect().top;
    });
    assert.ok(beside, 'el botón queda junto al texto, no junto a lo que sobra de la selección');
    await tab.$eval('#copyFragment', (el) => el.scrollIntoView({ block: 'center' }));
    await shot('fragmento');
    await tab.click('#copyFragment');
    const [quotePlain, quoteHtml] = await waitCopy();
    assert.equal(quotePlain, `> ${filler.trim()}\n\n${await citation()}`);
    assert.match(quoteHtml, /^<blockquote lang="es-ES">[^]*<\/blockquote><p>García Márquez, G\. .*<i>La biblioteca/);
    await tab.evaluate(() => getSelection().removeAllRanges());
    await tab.waitForSelector('#fragment[hidden]');

    // Exportar
    await tab.evaluate(() => {
      navigator.clipboard.write = async ([item]) => { window.copied = await (await item.getType('text/plain')).text(); };
    });
    await set('tags', 'captura');
    await tab.evaluate(() => {
      const [first] = document.querySelectorAll('#content p + p');
      getSelection().selectAllChildren(first);
    });
    await tab.waitForSelector('#fragment:not([hidden])');
    await tab.click('#noteFragment');
    await tab.type('#note', 'Mi nota');
    await shot('nota');
    await tab.click('#copyNote');
    const noted = await waitCopy();
    assert.match(noted, /\nlicense: "https:\/\/creativecommons[^\n]*\ncontent: excerpt\ntypography: corrected\ntags: \["captura"\]\n---\n\n# La biblioteca[^]*\n> [^]*\n\nMi nota\n\n---\n\nGarcía Márquez, G\. /);
    await tab.evaluate(() => getSelection().removeAllRanges());
    await tab.waitForSelector('#fragment[hidden]');
    await tab.click('[popovertarget=exportMenu]');
    await shot('exportar');
    await tab.click('#copyMarkdown');
    const exported = await waitCopy();
    assert.match(exported, /^---\ntitle: "La biblioteca bajo la lluvia"\ndisplayName: "La biblioteca bajo la lluvia"\nauthor: \["Gabriel García Márquez"\]\n/);
    assert.match(exported, /\n# La biblioteca bajo la lluvia\n\n20\/12\n\nEl bibliotecario —viejo y cansado— dijo «buenas tardes»/);
    assert.match(exported, /\$x\^\{2\}\$/, 'la fórmula se exporta en TeX');
    assert.match(exported, /\n## El segundo piso\n[^]*`"a" - "b"`[^]*\n> Era una tarde[^]*\n---\n\nGarcía Márquez, G\. .*\*La biblioteca bajo la lluvia\*.*<http:.*>\n$/);
    await tab.click('[popovertarget=exportMenu]');
    await tab.click('#downloadMarkdown');
    const file = 'La biblioteca bajo la lluvia.md';
    // Gecko crea el archivo vacío antes de escribirlo: se espera a que tenga contenido.
    for (let i = 0; i < 100 && !(readdirSync(downloads).includes(file) && readFileSync(join(downloads, file), 'utf8')); i++) await new Promise((r) => setTimeout(r, 50));
    assert.deepEqual(readdirSync(downloads), [file]);
    assert.equal(readFileSync(join(downloads, file), 'utf8'), exported);

    // Sin imágenes: ni se ven, ni se imprimen, ni se exportan; las de una frase se quedan
    const shown = () => tab.$$eval('#content img', (list) => list.map((el) => el.checkVisibility()));
    const exportNow = async () => {
      await tab.click('[popovertarget=exportMenu]');
      await tab.click('#copyMarkdown');
      return waitCopy();
    };
    assert.match(exported, /!\[Foto\][^]*Pie/);
    assert.deepEqual(await shown(), [true, true, true]);
    await tab.click('#images');
    assert.equal(await tab.$eval('#images', (el) => el.getAttribute('aria-pressed')), 'false');
    assert.deepEqual(await shown(), [true, false, false]);
    await shot('sin-imagenes');
    if (!isGecko) { // BiDi no imita la impresión
      await tab.emulateMediaType('print');
      assert.deepEqual(await shown(), [true, false, false], 'al imprimir');
      await tab.emulateMediaType(null);
    }
    const bare = await exportNow();

    // Lectura estimada: la línea y su aviso
    assert.match(await tab.$eval('#readabilityText', (el) => el.textContent), /^\d+ min/);
    const estimate = () => tab.$eval('#readabilityTip', (el) => el.checkVisibility({ visibilityProperty: true }) && el.textContent.length > 0);
    assert.equal(await estimate(), false);
    await tab.evaluate(() => scrollTo(0, 0));
    await tab.hover('#readabilityInfo');
    await tab.waitForSelector('#readabilityTip', { visible: true });
    assert.equal(await estimate(), true, 'el aviso de la estimación sale al pasar el ratón');
    await new Promise((r) => setTimeout(r, 300)); // fin de la transición
    await shot('estimacion');
    await tab.hover('#title');
    const autoTags = () => tab.$eval('[name=autoTags]', (el) => el.click());
    const badges = () => tab.$$eval('#keywords li', (list) => list.map((el) => el.textContent));
    assert.deepEqual(await badges(), []);
    await autoTags();
    const words = await badges();
    assert.ok(words.length > 0 && await tab.$eval('#keywords', (el) => el.previousElementSibling.id === 'title' && el.checkVisibility()));
    assert.ok((await exportNow()).includes(`\ntags: ${JSON.stringify(['captura', ...words])}\n`), 'se exportan las mismas palabras y en el mismo orden');
    await tab.evaluate(() => scrollTo(0, 0));
    for (const theme of ['sepia', 'nord']) {
      await set('theme', theme);
      await shot(`palabras-${theme}`);
    }
    await set('theme', 'auto');
    await autoTags();
    assert.deepEqual(await badges(), []);
    assert.doesNotMatch(bare, /!\[Foto\]|\nPie\n/);
    assert.match(bare, /El bibliotecario[^]*\n## El segundo piso/);
    await tab.evaluate(() => getSelection().selectAllChildren(document.querySelector('#content')));
    await tab.waitForSelector('#fragment:not([hidden])');
    await tab.$eval('#noteFragment', (el) => el.click());
    await tab.click('#copyNote');
    const bareNote = await waitCopy();
    assert.match(bareNote, /> ## El segundo piso/);
    assert.doesNotMatch(bareNote, /!\[Foto\]|> Pie/);
    await tab.evaluate(() => getSelection().removeAllRanges());
    await tab.waitForSelector('#fragment[hidden]');
    await set('quotes', 'curly');
    assert.deepEqual(await shown(), [true, false, false], 'recomponer el texto no las devuelve');
    await set('quotes', 'auto');
    await tab.click('#images');
    assert.deepEqual(await shown(), [true, true, true]);
    assert.equal(await exportNow(), exported);

    await tab.$eval('#citationAuthors', (el) => { el.value = 'Pérez, Ana'; el.dispatchEvent(new Event('input')); });
    assert.match(await citation(), /^Pérez, A\. \(/);
    await tab.$eval('#citation', (el) => el.scrollIntoView({ block: 'end' }));
    await shot('cita');
    await set('citation', 'none');
    assert.equal(await tab.$eval('#citation', (el) => el.hidden), true);
    await set('citation', 'apa');
    await tab.evaluate(() => scrollTo(0, 0));

    await set('quotes', 'curly');
    assert.match(await tab.$eval('#content', (el) => el.textContent), /“buenas tardes”/);
    await set('theme', 'ember');
    await tab.click('[popovertarget=panel]');
    const unfolded = () => tab.$$eval('#panel #appearance, #panel #themes details', (list) => list.map((el) => el.open));
    assert.deepEqual(await unfolded(), [false, false, false], '«Aspecto» y sus grupos empiezan plegados');
    await shot('panel-plegado');
    await tab.click('#appearance > summary');
    await tab.click('#themes details:nth-of-type(1) > summary');
    await tab.click('#themes details:nth-of-type(2) > summary');
    assert.deepEqual(await unfolded(), [true, true, true]);
    await shot('panel');
    assert.doesNotMatch(await tab.$eval('#panel', (el) => el.innerText), /theme_/, 'todos los temas tienen nombre');
    const overflow = await tab.evaluate(() => {
      const name = document.querySelector('#themes span');
      const before = name.textContent;
      name.textContent = 'x'.repeat(40);
      const panel = document.querySelector('#panel');
      const extra = panel.scrollWidth - panel.clientWidth;
      name.textContent = before;
      return extra;
    });
    assert.equal(overflow, 0, 'un nombre largo no ensancha el panel');
    const linkStyle = () => tab.$eval('#content a:not(:has(img, video))', (el) => {
      const { textDecorationLine, backgroundColor } = getComputedStyle(el);
      return [textDecorationLine, backgroundColor];
    });
    await set('theme', 'custom');
    const customColors = () => tab.$$eval('#custom [type=color]', (inputs) => inputs.slice(0, 3).map((el) => el.value));
    assert.deepEqual(await customColors(), ['#282320', '#e6d8c3', '#e8a765'], 'a medida parte del tema activo');
    await set('customLinkBg', '#ffcc00');
    await tab.click('[name=customUnderline]');
    await tab.click('[name=customLinkFill]');
    assert.deepEqual(await linkStyle(), ['none', 'rgb(255, 204, 0)'], 'a medida: sin subrayado y con fondo');
    await shot('panel-a-medida');
    await set('theme', 'ember');
    assert.deepEqual(await linkStyle(), ['underline', 'rgba(0, 0, 0, 0)'], 'los demás temas no cambian');
    await tab.click('[name=theme][value=custom] + span');
    await tab.click('[name=customUnderline]');
    await tab.click('[name=customLinkFill]');
    await set('theme', 'ember');
    // Un cambio hecho en otro lector se aplica en este
    const elsewhere = (patch) => tab.evaluate(async (values) => {
      document.hasFocus = () => false;
      const { storage } = globalThis.browser ?? chrome;
      const { settings } = await storage.local.get('settings');
      await storage.local.set({ settings: { ...settings, ...values } });
    }, patch);
    await tab.$eval('#content p', (el) => el.classList.add('seen'));
    await elsewhere({ size: 30 });
    await tab.waitForSelector('html[style*="--size: 30px"]');
    assert.equal(await tab.$eval('[name=size]', (el) => el.value), '30');
    assert.ok(await tab.$('#content .seen'), 'cambiar el tamaño no recompone el texto');
    await elsewhere({ quotes: 'auto' });
    await tab.waitForSelector('#content:not(:has(.seen))');
    assert.match(await tab.$eval('#content', (el) => el.textContent), /«buenas tardes»/);
    await elsewhere({ quotes: 'curly' });
    await tab.evaluate(() => { delete document.hasFocus; });
    // Recarga desde la página: BiDi no completa reload() en páginas de extensión.
    await tab.evaluate(() => { document.querySelector('#content').remove(); location.reload(); });
    await tab.waitForSelector('#content p');
    assert.equal(await tab.$eval('[name=quotes]', (el) => el.value), 'curly', 'los ajustes persisten');
    assert.match(await citation(), /^Pérez, A\. \(/, 'la autoría corregida persiste');
    assert.equal(await gap(), 0.5);
    assert.equal(await tab.$eval('[name=gap]', (el) => el.value), '0.5');

    await tab.keyboard.press('Escape');
    await tab.click('#close');
    await tab.waitForSelector('body > article');

    // Tras seguir una nota al pie, «atrás» no saldría del lector
    const openNote = async (path) => {
      await open(path);
      await tab.$eval('#content a[href^="#"]', (el) => el.click());
      assert.match(await tab.evaluate(() => location.hash), /nota$/);
    };
    await openNote('/es?nota');
    await tab.click('#close');
    await tab.waitForSelector('body > article');
    assert.equal(tab.url().split('#')[0], `${origin}/es?nota`); // en Gecko lleva #read
    if (!isGecko) {
      await openNote('/es?boton');
      await tab.triggerExtensionAction(extension);
      await tab.waitForSelector('body > article');
      assert.equal(tab.url(), `${origin}/es?boton`);
      await open('/es?atras');
      // Una copia del lector sin historial: no hay «atrás»
      const [target] = await Promise.all([
        browser.waitForTarget((t) => t.type() === 'page' && t !== tab.target() && t.url() === tab.url()),
        tab.evaluate(() => { chrome.tabs.create({ url: location.href }); }),
      ]);
      const copy = await target.page();
      await copy.waitForSelector('#content p');
      await copy.triggerExtensionAction(extension);
      await copy.waitForSelector('body > article', { timeout: 10000 });
      assert.equal(copy.url(), `${origin}/es?atras`);
      await copy.close();
      await tab.bringToFront();
      await tab.triggerExtensionAction(extension);
      await tab.waitForSelector('body > article');
    }

    // Artículo caducado: sin panel, y sin errores al cambiar el ancla
    await open('/es?caducado');
    await tab.evaluate(() => { location.href = location.href.replace(/id=[^&]+/, 'id=caducado'); });
    await tab.waitForSelector('body:not(:has(#panel))');
    const failures = [];
    const note = (e) => failures.push(e.message);
    tab.on('pageerror', note);
    await tab.evaluate(async () => { location.hash = 'x'; await new Promise((r) => setTimeout(r, 200)); });
    tab.off('pageerror', note);
    assert.deepEqual(failures, []);

    await open('/sin-idioma');
    console.log(`${name}: sin lang → ${await tab.$eval('#langHint', (el) => el.textContent)}`);
    assert.match(await tab.$eval('#langHint', (el) => el.textContent), /navegador|browser/);
    // El texto es español: avisa solo si el navegador está en otro idioma (en GitHub, en inglés).
    if (await tab.evaluate(() => (globalThis.browser ?? chrome).i18n.getUILanguage().startsWith('es'))) {
      assert.equal(await tab.$eval('#langNotice', (el) => el.hidden), true, 'sin aviso si el idioma cuadra');
    } else await tab.waitForSelector('#langNotice:not([hidden])');

    await open('/pago');
    assert.deepEqual(await tab.evaluate(() => ['copyMarkdown', 'downloadMarkdown', 'paywalled'].map((id) => document.getElementById(id).hidden)), [true, true, false]);

    // Tablas y enlaces: bajo el artículo, fuera de su texto
    await open('/tablas');
    assert.equal(await tab.$eval('#extras', (el) => el.hidden), false, 'hay una tabla y enlaces');
    assert.equal(await tab.$('#content #extras'), null, 'el panel no forma parte del texto del artículo');
    assert.match(await tab.$eval('#tableList li', (el) => el.textContent), /^(Tabla|Table) 1: Población/);
    assert.equal(await tab.$$eval('#tableList button', (all) => all.length), 0, 'el índice no tiene botones');
    assert.equal(await tab.$$eval('#content .copy-tools', (all) => all.length), 2, 'un juego de iconos para la tabla y otro para la ecuación');
    assert.equal(await tab.$$eval('#content .copy-tools button', (all) => all.length), 5, 'CSV, CSV con punto y coma, TSV, LaTeX y Markdown');
    assert.match(await tab.$eval('#equationList li', (el) => el.textContent), /\(1\)/, 'la ecuación maquetada como tabla se lista, con su número');
    assert.equal(await tab.$eval('#content .equation .copy-tools', (el) => el.parentElement.classList.contains('equation')), true, 'los iconos de la ecuación van dentro de su bloque');
    assert.deepEqual(await tab.$$eval('#linkList a', (all) => all.map((a) => a.href)), ['https://ejemplo.org/doc', 'https://doi.org/10.1000/xyz123'], 'sin enlaces internos, DOI incluido y sin repetir');
    assert.match(await tab.$eval('#price', (el) => el.textContent), /50 ?%.*2019/, 'índice de Price desde el año del artículo');
    await tab.evaluate(() => {
      const create = URL.createObjectURL;
      URL.createObjectURL = (blob) => { window.exported = blob; return create.call(URL, blob); };
      HTMLAnchorElement.prototype.click = function () { window.exportedName = this.download; };
    });
    await tab.$eval('#exportRis', (el) => el.click());
    assert.deepEqual(await tab.evaluate(async () => [window.exportedName, (await window.exported.text()).match(/^DO {2}- .*$/m)?.[0]]), ['Tablas.ris', 'DO  - 10.1000/xyz123']);
    await tab.evaluate(() => {
      navigator.clipboard.write = async ([item]) => { window.copied = await (await item.getType('text/html')).text(); };
      getSelection().selectAllChildren(document.querySelector('#content'));
    });
    await tab.waitForSelector('#fragment:not([hidden])');
    await tab.click('#copyFragment');
    await tab.waitForSelector('#toast:not(:empty)');
    const tableQuote = await tab.evaluate(() => window.copied);
    assert.match(tableQuote, /<table/);
    assert.doesNotMatch(tableQuote, /copy-tools|<button/, 'los iconos de copiar no viajan con el fragmento');

    // Notas al pie: un emergente que cabe en la ventana y desde el que se copia la nota
    await open('/notas');
    const ref = '#content a[role="doc-noteref"]';
    const popup = () => tab.$eval('#notePopup', (el) => (el.matches(':popover-open') ? el.textContent : ''));
    const fits = () => tab.$eval('#notePopup', (el) => {
      const { left, right, top, bottom } = el.getBoundingClientRect();
      return [left >= 0, right <= innerWidth, top >= 0, bottom <= innerHeight, el.scrollHeight <= el.clientHeight, el.scrollWidth <= el.clientWidth];
    });
    const whole = [true, true, true, true, true, true];
    await tab.hover(ref);
    await tab.waitForSelector('#notePopup:popover-open');
    assert.match(await popup(), /^1 Era una tarde[^]*(Ir a la nota|Go to note)$/);
    assert.deepEqual(await fits(), whole, 'el emergente cabe sin barras');
    await shot('nota-emergente');
    await tab.evaluate(() => {
      navigator.clipboard.write = async ([item]) => { window.copied = await (await item.getType('text/plain')).text(); };
    });
    await tab.click('#notePopup button');
    await tab.waitForSelector('#notePopup button::-p-text(Copiada), #notePopup button::-p-text(Copied)');
    assert.match(await tab.evaluate(() => window.copied), /^Era una tarde/, 'se copia la nota, sin su signo ni los botones');
    await tab.keyboard.press('Escape');
    await tab.waitForSelector('#notePopup:not(:popover-open)');
    await tab.goto(origin);
    await tab.setViewport({ width: 360, height: 740 });
    await open('/notas?movil');
    await tab.$eval(ref, (el) => el.scrollIntoView({ block: 'center' }));
    await tab.hover(ref);
    await tab.waitForSelector('#notePopup:popover-open');
    assert.deepEqual(await fits(), whole, 'el emergente cabe en el móvil');
    await shot('nota-movil');
    await tab.goto(origin);
    await tab.setViewport({ width: 360, height: 360 }); // tan baja que solo cabe reduciendo la letra
    await open('/notas?bajo');
    await tab.$eval(ref, (el) => el.scrollIntoView({ block: 'center' }));
    await tab.hover(ref);
    await tab.waitForSelector('#notePopup[style*="font-size"]:popover-open');
    assert.deepEqual(await fits(), whole, 'el emergente reduce la letra antes de desplazarse');
    await tab.goto(origin);
    await tab.setViewport({ width: 1100, height: 900 });
    await open('/notas?restaura'); // Gecko no reabre una dirección ya visitada

    // Página en español que se declara en inglés
    await set('quotes', 'auto');
    await open('/mal');
    await tab.waitForSelector('#langNotice:not([hidden])');
    assert.match(await tab.$eval('#content', (el) => el.textContent), /“buenas tardes”/);
    await shot('aviso');
    await tab.click('#useLangSite');
    await tab.waitForSelector('#langNotice[hidden]');
    assert.match(await tab.$eval('#content', (el) => el.textContent), /«buenas tardes»/);
    await open('/mal?otra');
    assert.match(await tab.$eval('#langHint', (el) => el.textContent), /este sitio|this site/);
    assert.equal(await tab.$eval('#langNotice', (el) => el.hidden), true);
    assert.equal(await tab.$eval('#rememberSite', (el) => el.checked), true);

    // Vistas del texto
    const show = (value) => tab.$eval('#view', (el, v) => { el.value = v; el.dispatchEvent(new Event('change')); }, value);
    await show('changes');
    assert.ok(await tab.evaluate(() => CSS.highlights.get('changes').size) > 5);
    await shot('cambios');
    await show('original');
    assert.match(await tab.$eval('#content', (el) => el.textContent), /bibliotecario - viejo y cansado - dijo "buenas tardes"/);
    assert.equal(await tab.evaluate(() => CSS.highlights.has('changes')), false);

    // Valores por defecto de cada idioma
    const layout = () => tab.evaluate(() => [document.documentElement.style.getPropertyValue('--width'), document.querySelector('[name=width]').value, document.querySelector('#langDefault').checked]);
    const read = (lang) => tab.$eval('#articleLang', (el, v) => { el.value = v; el.dispatchEvent(new Event('change')); }, lang);
    const toggle = () => tab.$eval('#langDefault', (el) => el.click());
    assert.deepEqual(await layout(), ['66ch', '66', false]);
    await toggle();
    await set('width', '80');
    assert.deepEqual(await layout(), ['80ch', '80', true]);
    await read('en-US');
    assert.deepEqual(await layout(), ['66ch', '66', false], 'otro idioma usa los generales');
    await toggle();
    await set('width', '50');
    await read('es-MX');
    assert.deepEqual(await layout(), ['80ch', '80', true], 'cada idioma conserva los suyos');
    await toggle();
    assert.deepEqual(await layout(), ['66ch', '66', false], 'al desmarcar vuelve a los generales');
    await open('/mal?tercera');
    await read('en-US');
    assert.deepEqual(await layout(), ['50ch', '50', true], 'persiste en otro artículo');
    await toggle();

    // Volver a «Detectado» olvida el sitio
    await tab.$eval('#articleLang', (el) => { el.value = ''; el.dispatchEvent(new Event('change')); });
    const savedSites = () => tab.evaluate(async () => Object.keys((await (globalThis.browser ?? chrome).storage.local.get('sites')).sites).length);
    for (let i = 0; i < 20 && await savedSites(); i++) await new Promise((r) => setTimeout(r, 50));
    assert.equal(await savedSites(), 0);

    // Pantalla de móvil: nada se sale por los lados ni tapa la barra
    // Gecko no deja cambiar el tamaño dentro de la extensión
    await tab.goto(origin);
    await tab.setViewport({ width: 360, height: 740 });
    await open('/es?movil');
    const outside = () => tab.evaluate(() => [...document.querySelectorAll('html, .bar *, :popover-open, :popover-open *, dialog[open], dialog[open] *')]
      .filter((el) => el.checkVisibility({ visibilityProperty: true }) && el.getClientRects().length)
      .filter((el) => { const { left, right } = el.getBoundingClientRect(); return left < 0 || right > innerWidth; })
      .map((el) => `${el.tagName}#${el.id}.${el.className}`).concat(document.documentElement.scrollWidth > innerWidth ? ['desborda'] : []));
    assert.deepEqual(await outside(), [], 'barra');
    assert.ok(await tab.$eval('.bar', (el) => el.offsetHeight) <= 54, 'la barra ocupa una línea'); // los menús se abren a 3.4rem
    assert.deepEqual(await tab.$$eval('.bar button', (list) => list.map((el) => [el.title, el.ariaLabel, Boolean(el.querySelector('svg'))]).filter(([title, label, icon]) => !title || title !== label || !icon)), [], 'los botones con icono llevan nombre');
    await shot('movil');
    await tab.click('#readabilityInfo');
    await tab.waitForSelector('#readabilityTip', { visible: true });
    assert.deepEqual(await tab.$eval('#readabilityTip', (el) => { const { left, right } = el.getBoundingClientRect(); return [left >= 0, right <= innerWidth]; }), [true, true], 'el aviso cabe');
    await new Promise((r) => setTimeout(r, 300)); // fin de la transición
    await shot('movil-estimacion');
    await tab.$eval('#readabilityInfo', (el) => el.blur());
    await tab.click('[popovertarget=exportMenu]');
    assert.deepEqual(await outside(), [], 'exportar');
    await shot('movil-exportar');
    await tab.click('[popovertarget=exportMenu]');
    await tab.click('[popovertarget=panel]');
    assert.deepEqual(await outside(), [], 'panel');
    await shot('movil-panel');
    await tab.click('#appearance > summary');
    await tab.click('#themes details:nth-of-type(1) > summary');
    await tab.click('#themes details:nth-of-type(2) > summary');
    assert.deepEqual(await outside(), [], 'panel desplegado');
    await shot('movil-panel-temas');
    await tab.click('#openAdvanced');
    assert.deepEqual(await outside(), [], 'avanzado');
    await shot('movil-avanzado');
    await tab.click('#closeAdvanced');
    await tab.goto(origin);
    await tab.setViewport({ width: 1100, height: 900 });
    await open('/es?avanzado');

    // Avanzado: CSS y reglas del usuario
    await tab.click('[popovertarget=panel]');
    const tip = () => tab.$eval('#advancedTip', (el) => el.checkVisibility({ visibilityProperty: true }));
    assert.equal(await tip(), false, 'el aviso está oculto');
    await tab.hover('#openAdvanced');
    assert.equal(await tip(), true, 'el aviso sale al pasar el ratón');
    await shot('avanzado');
    const modal = () => tab.$eval('#advanced', (el) => el.matches(':modal'));
    await tab.click('#openAdvanced');
    assert.equal(await modal(), true);
    assert.equal(await tab.$('#panel:popover-open'), null, 'el diálogo sustituye al panel');
    const box = await tab.$eval('#advanced', (el) => {
      const { left, right, top, bottom } = el.getBoundingClientRect();
      return { x: left + right - document.documentElement.clientWidth, y: top + bottom - innerHeight, extra: el.scrollWidth - el.clientWidth };
    });
    assert.ok(Math.abs(box.x) < 20 && Math.abs(box.y) < 20 && box.extra === 0, `centrado y sin desbordar: ${JSON.stringify(box)}`);
    await shot('avanzado-modal');
    for (const dismiss of [() => tab.click('#closeAdvanced'), () => tab.keyboard.press('Escape'), () => tab.mouse.click(5, 300)]) {
      await dismiss();
      assert.equal(await modal(), false, `se cierra: ${dismiss}`);
      await tab.click('[popovertarget=panel]');
      await tab.click('#openAdvanced');
    }
    for (const [button, expected] of [['#showCss', /#advancedTip \{/], ['#showRules', /"medium\.com"/]]) {
      await tab.click(button);
      assert.match(await tab.$eval('#builtin:modal #builtinCode', (el) => el.textContent), expected);
      await shot(button.slice(1));
      await tab.click('#closeBuiltin');
      assert.equal(await modal(), true, 'al cerrar se vuelve a Avanzado');
    }
    await set('css', '#panel, #article { display: none }');
    const hidden = () => tab.$eval('#article', (el) => getComputedStyle(el).display === 'none');
    assert.equal(await hidden(), true, 'el CSS propio se aplica al momento');
    await tab.evaluate(() => { location.hash = 'safe'; });
    await tab.waitForSelector('#article', { visible: true });
    await set('css', '#article { letter-spacing: 1px }');
    const savedRules = () => tab.evaluate(async () => (await (globalThis.browser ?? chrome).storage.local.get('settings')).settings.rules);
    const waitRules = async (value) => {
      for (let i = 0; i < 20 && await savedRules() !== value; i++) await new Promise((r) => setTimeout(r, 50));
      assert.equal(await savedRules(), value);
    };
    const good = '[{ "hosts": ["127.0.0.1"], "remove": "blockquote" }]';
    await set('rules', good);
    await waitRules(good);
    await set('rules', '[{ "hosts": ["127.0.0.1"], "remove": "p:nope(" }]');
    assert.match(await tab.$eval('#rulesError', (el) => el.textContent), /\[0\]\.remove/);
    await tab.$eval('#rulesError', (el) => el.scrollIntoView({ block: 'center' }));
    await shot('avanzado-error');
    await waitRules(good); // lo inválido no se guarda
    await open('/es?reglas');
    assert.equal(await tab.$('#content blockquote'), null, 'la regla propia se aplica');
    assert.equal(await tab.$eval('#article', (el) => getComputedStyle(el).letterSpacing), '1px', 'el CSS propio persiste');
    await set('tags', 'lectura');
    await tab.$eval('#reset', (el) => el.click());
    assert.equal(await tab.$eval('[name=tags]', (el) => el.value), 'lectura', 'restablecer conserva las etiquetas');
    assert.equal(await tab.$eval('[name=rules]', (el) => el.value), good, 'restablecer conserva las reglas');
    const greedy = '[{ "page": "html", "remove": "html" }]';
    await set('rules', greedy);
    await waitRules(greedy);
    await open('/es?codicia');
    assert.ok(await tab.$('#content blockquote'), 'si las reglas propias rompen la extracción, se prescinde de ellas');
    console.log(`${name}: correcto (${await browser.version()})`);
  } catch (error) {
    process.exitCode = 1;
    console.error(`${name}: FALLO`, error);
    for (const p of await browser.pages()) {
      console.error(name, p.url(), await p.evaluate(() => document.body?.innerText.slice(0, 300)).catch(String));
    }
  } finally {
    await browser.close();
    rmSync(downloads, { recursive: true, force: true });
    if (isGecko) rmSync(dir, { recursive: true, force: true });
  }
}

const only = process.argv[2];
await Promise.all(targets.filter((t) => !only || t.name === only).map(check));
server.close();
