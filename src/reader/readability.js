// Tiempo de lectura y dificultad estimados. Módulo puro: cuenta frases, palabras y sílabas, sin diccionarios.
import { textOf } from './keywords.js';
import { baseLang } from '../typography/language.js';

const WPM = 230; // lectura silenciosa de no ficción
const WORD = /[\p{L}\p{N}](?:[\p{L}\p{M}\p{N}]|['’.,·-](?=[\p{L}\p{N}]))*/gu;
// Sin espacios entre palabras no hay nada que contar.
const UNSPACED = new Set(['ja', 'zh', 'ko', 'th', 'lo', 'km', 'my']);
// LIX solo mide longitudes: vale para otras lenguas europeas, no para escrituras sin vocales o aglutinadas en general.
const LIX = new Set('ca gl eu it pt nl pl cs sk sv da nb no nn fi is ru uk fr de'.split(' '));

const count = (text, regex) => text.match(regex)?.length ?? 0;

// Un núcleo por sílaba: vocal abierta con sus cerradas átonas, grupo de cerradas, o cerrada con tilde (hiato).
// shortcut: las cifras cuentan como una sílaba; haría falta deletrearlas para afinar.
const spanishSyllables = (word) => count(word.replace(/y(?![aeiouáéíóú])/g, 'i'), /[iuü]?[aeoáéó][iuü]?|[iuü]+|[íú]/g) || 1;
// shortcut: aproximación por grupos de vocales y «e» muda; un recuento exacto en inglés pide un diccionario.
const englishSyllables = (word) => count(word.replace(/(?<=[^aeiouy])e$/, (e, i, all) => (/[^aeiouy]le$/.test(all) ? e : '')), /[aeiouy]+/g) || 1;

// Cada escala: fórmula y cortes entre los cinco niveles, de más difícil a más fácil (LIX puntúa al revés).
const FORMULAS = {
  es: { name: 'INFLESZ', syllables: spanishSyllables, score: (w, s, syl) => 206.835 - 62.3 * (syl / w) - w / s, cuts: [40, 55, 65, 80] },
  en: { name: 'Flesch', syllables: englishSyllables, score: (w, s, syl) => 206.835 - 1.015 * (w / s) - 84.6 * (syl / w), cuts: [30, 60, 70, 80] },
};
const LEVELS = ['veryHard', 'hard', 'normal', 'easy', 'veryEasy'];

/**
 * `{ minutes, level?, formula?, score? }`, o null si no hay texto o la lengua no separa palabras.
 * Con menos de 100 palabras, o en una lengua sin escala, solo da el tiempo.
 */
export function readability(content, lang) {
  const base = baseLang(lang);
  if (UNSPACED.has(base)) return null;
  const sentences = textOf(content).replace(/\u00ad/g, '').split(/[.!?…]+(?=\s|$)/)
    .map((sentence) => sentence.match(WORD) ?? []).filter((words) => words.length);
  const words = sentences.flat();
  if (!words.length) return null;
  const minutes = Math.max(1, Math.round(words.length / WPM));
  const formula = FORMULAS[base];
  if (words.length < 100 || (!formula && !LIX.has(base))) return { minutes };

  if (!formula) {
    const long = words.filter((word) => [...word].length > 6).length;
    const score = Math.round(words.length / sentences.length + (100 * long) / words.length);
    return { minutes, formula: 'LIX', score, level: LEVELS[4 - [30, 40, 50, 60].filter((cut) => score >= cut).length] };
  }
  const syllables = words.reduce((sum, word) => sum + formula.syllables(word.toLowerCase().normalize()), 0);
  const score = Math.round(formula.score(words.length, sentences.length, syllables));
  return { minutes, formula: formula.name, score, level: LEVELS[formula.cuts.filter((cut) => score >= cut).length] };
}
