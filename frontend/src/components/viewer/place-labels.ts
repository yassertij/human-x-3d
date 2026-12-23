export type Point = { x: number; y: number };
export type Label = Point & { id: string; side: "left" | "right"; labelY: number };

/** Height of one label row, in pixels. */
const ROW = 20;

/**
 * Puts one label per structure in a column at each side, level with the structure where possible.
 * `seen` holds the screen points where each structure is visible. When a column is full, the largest win.
 */
export function placeLabels(seen: Map<string, Point[]>, width: number, height: number): Label[] {
  const anchors = [...seen].map(([id, points]) => {
    const mean = (k: "x" | "y") => points.reduce((sum, p) => sum + p[k], 0) / points.length;
    const [mx, my] = [mean("x"), mean("y")];
    const distance = (p: Point) => Math.hypot(p.x - mx, p.y - my);
    // A visible point, not the mean itself, which can fall outside a curved structure.
    return { id, size: points.length, ...points.reduce((best, p) => (distance(p) < distance(best) ? p : best)) };
  });
  const rows = Math.floor(height / ROW);
  return (["left", "right"] as const).flatMap((side) => {
    const column = anchors
      .filter((a) => (side === "left") === a.x < width / 2)
      .sort((a, b) => b.size - a.size)
      .slice(0, rows)
      .sort((a, b) => a.y - b.y);
    // Down: never above the previous label. Up: never past the bottom.
    const ys: number[] = [];
    column.forEach((a, i) => ys.push(Math.max(a.y, i ? ys[i - 1] + ROW : ROW / 2)));
    for (let i = ys.length - 1; i >= 0; i--) ys[i] = Math.min(ys[i], height - ROW / 2 - (ys.length - 1 - i) * ROW);
    return column.map(({ id, x, y }, i) => ({ id, x, y, side, labelY: ys[i] }));
  });
}
