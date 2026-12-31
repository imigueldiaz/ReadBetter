<div align="center">

<img src="src/icons/128.png" width="96" height="96" alt="Icono de ReadBetter">

# ReadBetter

**Modo lectura que compone cada artículo según las normas tipográficas de su idioma.**<br>
Para Chrome, Firefox (también en Android) y LibreWolf.

[![Chrome Web Store](https://img.shields.io/chrome-web-store/v/hahahpdcgpejnjmcanonecfiplcdiclm?label=Chrome%20Web%20Store&logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/readbetter/hahahpdcgpejnjmcanonecfiplcdiclm)
[![Última versión](https://img.shields.io/github/v/release/imigueldiaz/ReadBetter?label=%C3%BAltima%20versi%C3%B3n&logo=github)](https://github.com/imigueldiaz/ReadBetter/releases/latest)
[![Firefox: firmada por Mozilla](https://img.shields.io/badge/Firefox-firmada%20por%20Mozilla-FF7139?logo=firefoxbrowser&logoColor=white)](https://github.com/imigueldiaz/ReadBetter/releases)
[![Licencia: GPL-3.0-or-later](https://img.shields.io/badge/licencia-GPL--3.0--or--later-blue)](LICENSE)

</div>

> [!NOTE]
> **Ya está publicada en la [Chrome Web Store](https://chromewebstore.google.com/detail/readbetter/hahahpdcgpejnjmcanonecfiplcdiclm)**, por ahora en la versión 0.20.1. Los cambios posteriores se irán subiendo poco a poco.
>
> **En Firefox**, el `.xpi` de cada [versión publicada](https://github.com/imigueldiaz/ReadBetter/releases) va firmado por Mozilla.

![Un artículo abierto en ReadBetter con tema sepia, comillas latinas y rayas de diálogo](docs/screenshots/1-lectura.png)

<table>
<tr>
<td width="50%"><img src="docs/screenshots/2-correcciones.png" alt="El mismo artículo con cada corrección tipográfica resaltada"><br><p align="center">Cada corrección, a la vista</p></td>
<td width="50%"><img src="docs/screenshots/3-ajustes.png" alt="Panel de ajustes abierto sobre el tema oscuro Nord"><br><p align="center">Temas, fuentes y composición</p></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/4-exportar.png" alt="Menú para copiar o descargar el artículo en Markdown"><br><p align="center">Exportar a Markdown</p></td>
<td width="50%"><img src="docs/screenshots/5-cita.png" alt="Cita en APA 7 al final del artículo, con la autoría editable"><br><p align="center">Cita lista para copiar</p></td>
</tr>
</table>

## Características

- **Temas:** treinta y cuatro, con cinco claros de fondo mate, los de GitHub y otros inspirados en editores de código, más el automático y uno con tus colores.
- **Fuentes incluidas:** Literata, Source Serif 4, EB Garamond, Inter, Atkinson Hyperlegible Next y OpenDyslexic.
- **Composición:** tamaño, ancho de línea, interlineado, sangría, espacio entre párrafos y alineación. El ancho, el interlineado y el espacio pueden tener valores por defecto distintos en cada idioma.
- **Idioma:** el que indica la página; si falta, tu idioma de reserva o el del navegador. Se puede cambiar a mano en cada artículo.
- **Avisos y memoria:** avisa si el texto parece estar en otro idioma que el declarado y puede recordar el idioma de un sitio.
- **Arreglos por sitio:** limpia elementos ajenos al texto en sitios concretos, como los resaltes de otros lectores, el tiempo de lectura o la foto del autor en Medium, y los rótulos de los vídeos en El País.
- **Avanzado:** añade tu propio CSS al lector y tus propias reglas por sitio.
- **Lectura estimada:** tiempo y dificultad del texto, calculados en tu equipo.
- **Cambios a la vista:** marca cada corrección o muestra el texto original.
- **Notas al pie:** se asoman junto a la llamada al pasar el ratón, enfocarla o tocarla, se ensanchan para no llevar barras y se pueden copiar.
- **Imágenes:** un botón las oculta en ese artículo, con sus pies y los vídeos. Lo oculto tampoco se exporta ni se imprime.
- **Cita:** al final del artículo, en APA 7, MLA 9, Chicago, ISO 690 o BibTeX, con la autoría editable y lista para copiar. En revistas y repositorios toma de la página los metadatos académicos (revista, volumen, páginas y DOI).
- **Exportar:** copia o descarga el artículo en Markdown, tal como lo ves, con metadatos y cita.
- **Tablas, ecuaciones y enlaces:** junto a cada tabla de datos hay iconos para copiarla como CSV o TSV, y junto a cada ecuación, como LaTeX o como fórmula Markdown. Bajo el artículo, un panel lista tablas, ecuaciones y fuentes. Todo se hace en tu equipo.
- **Fuentes e índice de Price:** los enlaces a otros sitios y los DOI que cita el artículo, agrupados por dominio, se copian como Markdown o se exportan en BibTeX o RIS (para Zotero). Si hay bibliografía, muestra qué porcentaje de las referencias con año tiene cinco años o menos.
- **Copiar un fragmento:** selecciona un pasaje y cópialo con su referencia, o con frontmatter y una nota tuya para Obsidian, SilverBullet y similares.
- **Privacidad:** solo lee la pestaña cuando pulsas el botón y no envía nada a ningún sitio.

## Qué corrige

| | Español | Inglés (EE. UU.) | Inglés (R. U.) | Francés | Alemán |
|---|---|---|---|---|---|
| Comillas | «a “b” c» | “a ‘b’ c” | ‘a “b” c’ | « a “b” c » | „a ‚b‘ c“ |
| Inciso | texto —inciso— texto | text—aside—text | text – aside – text | texte — incise — texte | Text – Einschub – Text |
| Diálogo | —Hola —dijo. | | | — Bonjour | |
| Antes de ; ! ? | sin espacio | sin espacio | sin espacio | espacio fino | sin espacio |

También une los puntos suspensivos, evita cortes como «50 / %», «siglo / XX» o «Sr. / Pérez» y, según el idioma, aplica sangría de primera línea, justificación y partición silábica. Hay perfiles para catalán, gallego, euskera, italiano, portugués, neerlandés, polaco, checo, eslovaco, lenguas nórdicas, ruso y ucraniano; en japonés, chino y coreano solo cambia la composición.

Todo se puede desactivar en **Ajustes**. Si una corrección es dudosa, el texto se deja como estaba.

## Instalación

**Chrome:** instálala desde la [Chrome Web Store](https://chromewebstore.google.com/detail/readbetter/hahahpdcgpejnjmcanonecfiplcdiclm).

**Firefox o LibreWolf:** descarga el `.xpi` firmado de la [última versión](https://github.com/imigueldiaz/ReadBetter/releases/latest). En `about:addons`, pulsa la rueda dentada, elige **Instalar complemento desde archivo** y selecciona el `.xpi`.

**Actualizaciones:** la instalada desde la Chrome Web Store se actualiza sola. Un `.xpi` de [Releases](https://github.com/imigueldiaz/ReadBetter/releases) se actualiza solo en Firefox y LibreWolf si el navegador tiene permitidas las actualizaciones de ese complemento; las versiones hasta la 0.13.2 no lo hacen, así que instala a mano una vez la siguiente.

**Firefox para Android** (142 o posterior): necesitas el `.xpi` firmado, el mismo que en el ordenador.

1. Descarga en el teléfono el `.xpi` de [Releases](https://github.com/imigueldiaz/ReadBetter/releases).
2. En Firefox, abre **Ajustes → Acerca de Firefox** y toca el logotipo cinco veces.
3. Vuelve a **Ajustes**, toca **Instalar extensión desde archivo** y elige el `.xpi`.

En IronFox, activa antes **Ajustes → IronFox → IronFox settings → Security → Allow installation of add-ons** y desactívalo al terminar.

Chrome para Android no admite extensiones.

### Desde el código

Necesitas Node 22.12 o posterior.

```sh
npm install
npm run build
```

**Chrome, sin la tienda:** abre `chrome://extensions`, activa el modo de desarrollador, pulsa «Cargar descomprimida» y elige `dist/chrome`. Tras cada compilación, pulsa el icono de recargar de ReadBetter en esa misma página: si no, Chrome mezcla los archivos nuevos con los textos antiguos. La cargada así no se actualiza sola.

**Firefox o LibreWolf, para probar:** abre `about:debugging#/runtime/this-firefox`, pulsa «Cargar complemento temporal» y elige `dist/firefox/manifest.json`. Desaparece al cerrar el navegador.

**Firefox o LibreWolf, permanente:** hay que firmarla. El comando te pide tus [credenciales de addons.mozilla.org](https://addons.mozilla.org/developers/addon/api/key/) y no las guarda. Para no escribirlas cada vez, copia `.env.example` a `~/.readbetter.env` y rellénalo. También vale un `.env` en el proyecto, que git ignora, pero no si la carpeta se sincroniza con la nube.

```sh
npm run sign:firefox
```

Genera en `web-ext-artifacts/` un `.xpi` firmado que no se publica en la tienda, y actualiza la ficha con `amo-metadata.json`. Antes de cada firma sube la versión con `npm version patch --no-git-tag-version`: Mozilla no acepta dos veces la misma.

### Publicar una versión

Al subir una etiqueta `vX.Y.Z`, GitHub Actions pasa las pruebas, firma en Mozilla y crea la versión en [Releases](https://github.com/imigueldiaz/ReadBetter/releases) con el `.xpi` firmado, el zip para Chrome, `updates.json` y las notas de `CHANGELOG.md`. La etiqueta debe coincidir con la versión de `package.json` y no puede estar ya firmada.

```sh
git tag -s vX.Y.Z -m "ReadBetter X.Y.Z"
git push origin vX.Y.Z
```

La primera vez hay que guardar las credenciales de Mozilla como secretos del repositorio. Cada comando pide el valor sin mostrarlo:

```sh
gh secret set WEB_EXT_API_KEY
gh secret set WEB_EXT_API_SECRET
```

Para pasar solo las pruebas, sin firmar ni publicar: `gh workflow run release.yml`. Si la firma termina pero falla la publicación, no se puede repetir con la misma versión: descarga el `.xpi` desde [addons.mozilla.org](https://addons.mozilla.org/developers/addons) y crea la versión a mano.

## Uso

Pulsa el botón de la extensión o `Alt+Mayús+R`. En Android no hay atajo: ReadBetter está en el menú del navegador, en **Extensiones**. Si aparece «!», la página no contiene un artículo reconocible o el navegador no permite acceder a ella.

Al copiar un fragmento, la referencia usa el formato elegido en **Ajustes → Cita** (APA si está en «No mostrar»).

El frontmatter lleva título, autoría, sitio, fechas, dirección, idioma y, si la página la declara, la licencia. SilverBullet usa `displayName`, el título tal como lo ves en el lector, al buscar la página y en algunos enlaces. En **Ajustes → Etiquetas al exportar** puedes añadir las tuyas y, si marcas **Mostrar y exportar palabras clave**, hasta cinco palabras que se repiten en el texto, que también verás bajo el título (solo en español e inglés; se calculan en tu navegador). Atribuir un texto no da permiso para publicarlo: si la página se declara de pago, solo se pueden copiar fragmentos.

En LibreWolf, el navegador puede declararse en inglés: elige español en **Ajustes → Si falta el idioma**.

### CSS y reglas propias

En **Ajustes → Avanzado**. Desde ahí se pueden ver, en solo lectura, las reglas y el CSS incluidos. El CSS se aplica al momento; si te deja sin interfaz, añade `#safe` al final de la dirección del lector y se carga sin él. Los colores y medidas del tema son variables puestas en línea: para cambiarlas hace falta `!important` (`:root { --bg: #123 !important }`).

Las reglas son una lista JSON con el formato de [`site-rules.js`](src/extract/site-rules.js) y actúan al volver a abrir el artículo:

```json
[{ "hosts": ["example.com"], "remove": ".promo, .related", "unwrap": "mark" }]
```

- `hosts`: dominios, con sus subdominios. En su lugar, o además, `page`: un selector que solo exista en ese sitio.
- `remove`: selector de lo que se borra.
- `unwrap`: selector de las etiquetas que se quitan dejando su texto.

Las reglas que no sean válidas no se guardan. Si las tuyas impiden extraer un artículo, se abre sin ellas. «Restablecer» no borra ni el CSS, ni las reglas, ni las etiquetas.

## Desarrollo

`npm test` y `npm run test:e2e`. La estructura y las reglas del proyecto están en [AGENTS.md](AGENTS.md).

El código se ha escrito en su mayor parte con IA (Claude), a partir de las indicaciones de imigueldiaz.

## Colaborar

Lee la [guía de contribución](CONTRIBUTING.md) y el [código de conducta](CODE_OF_CONDUCT.md). Los cambios de cada versión están en el [registro de cambios](CHANGELOG.md); también hay [política de privacidad](PRIVACY.md) y [de seguridad](SECURITY.md) (en inglés).

## Licencia

Copyright © 2026 imigueldiaz. ReadBetter es software libre: puedes usarlo, estudiarlo, modificarlo y redistribuirlo según la [Licencia Pública General de GNU](LICENSE), versión 3 o, si lo prefieres, cualquier versión posterior. Se ofrece sin ninguna garantía.

Incluye componentes con sus propias licencias, que acompañan a la extensión en `vendor/`:

| Componente | Licencia |
|---|---|
| Readability | Apache-2.0 |
| DOMPurify | MPL-2.0 o Apache-2.0 |
| Literata, Source Serif 4, EB Garamond, Inter, Atkinson Hyperlegible Next y OpenDyslexic | SIL OFL 1.1 |

## Declaración ética

Este proyecto adopta la [declaración ética](ETHICAL.es.md) de [ethicalcoding.zone](https://ethicalcoding.zone/) ([versión de referencia, en inglés](ETHICAL.md)). Expresa los valores del proyecto; no es una licencia ni limita los derechos que da la GPL.

- **Proyecto:** ReadBetter
- **Mantiene:** imigueldiaz
- **Contacto:** https://github.com/imigueldiaz/ReadBetter/issues
- **Adoptada el:** 2026-12-24
- **Versión de ETHICAL.md:** 1.0.2

El texto de la declaración se publica bajo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.es).
