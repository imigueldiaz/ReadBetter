// Compila y firma la extensión para Firefox/LibreWolf con las credenciales de addons.mozilla.org.
// Las busca en el entorno, en ~/.readbetter.env y en .env, por ese orden; si faltan, las pide y no las guarda.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';

const root = join(import.meta.dirname, '..');
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const artifacts = join(root, 'web-ext-artifacts');

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (existsSync(artifacts) && readdirSync(artifacts).some((f) => f.endsWith(`-${version}.xpi`))) {
  fail(`La versión ${version} ya está firmada en web-ext-artifacts/.\nSúbela antes con: npm version patch --no-git-tag-version`);
}

for (const file of [join(homedir(), '.readbetter.env'), join(root, '.env')]) {
  if (existsSync(file)) process.loadEnvFile(file); // no pisa lo que ya esté definido
}

let hidden = false;
const output = new Writable({
  write(chunk, encoding, done) {
    if (!hidden) process.stdout.write(chunk, encoding);
    done();
  },
});
const rl = createInterface({ input: process.stdin, output, terminal: true });
rl.on('SIGINT', () => { console.log(); fail('Cancelado.'); });
rl.on('close', () => { if (!credentials) fail('\nFaltan las credenciales.'); });

async function ask(label, { secret = false } = {}) {
  if (secret) process.stdout.write(label); // readline redibuja su línea: oculto, no debe escribir nada
  hidden = secret;
  const answer = (await rl.question(secret ? '' : label)).trim();
  hidden = false;
  if (secret) process.stdout.write('\n');
  return answer;
}

let credentials = null;
console.log(`Firma de ReadBetter ${version}`);
console.log('Credenciales: https://addons.mozilla.org/developers/addon/api/key/\n');
const key = process.env.WEB_EXT_API_KEY || await ask('Emisor JWT: ');
const secret = process.env.WEB_EXT_API_SECRET || await ask('Secreto JWT (no se verá al escribir): ', { secret: true });
if (!key || !secret) fail('Faltan las credenciales.');
credentials = { WEB_EXT_API_KEY: key, WEB_EXT_API_SECRET: secret };
rl.close();

const run = (command, env = process.env) => {
  const { status } = spawnSync(command, { cwd: root, stdio: 'inherit', shell: true, env });
  if (status !== 0) process.exit(status ?? 1);
};
run('node scripts/build.mjs');
// --no: usa solo la versión del lockfile, nunca descarga otra con las credenciales a mano.
run('npx --no web-ext -- sign -s dist/firefox --channel unlisted --amo-metadata amo-metadata.json', { ...process.env, ...credentials });
console.log(`\nInstala el .xpi de ${artifacts} desde about:addons → engranaje → Instalar complemento desde archivo…`);
