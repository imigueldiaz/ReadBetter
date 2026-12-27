// Palabras clave de un texto, para las etiquetas del frontmatter. Módulo puro: recibe el DOM ya saneado y no lo modifica.
// Ley de Zipf: unas pocas palabras gramaticales acaparan las frecuencias altas y casi todas las demás salen una o dos veces.
// Las que caracterizan el texto están en medio (Luhn, 1958). Las gramaticales se quitan con una lista, porque en un solo
// artículo el rango no las distingue del tema; las raras, con un mínimo de apariciones.
import { baseLang } from '../typography/language.js';

// shortcut: solo español e inglés; para otro idioma basta con añadir su lista. Sin lista no se propone nada.
const STOP = {
  es: `a al algo alguien algún alguna algunas alguno algunos allá allí ambas ambos ante antes apenas aquel aquella aquellas aquello
    aquellos aquí así atrás aun aunque aún bajo bastante bien buen buena buenas bueno buenos cabe cada casi caso casos cierta ciertas cierto
    ciertos cinco claro como con contra cosa cosas cual cuales cualquier cualquiera cuando cuanto cuatro cuenta cuyo cuya cuyos
    cuyas cuál cuáles cuándo cuánto cómo da dado dan dar de debe deben debería debido decir dejar del delante demasiado demás
    dentro desde después detrás dice dicen dicha dicho dichos diez dijo doble donde dos durante día días dónde ee ejemplo el ella ellas ello ellos embargo en
    encima encontrar entonces entre era eran eres es esa esas ese eso esos esta estaba estaban estado estamos estar estará estas este esto
    estos estoy está están etc ex existe existen forma formas fue fuera fueron general gracias gran grande grandes ha haber había habían hace hacen
    hacer hacia hacía haciendo han hasta hay haya he hecho hemos hizo hoy igual incluso junto la las le les lo los luego lugar
    llegar lleva llevar manera mayor mayores mayoría me mediante mejor mejores menor menos mi mientras mis misma mismas mismo mismos modo
    momento mucha muchas mucho muchos muy más mí nada nadie ni ninguna ninguno ningún no nos nosotros nueva nuevas nuevo nuevos
    nuestra nuestras nuestro nuestros nunca número o ocho os otra otras otro otros para parece parte partes partir pasado
    pasar pero poca pocas poco pocos podemos poder podría podrían poner por porque posible primer primera primeras primero primeros principal
    principales pronto propia propias propio propios puede pueden puedes pues pues punto que quedar queda quien quienes quiere quizá quizás qué
    quién razón realizar respecto resto sabe saber se sea sean según segunda segundo seis ser será serán sería si sido siempre siendo siete
    siglo sigue siguiente siguientes sin sino sobre sola solamente solo somos son su sus suele sí sólo tal tales también tampoco tan tanta
    tanto tantos te tener tenemos tengo tenido tenía tenían tercer tercera tiene tienen tipo tipos toda todas todavía todo todos total trata través tras
    tres tu tus tuvo tú última últimas último últimos un una unas uno unos usa usar usted uu va vamos van varias varios veces ver
    vez vida visto vosotros y ya yo él año años enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre
    lunes martes miércoles jueves viernes sábado domingo
    adelante además afirmó agregó ahí ahora alrededor anterior añadió aproximadamente aquél aquélla aquéllas aquéllos arriba aseguró
    comentó conmigo conseguimos conseguir considera consideró consigo consigue consiguen contigo creo cuanta cuánta cuantas cuántas
    cuantos cuántos debajo debía debían dejó deprisa despacio dieron diferente diferentes dijeron dio doce encuentra enfrente enseguida
    erais éramos eras ésa ésas ése ésos ésta éstas éste éstos estabais estábamos estabas estad estada estadas estáis estando estarán
    estarás estaré estaréis estaremos estaría estaríais estaríamos estarían estarías estás esté estéis estemos estén estés estuve
    estuviera estuvierais estuviéramos estuvieran estuvieras estuvieron estuviese estuvieseis estuviésemos estuviesen estuvieses estuvimos
    estuviste estuvisteis estuvo excepto explicó expresó fuerais fuéramos fueran fueras fuese fueseis fuésemos fuesen fueses fui fuimos
    fuiste fuisteis habéis habíais habíamos habías habida habidas habido habidos habiendo habrá habrán habrás habré habréis habremos
    habría habríais habríamos habrían habrías hacéis hacemos hacerlo haces hacían hago has hayáis hayamos hayan hayas hice hiciera
    hicieran hicieron hicimos hube hubiera hubierais hubiéramos hubieran hubieras hubieron hubiese hubieseis hubiésemos hubiesen hubieses
    hubimos hubiste hubisteis hubo iba iban indicó informó llegó manifestó mencionó menudo mía mías mío míos ningunas ningunos nosotras
    once pasada podéis podía podían podrá podrán podríais podríamos podrías próximo próximos pude pudiera pudieran pudieron pudo pueda
    puedo quedó queremos quería querían quiénes realizado realizó repente sabéis sabemos saben sabes sabía sabían salvo seáis seamos seas
    señaló serás seré seréis seremos seríais seríamos serían serías sois solas solos soy suya suyas suyo suyos temprano tendrá tendrán
    tendrás tendré tendréis tendremos tendría tendríais tendríamos tendrían tendrías tened tenéis tenga tengáis tengamos tengan tengas
    teníais teníamos tenías tenida tenidas tenidos teniendo tercero tienes tuve tuviera tuvierais tuviéramos tuvieran tuvieras tuvieron
    tuviese tuvieseis tuviésemos tuviesen tuvieses tuvimos tuviste tuvisteis tuya tuyas tuyo tuyos usáis usamos usan usas ustedes vais
    vaya vosotras voy vuestra vuestras vuestro vuestros`,
  en: `a able about above across actually after again against ago all almost along already also although always am among an and another any
    anyone anything are around as at away back be became because become been before began behind being below best better between big both
    but by call called came can cannot case cases century certain come could day days did different do does doing done down due during each
    early either else end enough especially etc even ever every everyone everything example fact far few find first five for form found
    four from full further gave general get gets getting give given go goes going good got great had has have having he help her here
    hers herself high him himself his how however i if important in include including instead into is it its itself just keep kind
    know known large last late later least left less let like likely little long look lot low made main make makes making many may maybe me
    mean means might mine more most much must my myself near need needed needs never new next no nobody none nor not nothing now number of off
    often old on once one ones only onto or order other others our ours out over own part parts people per perhaps place point possible
    put quite rather really right said same saw say says second see seem seems seen set several shall she should show shown since six small so
    some someone something sometimes soon still such take taken tell ten than that the their theirs them themselves then there
    therefore these they thing things think this those though three through thus time times to today together told too took toward towards
    two type under until up upon us use used uses using usually very via want was way ways we well went were what whatever when where
    whether which while who whole whom whose why will with within without work would year years yes yet you your yours yourself
    january february march april june july august september october november december monday tuesday wednesday thursday friday
    saturday sunday
    afterwards alone amongst anybody anyhow anyway anywhere becomes becoming beforehand beside besides beyond eight eleven elsewhere
    everybody everywhere except fifteen fifty former formerly forty hence hereafter hereby herein hereupon hundred indeed latter latterly
    meanwhile moreover mostly namely neither nevertheless nine nonetheless noone nowhere otherwise ought ourselves please regarding seemed
    seeming sixty somebody somehow sometime somewhere thence thereafter thereby therein thereupon third throughout thru twelve twenty
    unless various whence whenever whereafter whereas whereby wherein whereupon wherever whither whoever yourselves`,
};
// Restos de las referencias bibliográficas, en cualquier idioma: también las palabras vacías de los títulos citados en inglés.
const REFERENCES = 'doi isbn issn pdf html http https www bibcode arxiv pmid jstor retrieved archived original consultado archivado and the for from with that this';
const stopwords = Object.fromEntries(Object.entries(STOP).map(([lang, words]) => [lang, new Set(`${words} ${REFERENCES}`.split(/\s+/))]));

const SKIP = 'code, pre, kbd, samp, math, cite';
const WORD = /(?<![\p{L}\p{N}])\p{L}[\p{L}\p{M}\p{N}]*(?:[-·'][\p{L}\p{M}\p{N}]+)*/gu;

export function textOf(node) {
  if (node.nodeType === 3) return node.data;
  if (node.nodeType !== 1 || node.matches(SKIP)) return ' ';
  // El punto separa los bloques contiguos: «fin</p><p>Inicio». Así su primera palabra cuenta como inicio de frase.
  return [...node.childNodes].map(textOf).join(node.matches('a, b, strong, i, em, span, sup, sub, mark, abbr, q, u, s, small') ? '' : '. ');
}

/** Palabras con contenido: en minúscula, si van dentro de la frase y si ahí llevan mayúscula. */
function wordsOf(text, stop) {
  const clean = text.normalize().replace(/\u00ad/g, '').replace(/’/g, "'").replace(/https?:\/\/\S+/g, '. ').replace(/\s+/g, ' ');
  return [...clean.matchAll(WORD)].flatMap(({ 0: match, index }) => {
    const form = match.replace(/'s$/i, '');
    const word = form.toLowerCase();
    // De dos letras solo valen las siglas (IA, UE). Con apóstrofo solo quedan contracciones (don't) y apellidos.
    if (!/^(?:[^']{3,}|\p{Lu}{2})$/u.test(form) || /^[IVXLC]+$/.test(form) || stop.has(word)) return [];
    const inside = /[\p{L}\p{N},;] $/u.test(clean.slice(Math.max(0, index - 3), index));
    return [{ word, inside, upper: inside && /^\p{Lu}/u.test(form) }];
  });
}

/**
 * Hasta `max` palabras en minúscula, de más a menos representativa. Hacen falta tres apariciones, o dos si están en el título.
 * Las del título y los nombres propios cuentan el doble: en un solo artículo la frecuencia no los distingue de una palabra genérica.
 */
export function keywords(content, { title = '', lang, max = 5 }) {
  const stop = stopwords[baseLang(lang)];
  if (!stop) return [];
  const found = new Map();
  for (const { word, inside, upper } of wordsOf(textOf(content), stop)) {
    const seen = found.get(word) ?? { times: 0, inside: 0, upper: 0 };
    found.set(word, { times: seen.times + 1, inside: seen.inside + inside, upper: seen.upper + upper });
  }
  // El plural se suma al singular solo si este también aparece: así no se inventan formas.
  for (const [word, plural] of found) {
    const single = found.get([word.replace(/s$/, ''), word.replace(/es$/, '')].find((form) => form !== word && found.has(form)));
    if (!single) continue;
    for (const key in plural) single[key] += plural[key];
    found.delete(word);
  }
  const titled = new Set(wordsOf(title, stop).map(({ word }) => word));
  const inTitle = (word) => ['', 's', 'es'].some((ending) => titled.has(word + ending));
  // Nombre propio: casi siempre con mayúscula dentro de la frase, donde no la pone la puntuación.
  const isName = ({ inside, upper }) => inside > 1 && upper / inside >= 0.8;
  return [...found]
    .filter(([word, { times }]) => times > (inTitle(word) ? 1 : 2))
    .map(([word, seen]) => [word, seen.times * (inTitle(word) || isName(seen) ? 2 : 1)])
    .sort((a, b) => b[1] - a[1]).slice(0, max).map(([word]) => word);
}
