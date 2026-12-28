// Reglas para sitios concretos. Solo datos: las aplica rules.js, en orden, antes de extraer el artículo.
//
// Dónde vale una regla (basta con que se cumpla una):
//   hosts:  dominios, con todos sus subdominios
//   page:   selector de algo que contiene la página, para sitios con muchos dominios
// Qué hace (selectores CSS de la página original):
//   unwrap: quita el elemento y conserva su contenido
//   remove: elimina el elemento entero
//   caption: lo convierte en <figcaption>, el pie de su imagen
//
// Cada regla nueva lleva su caso en test/extract.test.js.
globalThis.siteRules = [
  {
    // Medium: resaltes de otros lectores, tiempo de lectura, foto del autor y
    // «Press enter or click to view image in full size». `page` reconoce las publicaciones con dominio propio.
    hosts: ['medium.com'],
    page: 'meta[property="al:android:package"][content="com.medium.reader"]',
    unwrap: 'mark',
    remove: '[data-testid="storyReadTime"], [data-testid="authorPhoto"], figure .speechify-ignore',
  },
  {
    // El País: título y duración superpuestos a los vídeos. Quedan la imagen y su pie.
    hosts: ['elpais.com'],
    remove: '.ph-v_b',
  },
  {
    // Webedia (Xataka, Genbeta…): pies sin <figcaption>, ficha del autor, menús, etiquetas y formularios de acceso.
    page: '.article-asset-image',
    remove: '.article-metadata-container, .section-deeplinking-container, .post-tags-container, .o-usernav-section, .a-modal-wrapper',
    caption: '.caption-img > span',
  },
  {
    // MediaWiki (Wikipedia…): la caja de cada título, con su enlace «[editar]», hace que Readability pierda
    // algunos, como «References»; sin él no se reconoce la bibliografía.
    page: '.mw-heading',
    unwrap: '.mw-heading',
    remove: '.mw-editsection',
  },
];
