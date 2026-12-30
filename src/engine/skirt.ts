import type { Bed, Point } from 'platenest';
import type { Values } from './printers.ts';

// A third of the profiles draw a skirt around everything on the plate. It has to stay on the bed, or the slicer refuses
// the plate, so its reach is kept free along the edge. The rule is that of the slicers' own arranging
// (`get_real_skirt_dist` in OrcaSlicer's PrintConfig.cpp); what a profile does not say is the slicer's default.

const first = (value: Values[string] | undefined): string | undefined => (typeof value === 'string' ? value : value?.[0]);

/** How far outside the parts the skirt ends, in mm; 0 without one. */
export function skirtOf(values: Values): number {
  const number = (name: string, otherwise: number) => Number(first(values[name]) ?? otherwise);
  const isShield = (first(values.draft_shield) ?? 'disabled') !== 'disabled';
  const loops = number('skirt_loops', 1);
  if (!isShield && (loops <= 0 || number('skirt_height', 1) <= 0)) return 0;

  const nozzle = Math.max(...[values.nozzle_diameter ?? '0.4'].flat().map(Number));
  const widthOf = (name: string): number => {
    const width = first(values[name]) ?? '0';
    return width.endsWith('%') ? (parseFloat(width) / 100) * nozzle : Number(width);
  };
  return number('skirt_distance', 2) + Math.max(loops, 1) * (widthOf('initial_layer_line_width') || widthOf('line_width') || nozzle);
}

/** The bed without a strip along its edge, counted from its own corner. */
export function within(bed: Bed, edge: number): Bed {
  if (edge <= 0) return bed;
  const moved = (polygon: readonly Point[]): Point[] => polygon.map(([x, y]) => [x - edge, y - edge]);
  return {
    ...bed,
    width: bed.width - 2 * edge,
    depth: bed.depth - 2 * edge,
    ...(bed.allowed && { allowed: bed.allowed.map((area) => moved(narrowed(area, edge))) }),
    ...(bed.excluded && { excluded: bed.excluded.map(moved) }),
  };
}

/** What stays of a polygon when each side moves inwards. Of one with a hollow it is less than could stay. */
function narrowed(polygon: readonly Point[], edge: number): Point[] {
  const next = (points: readonly Point[], i: number) => points[(i + 1) % points.length]!;
  const isLeft = polygon.reduce((sum, [x, y], i) => sum + x * next(polygon, i)[1] - next(polygon, i)[0] * y, 0) > 0;
  let left: Point[] = [...polygon];
  for (const [i, [ax, ay]] of polygon.entries()) {
    const [bx, by] = next(polygon, i);
    const length = Math.hypot(bx - ax, by - ay);
    if (length < 1e-6) continue;
    const sign = isLeft ? 1 : -1;
    /** How far a point is inside the moved side. */
    const inside = ([x, y]: Point) => (sign * ((bx - ax) * (y - ay) - (by - ay) * (x - ax))) / length - edge;
    left = left.flatMap((point, j): Point[] => {
      const other = next(left, j);
      const [here, there] = [inside(point), inside(other)];
      const kept: Point[] = here >= 0 ? [point] : [];
      if (here >= 0 === there >= 0) return kept;
      const t = here / (here - there);
      return [...kept, [point[0] + t * (other[0] - point[0]), point[1] + t * (other[1] - point[1])]];
    });
  }
  return left;
}
