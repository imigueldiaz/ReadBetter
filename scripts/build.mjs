// Genera dist/firefox y dist/chrome. No hay empaquetador: se copia src/ y se añaden dependencias y manifiesto.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const modules = join(root, 'node_modules');
const { version } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));

const FONTS = {
  '@fontsource-variable/literata': ['wght', 'wght-italic'],
  '@fontsource-variable/source-serif-4': ['wght', 'wght-italic'],
  '@fontsource-variable/eb-garamond': ['wght', 'wght-italic'],
  '@fontsource-variable/inter': ['wght', 'wght-italic'],
  '@fontsource-variable/atkinson-hyperlegible-next': ['wght', 'wght-italic'],
  '@fontsource/opendyslexic': ['400', '400-italic', '700', '700-italic'],
};

const HOMEPAGE = 'https://github.com/imigueldiaz/ReadBetter';
const icons = Object.fromEntries([16, 32, 48, 128].map((s) => [s, `icons/${s}.png`]));
const manifest = {
  manifest_version: 3,
  name: 'ReadBetter',
  version,
  description: '__MSG_description__',
  default_locale: 'en',
  homepage_url: HOMEPAGE,
  icons,
  permissions: ['activeTab', 'scripting', 'storage'],
  action: { default_title: '__MSG_actionTitle__', default_icon: icons },
  commands: { _execute_action: { suggested_key: { default: 'Alt+Shift+R' } } },
  content_security_policy: {
    extension_pages: "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src http: https: data:; media-src http: https:; base-uri 'none'; form-action 'none'",
  },
};
const targets = {
  firefox: {
    developer: { name: 'imigueldiaz', url: HOMEPAGE },
    background: { scripts: ['background/background.js'], type: 'module' },
    browser_specific_settings: {
      gecko: {
        id: 'readbetter@personal.local',
        strict_min_version: '142.0',
        data_collection_permissions: { required: ['none'] },
        update_url: `${HOMEPAGE}/releases/latest/download/updates.json`, // lo genera release.yml
      },
      gecko_android: { strict_min_version: '142.0' }, // declara la compatibilidad con Firefox para Android
    },
  },
  chrome: {
    background: { service_worker: 'background/background.js', type: 'module' },
    minimum_chrome_version: '120',
    incognito: 'split', // sin esto Chrome no abre páginas de la extensión en incógnito
  },
};

async function vendor(out) {
  const dir = join(out, 'vendor');
  const fonts = join(dir, 'fonts');
  await mkdir(join(fonts, 'files'), { recursive: true });
  await cp(join(modules, '@mozilla/readability/Readability.js'), join(dir, 'Readability.js'));
  await cp(join(modules, '@mozilla/readability/LICENSE.md'), join(dir, 'LICENSE-readability.md'));
  await cp(join(modules, 'dompurify/dist/purify.es.mjs'), join(dir, 'purify.js'));
  await cp(join(modules, 'dompurify/LICENSE'), join(dir, 'LICENSE-dompurify'));

  let css = '';
  for (const [name, styles] of Object.entries(FONTS)) {
    for (const style of styles) {
      // Solo woff2: cualquier navegador compatible con la extensión lo admite.
      const source = (await readFile(join(modules, name, `${style}.css`), 'utf8'))
        .replace(/,\s*url\([^)]*\.woff\)\s*format\([^)]*\)/g, '');
      css += source;
      for (const [, file] of source.matchAll(/url\(\.\/files\/([^)]+)\)/g)) {
        await cp(join(modules, name, 'files', file), join(fonts, 'files', file));
      }
    }
    await cp(join(modules, name, 'LICENSE'), join(fonts, `LICENSE-${name.split('/')[1]}`));
  }
  await writeFile(join(fonts, 'fonts.css'), css);
}

for (const [name, specific] of Object.entries(targets)) {
  const out = join(root, 'dist', name);
  await rm(out, { recursive: true, force: true });
  await cp(join(root, 'src'), out, { recursive: true });
  await vendor(out);
  for (const file of ['LICENSE', 'ETHICAL.md', 'ETHICAL.es.md']) await cp(join(root, file), join(out, file));
  await writeFile(join(out, 'manifest.json'), JSON.stringify({ ...manifest, ...specific }, null, 2));
  console.log(`dist/${name}`);
}
