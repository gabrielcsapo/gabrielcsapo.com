// Fills a grid of square tiles without a hole in it. The newest post takes two by two. When the
// posts would leave the last row short, the ones with the widest photos take two places instead.
const clamp = (low, value, high) => Math.min(high, Math.max(low, value));

// Lays the tiles out as the browser will (`grid-auto-flow: dense`), records each tile's placed row,
// and reports whether every cell in the grid is filled.
function placeTiles(tiles, columns) {
  const rows = [];
  const free = (row, column) => !(rows[row] ??= Array(columns).fill(false))[column];
  const placedTiles = [];
  for (const tile of tiles) {
    const { wide, tall } = tile;
    for (let at = 0, placed = false; !placed; at++) {
      const row = Math.floor(at / columns);
      const column = at % columns;
      if (column + wide > columns) continue;
      const cells = [];
      for (let y = 0; y < tall; y++)
        for (let x = 0; x < wide; x++) cells.push([row + y, column + x]);
      if (!cells.every(([y, x]) => free(y, x))) continue;
      for (const [y, x] of cells) rows[y][x] = true;
      placedTiles.push({ wide, tall, row });
      placed = true;
    }
  }
  return { full: rows.every((row) => row.every(Boolean)), tiles: placedTiles };
}

// `ratios` are the photos' widths over their heights, newest post first.
export function tile(ratios, width) {
  const count = ratios.length;
  const usual = clamp(2, Math.round(width / 270), 8);
  // A few posts share one row.
  if (count <= usual) {
    return {
      columns: count,
      single: true,
      tiles: ratios.map(() => ({ wide: 1, tall: 1, row: 0 })),
    };
  }
  const columns = usual;
  const lead = count > columns * 2;
  const cells = count + (lead ? 3 : 0);
  const missing = (columns - (cells % columns)) % columns;
  const widest = ratios
    .map((ratio, index) => ({ ratio, index }))
    .slice(lead ? 1 : 0)
    .sort((a, b) => b.ratio - a.ratio)
    .map(({ index }) => index);

  const arrange = (chosen) =>
    ratios.map((_, index) => {
      if (lead && index === 0) return { wide: 2, tall: 2 };
      return { wide: chosen.includes(index) ? 2 : 1, tall: 1 };
    });
  // The widest photos first; if those leave a hole, the next ones along.
  for (let skip = 0; skip + missing <= widest.length; skip++) {
    const { full, tiles } = placeTiles(arrange(widest.slice(skip, skip + missing)), columns);
    if (full) return { columns, single: false, tiles };
  }
  const first = lead ? 1 : 0;
  const { tiles } = placeTiles(
    arrange(Array.from({ length: missing }, (_, index) => first + index)),
    columns,
  );
  return {
    columns,
    single: false,
    tiles,
  };
}
