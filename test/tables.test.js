import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { isDataTable, tableGrid, delimited, cellText } from '../src/reader/tables.js';

const table = (html) => new JSDOM(`<table>${html}</table>`).window.document.querySelector('table');
const text = (cell) => cell.textContent;

test('una tabla de maquetación no es de datos', () => {
  assert.equal(isDataTable(table('<tr><td>solo una celda</td></tr><tr><td>otra</td></tr>')), false);
  assert.equal(isDataTable(table('<tr><td><table><tr><td>a</td><td>b</td></tr></table></td></tr>')), false);
  assert.equal(isDataTable(table('<tr><th>A</th><th>B</th></tr>')), true);
});

test('las celdas combinadas repiten el hueco como vacío, como en Markdown', () => {
  const { grid, hasHead } = tableGrid(table('<tr><td rowspan="2">a</td><td>b</td></tr><tr><td>c</td></tr><tr><td colspan="2">d</td></tr>'), text);
  assert.deepEqual(grid, [['a', 'b'], ['', 'c'], ['d', '']]);
  assert.equal(hasHead, false);
});

test('reconoce la cabecera por celdas th o por thead', () => {
  assert.equal(tableGrid(table('<tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr>'), text).hasHead, true);
  assert.equal(tableGrid(table('<thead><tr><td>A</td><td>B</td></tr></thead>'), text).hasHead, true);
});

test('CSV: comillas RFC 4180 solo cuando hacen falta', () => {
  const grid = [['Nombre', 'Nota'], ['Ana, M.', 'dijo "sí"'], ['Luis', 'sin nada']];
  assert.equal(delimited(grid, ','), 'Nombre,Nota\r\n"Ana, M.","dijo ""sí"""\r\nLuis,sin nada');
});

test('CSV con punto y coma, para Excel en español', () => {
  assert.equal(delimited([['a;b', '1,5']], ';'), '"a;b";1,5');
});

test('TSV: los tabuladores y saltos dentro de una celda se vuelven espacios', () => {
  assert.equal(delimited([['a\tb', 'c\nd']], '\t'), 'a b\tc d');
});

test('las celdas con espacios de sobra se limpian', () => {
  assert.equal(delimited([['  uno \n  dos  ', 'x']], ','), 'uno dos,x');
});

test('una celda que parece fórmula no se ejecuta al pegarla en una hoja de cálculo', () => {
  assert.equal(delimited([['=HYPERLINK("http://x")', '+cmd', '@SUM(A1)', '-cmd']], ','), `"'=HYPERLINK(""http://x"")",'+cmd,'@SUM(A1),'-cmd`);
});

test('un + o - seguido de cifras también se protege si la celda no es solo una cifra', () => {
  assert.equal(delimited([["-2+3+cmd|' /C calc'!A0", '+1+HYPERLINK(A1)', '- SUM(A1:A9)']], ';'), "'-2+3+cmd|' /C calc'!A0;'+1+HYPERLINK(A1);'- SUM(A1:A9)");
});

test('los números negativos y los teléfonos con + no se tocan', () => {
  assert.equal(delimited([['-3,5', '+34 600 000 000', '-12 %', '-', 'texto -algo']], ';'), '-3,5;+34 600 000 000;-12 %;\'-;texto -algo');
});

test('el texto de una celda separa los saltos y los párrafos con un espacio', () => {
  assert.equal(cellText(table('<tr><td>x<br>y</td><td><p>uno</p><p>dos</p></td></tr>').querySelector('td')), 'x y');
  const [, second] = table('<tr><td>x<br>y</td><td><p>uno</p><p>dos</p></td></tr>').querySelectorAll('td');
  assert.equal(cellText(second).trim(), 'uno dos');
});
