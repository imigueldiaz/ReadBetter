# ReadBetter

Modo lectura para Firefox, LibreWolf y Chrome que compone cada artículo según las normas tipográficas de su idioma.

- **Temas:** nueve, más el automático y uno con tus colores.
- **Fuentes incluidas:** Literata, Source Serif 4, EB Garamond, Inter, Atkinson Hyperlegible Next y OpenDyslexic.
- **Composición:** tamaño, ancho de línea, interlineado, sangría, espacio entre párrafos y alineación.
- **Idioma:** el que indica la página; si falta, tu idioma de reserva o el del navegador. Se puede cambiar a mano en cada artículo.
- **Privacidad:** solo lee la pestaña cuando pulsas el botón y no envía nada a ningún sitio.

## Qué corrige

| | Español | Inglés (EE. UU.) | Inglés (R. U.) | Francés | Alemán |
|---|---|---|---|---|---|
| Comillas | «a “b” c» | “a ‘b’ c” | ‘a “b” c’ | « a “b” c » | „a ‚b‘ c“ |
| Inciso | texto —inciso— texto | text—aside—text | text – aside – text | texte — incise — texte | Text – Einschub – Text |
| Diálogo | —Hola —dijo. | | | — Bonjour | |
| Antes de ; ! ? | sin espacio | sin espacio | sin espacio | espacio fino | sin espacio |

También une los puntos suspensivos, evita cortes como «50 / %» o «Sr. / Pérez» y, según el idioma, aplica sangría de primera línea, justificación y partición silábica. Hay perfiles para catalán, gallego, euskera, italiano, portugués, neerlandés, polaco, checo, eslovaco, lenguas nórdicas, ruso y ucraniano; en japonés, chino y coreano solo cambia la composición.

Todo se puede desactivar en **Ajustes**. Si una corrección es dudosa, el texto se deja como estaba.

## Instalación

Necesitas Node 22 o posterior.

```sh
npm install
npm run build
```

**Chrome:** abre `chrome://extensions`, activa el modo de desarrollador, pulsa «Cargar descomprimida» y elige `dist/chrome`.

**Firefox o LibreWolf, para probar:** abre `about:debugging#/runtime/this-firefox`, pulsa «Cargar complemento temporal» y elige `dist/firefox/manifest.json`. Desaparece al cerrar el navegador.

**Firefox o LibreWolf, permanente:** hay que firmarla. El comando te pide tus [credenciales de addons.mozilla.org](https://addons.mozilla.org/developers/addon/api/key/) y no las guarda. Para no escribirlas cada vez, copia `.env.example` a `~/.readbetter.env` y rellénalo. También vale un `.env` en el proyecto, que git ignora, pero no si la carpeta se sincroniza con la nube.

```sh
npm run sign:firefox
```

Genera en `web-ext-artifacts/` un `.xpi` firmado que no se publica en la tienda, y actualiza la ficha con `amo-metadata.json`. Antes de cada firma sube la versión con `npm version patch --no-git-tag-version`: Mozilla no acepta dos veces la misma.

## Uso

Pulsa el botón de la extensión o `Alt+Mayús+R`. Si aparece «!», la página no contiene un artículo reconocible o el navegador no permite acceder a ella.

En LibreWolf, el navegador puede declararse en inglés: elige español en **Ajustes → Si falta el idioma**.

## Desarrollo

`npm test` y `npm run test:e2e`. La estructura y las reglas del proyecto están en [AGENTS.md](AGENTS.md).
