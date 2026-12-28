// Tablas de datos: la cuadrícula que comparten Markdown y la copia en CSV o TSV. No toca el DOM.
const cellsOf = (row) => [...row.childNodes].filter((c) => c.localName === 'td' || c.localName === 'th');
const rowsOf = (node) => [...node.querySelectorAll('tr')].filter((el) => el.closest('table') === node);

/** El texto de una celda, con un espacio donde hay un salto o un párrafo: «x<br>y» no es «xy». */
export function cellText(cell) {
  const copy = cell.cloneNode(true);
  for (const el of copy.querySelectorAll('br, p, li, div')) el.after(' ');
  return copy.textContent;
}

/** Tabla de datos: alguna fila tiene dos celdas o más y no hay otra tabla dentro. Lo demás es maquetación. */
export const isDataTable = (node) => rowsOf(node).some((row) => cellsOf(row).length > 1) && !node.querySelector('table');

/**
 * La cuadrícula de textos. Una celda combinada va en su primera posición y las que cubre quedan vacías:
 * Markdown no combina celdas y el CSV tampoco.
 */
export function tableGrid(node, cellText) {
  const rows = rowsOf(node);
  const grid = rows.map(() => []);
  rows.forEach((row, y) => {
    let x = 0;
    for (const cell of cellsOf(row)) {
      while (grid[y][x] !== undefined) x++;
      const span = (key) => Math.min(100, Math.max(1, Number.parseInt(cell.getAttribute(key) ?? '1', 10) || 1));
      const [width, height] = [span('colspan'), span('rowspan')];
      const text = cellText(cell);
      for (let dy = 0; dy < height && y + dy < rows.length; dy++) {
        for (let dx = 0; dx < width; dx++) grid[y + dy][x + dx] = dy || dx ? '' : text;
      }
      x += width;
    }
  });
  const hasHead = cellsOf(rows[0]).every((c) => c.localName === 'th') || rows[0].parentNode.localName === 'thead';
  return { grid, hasHead };
}

// Una celda que empieza por = @ + o - se puede ejecutar como fórmula al pegarla en una hoja de cálculo.
// Un prefijo ' la deja como texto. Si toda la celda es una cifra («-3», «+34 600 000 000», «-12 %») no se toca.
const formulaGuard = (text) => (/^[=@]|^[+-](?![\d.,\s]+%?$)/.test(text) ? `'${text}` : text);

/** Texto separado por `separator` (',', ';' o tabulador), con las comillas de RFC 4180 cuando hacen falta. */
export function delimited(grid, separator) {
  const field = (cell) => {
    const text = formulaGuard(cell.replace(/\s+/g, ' ').trim());
    return text.includes('"') || text.includes(separator) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return grid.map((row) => row.map(field).join(separator)).join('\r\n');
}
