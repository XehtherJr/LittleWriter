/* Grid: hand-authored pixel sprites from string rows. Every pixel is placed
   by a human decision, not by geometry. Layout rows are authoritative; palette
   keys map to literal colors. Rendered 1 cell = 1 native px. */
export function makeGrid(rows, palette) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  return { rows, palette, w, h };
}
export function drawGrid(c, grid, ox = 0, oy = 0) {
  const { rows, palette } = grid;
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const key = row[x];
      if (key === '.' || key === ' ') continue;
      const color = palette[key];
      if (!color) throw new Error(`Unknown palette key "${key}" at (${x},${y})`);
      c.fillStyle = color;
      c.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}
