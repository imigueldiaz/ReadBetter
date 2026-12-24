// Prueba la extensión en navegadores reales, con perfil temporal y sin ventana.
//   npm run test:e2e              Chrome y, si está instalado, LibreWolf/Firefox, en paralelo
//
// WebDriver BiDi aún no sabe pulsar el botón de una extensión en Firefox. Allí se usa una copia
// temporal que llama a la misma función cuando la URL pasa a terminar en #read; el clic en sí no queda cubierto.
//   SHOTS=carpeta npm run test:e2e   guarda además capturas
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
  <p>${filler}${filler}</p><p>${filler}El 50 % de las salas estaba vacío. <code>"a" - "b"</code></p>
  <p>${filler}<img src="x" onerror="document.title='pwned'"><a href="javascript:alert(1)">trampa</a></p>
  <blockquote><p>${filler}</p></blockquote><p>${filler}</p>`;
const page = (attr) => `<!doctype html><html ${attr}><head><meta charset="utf-8"><title>La biblioteca bajo la lluvia</title></head><body><nav>Menú</nav><article><p class="byline" rel="author">Gabriel García Márquez</p><time datetime="2026-12-20T23:30:00-05:00">20/12</time>${body}</article><script>1</script></body></html>`;

const server = createServer((req, res) => {
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('content-security-policy', "default-src 'self'"); // una CSP estricta no debe estorbar
  res.end(page({ '/es': 'lang="es_ES"', '/mal': 'lang="en"' }[req.url.split('?')[0]] ?? ''));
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
  const browser = await puppeteer.launch({ headless: true, ...options });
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
      await tab.screenshot({ path: join(process.env.SHOTS, `${name}-${label}.png`) });
    };
    const set = (field, value) => tab.evaluate((f, v) => {
      const el = document.querySelector(`[name=${f}][value="${v}"]`) ?? document.querySelector(`[name=${f}]`);
      if (el.type === 'radio') el.checked = true; else el.value = v;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, field, value);

    await open('/es');
    const text = await tab.$eval('#content', (el) => el.textContent);
    assert.match(text, /El bibliotecario —viejo y cansado— dijo «buenas tardes» a todos…/);
    assert.match(text, /—¿Cierran ya\? —preguntó Inés—\. Aún/);
    assert.match(text, /"a" - "b"/);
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
    await tab.click('[popovertarget]');
    await shot('panel');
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

    await open('/sin-idioma');
    console.log(`${name}: sin lang → ${await tab.$eval('#langHint', (el) => el.textContent)}`);
    assert.match(await tab.$eval('#langHint', (el) => el.textContent), /navegador|browser/);
    assert.equal(await tab.$eval('#langNotice', (el) => el.hidden), true, 'sin aviso si el idioma cuadra');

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

    // Volver a «Detectado» olvida el sitio
    await tab.$eval('#articleLang', (el) => { el.value = ''; el.dispatchEvent(new Event('change')); });
    const savedSites = () => tab.evaluate(async () => Object.keys((await (globalThis.browser ?? chrome).storage.local.get('sites')).sites).length);
    for (let i = 0; i < 20 && await savedSites(); i++) await new Promise((r) => setTimeout(r, 50));
    assert.equal(await savedSites(), 0);
    console.log(`${name}: correcto (${await browser.version()})`);
  } catch (error) {
    process.exitCode = 1;
    console.error(`${name}: FALLO`, error);
    for (const p of await browser.pages()) {
      console.error(name, p.url(), await p.evaluate(() => document.body?.innerText.slice(0, 300)).catch(String));
    }
  } finally {
    await browser.close();
    if (isGecko) rmSync(dir, { recursive: true, force: true });
  }
}

const only = process.argv[2];
await Promise.all(targets.filter((t) => !only || t.name === only).map(check));
server.close();
