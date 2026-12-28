// LaTeXML (arXiv en HTML) maqueta cada ecuación como una tabla: relleno, fórmula, relleno y número.
// Sin sus clases (las quita Readability) se vería como una tabla de datos, así que se reconoce por la forma.

const NUMBER = /^\(\s*[\w.'′-]{1,8}\s*\)$/;

const isMath = (cell) => cell.querySelector('math') && [...cell.childNodes].every((n) => n.nodeName.toLowerCase() === 'math' || !n.textContent.trim());

/** Primera celda vacía y el resto solo fórmulas, huecos o el número. */
const isEquationRow = (row) => {
  const cells = [...row.cells];
  return cells.length > 1 && !cells[0].textContent.trim() && !cells[0].querySelector('img, math') && cells.some(isMath)
    && cells.every((c) => c.localName === 'td' && (isMath(c) || (!c.querySelector('img') && (!c.textContent.trim() || NUMBER.test(c.textContent.trim())))));
};

/** Cambia cada tabla de ecuaciones de `root` por un bloque por fila: las fórmulas y, aparte, su número. */
export function unwrapEquations(root) {
  const doc = root.ownerDocument;
  for (const table of root.querySelectorAll('table')) {
    const rows = [...table.rows];
    if (table.caption || !rows.length || !rows.every(isEquationRow)) continue;
    // shortcut: en los sistemas alineados cada fila se centra por separado; no se alinean por el signo igual.
    table.replaceWith(...rows.map((row, i) => {
      const block = doc.createElement('div');
      block.className = 'equation';
      const id = row.id || (!i && table.id);
      if (id) block.id = id;
      const terms = doc.createElement('span');
      const number = doc.createElement('span');
      for (const cell of row.cells) {
        if (isMath(cell)) terms.append(...cell.childNodes);
        else number.append(cell.textContent.trim());
      }
      block.append(terms, number);
      return block;
    }));
  }
  return root;
}

/**
 * Las fórmulas de visualización de `root`, ya desenvueltas: { node, tex }, con el TeX de su <math alttext>.
 * Incluye las <math display="block"> sueltas de otros sitios; las que van dentro de un bloque ya están en él.
 */
export function displayEquations(root) {
  return [...root.querySelectorAll('.equation, math[display="block"]')]
    .filter((node) => node.matches('.equation') || !node.closest('.equation'))
    .map((node) => {
      const maths = node.matches('math') ? [node] : [...node.querySelectorAll('math')];
      const tex = maths.map((m) => m.getAttribute('alttext')?.trim()).filter(Boolean).join(' ');
      return { node, tex };
    });
}
