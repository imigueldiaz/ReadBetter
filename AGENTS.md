# ReadBetter

Extensión personal (Manifest V3) para Firefox/LibreWolf (también Firefox para Android) y Chrome: modo lectura con temas, fuentes y ortotipografía según el idioma. JavaScript sin transpilar ni empaquetador. Comentarios, documentación y textos de prueba en español; identificadores en inglés.

## Comandos

- `npm test`: pruebas unitarias (un par de segundos). Ejecútalas tras cualquier cambio.
- `npm run build`: genera `dist/firefox` y `dist/chrome`. No edites `dist/`.
- `npm run test:e2e`: compila y prueba en Chrome y LibreWolf/Firefox reales. Ejecútala si tocas `background`, `extract`, `reader` o el manifiesto. `node test/e2e.mjs chrome|gecko` prueba uno solo; `SHOTS=carpeta` guarda capturas.
- `npm run lint:firefox`: validador de Mozilla. Se aceptan los avisos de `vendor/` (innerHTML), ninguno más.
- `npm run sign:firefox`: firma en Mozilla; la lanza el usuario, con sus credenciales (`~/.readbetter.env` o `.env`: no los leas ni los muestres). La ficha sale de `amo-metadata.json`: en las actualizaciones Mozilla ignora los datos del manifiesto.
- `.github/workflows/release.yml`: al subir una etiqueta `vX.Y.Z` prueba, firma y crea la versión en GitHub. La etiqueta la sube el usuario o se sube solo si lo pide.
- `npm run package`: zips en `dist/packages`.

Los cambios que note el usuario se anotan en `CHANGELOG.md` (en inglés, como los demás documentos para colaboradores). Si cambian los datos que se guardan o los permisos, actualiza `PRIVACY.md`.

## Recorrido

1. `src/background/background.js`: al pulsar el botón inyecta Readability y los archivos de `src/extract/` en la pestaña. Los arreglos para un sitio concreto son reglas de `site-rules.js` (solo datos; las aplica `rules.js`), con su caso en `test/extract.test.js`. Las del usuario (Ajustes → Avanzado) las valida `src/reader/user-rules.js`; si con ellas no hay artículo, se extrae sin ellas.
2. El artículo se guarda en `storage.session` (`src/reader/store.js`) y la pestaña navega a `reader/reader.html?id=…&src=…`.
3. `src/reader/content.js` sanea el HTML, `src/typography/typeset.js` corrige el texto y `reader.js` aplica el estilo.

El manifiesto y la copia de dependencias a `vendor/` están en `scripts/build.mjs`.

## Motor tipográfico (`src/typography/`)

- `profiles.js`: solo datos, una norma por idioma. Un idioma nuevo se añade aquí y en `LANGUAGES`.
- `passes.js`: funciones puras `(texto, perfil) → ediciones`. No conocen el DOM.
- `typeset.js`: une los nodos de un bloque en un texto, reparte las ediciones entre ellos y devuelve los tramos cambiados. No altera la estructura del DOM: el resaltado usa `CSS.highlights`.
- `language.js`: prioridad manual → sitio → página → idioma de reserva → navegador. `suggestLang` solo propone; nunca cambia el idioma por su cuenta.

Reglas que no se deben romper:

- Se cambian signos y espacios, nunca palabras ni cifras.
- Ante la duda, no tocar: comillas descabaladas o incisos sin pareja se dejan como están.
- Toda corrección es idempotente (las pruebas lo comprueban).
- No se toca `code`, `pre`, `kbd`, `math`… ni los fragmentos en línea con otro `lang`.
- Un idioma sin perfil no altera el texto.
- Cada regla nueva lleva un caso positivo y otro que no deba cambiar en `test/typography.test.js`.

## Cita (`src/reader/citation.js`)

Módulo puro que devuelve fragmentos de texto y cursiva. Se redacta en el idioma de la interfaz y se genera a partir de los datos originales, no del texto ya corregido. La separación de apellidos es una heurística: por eso la autoría es editable. Si falta un dato se omite o se marca (`s. f.`), nunca se inventa.

## Markdown (`src/reader/markdown.js`)

Módulo puro: recibe el DOM ya saneado y no lo modifica. Exporta el texto que se ve, corregido u original. Lo que Markdown no puede expresar va como HTML en línea; un signo del texto que Markdown interpretaría se escapa. Las combinaciones de celdas se rellenan con celdas vacías. SilverBullet ejecuta `${…}`: nada que venga de la página puede exportarlo sin neutralizar, tampoco en el frontmatter.

## Seguridad y privacidad

- El HTML de la página no es fiable: solo entra en el DOM a través de `safeFragment`. No uses `innerHTML`.
- Permisos mínimos: `activeTab`, `scripting`, `storage`. No añadas `host_permissions` sin consultarlo.
- Sin peticiones propias, telemetría ni recursos remotos, salvo las imágenes y vídeos del artículo. Las actualizaciones las pide Firefox a GitHub (`update_url` y `updates.json`, de `scripts/updates.mjs`).
- Los artículos solo se guardan en memoria. En disco solo van los ajustes y los sitios que el usuario pide recordar, nunca desde una ventana privada.

## Licencia y ética

- El código es GPL-3.0-or-later. Una dependencia que se incluya en `vendor/` debe ser compatible con la GPLv3 y llevar su licencia en la compilación.
- `ETHICAL.md` y `ETHICAL.es.md` son copias literales de https://ethicalcoding.zone/ (CC BY-SA 4.0): no se editan. Al actualizarlas, cambia la versión en el registro de adopción del README.

## Trampas conocidas

- Las extensiones no pueden modificar el modo lectura nativo (`about:reader`); por eso hay un lector propio.
- Firefox para Android no admite `commands` (sin atajo). La prueba solo imita el tamaño del móvil, no lo táctil.
- Firefox usa `background.scripts` y Chrome `service_worker`. Chrome necesita `incognito: split`.
- La protección antihuella de LibreWolf limita las fuentes del sistema: por eso van incluidas en la extensión.
- La CSP de la extensión prohíbe `eval`: en las pruebas usa `waitForSelector`, no `waitForFunction`.
- En Gecko la prueba no cubre el clic en el botón (WebDriver BiDi no lo admite).
- Los textos de la interfaz están en `src/_locales/{es,en}`, con las mismas claves en ambos.
