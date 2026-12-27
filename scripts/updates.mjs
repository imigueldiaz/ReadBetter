// Escribe el updates.json que Firefox consulta (update_url) para el .xpi firmado que se le indica.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const [xpi] = process.argv.slice(2);
const manifest = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'dist/firefox/manifest.json'), 'utf8'));
const { id, strict_min_version } = manifest.browser_specific_settings.gecko;
const { version, homepage_url } = manifest;

console.log(JSON.stringify({
  addons: {
    [id]: {
      updates: [{
        version,
        update_link: `${homepage_url}/releases/download/v${version}/${basename(xpi)}`,
        update_hash: `sha256:${createHash('sha256').update(readFileSync(xpi)).digest('hex')}`,
        applications: { gecko: { strict_min_version } },
      }],
    },
  },
}, null, 2));
