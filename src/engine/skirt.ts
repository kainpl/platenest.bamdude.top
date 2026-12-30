import { EndType, inflatePathsD, JoinType } from 'clipper2-ts';
import type { Bed, Point } from 'platenest';
import type { Values } from './printers.ts';

// A third of the profiles draw a skirt around everything on the plate. It has to stay on the bed, or the slicer refuses
// the plate, so its reach is kept free along the edge. The rule is that of the slicers' own arranging
// (`get_real_skirt_dist` in OrcaSlicer's PrintConfig.cpp); what a profile does not say is the slicer's default.

const first = (value: Values[string] | undefined): string | undefined => (typeof value === 'string' ? value : value?.[0]);

/** How far around every part the brim reaches that the profile itself draws, in mm. One the slicer decides on by the part is not known here. */
export function brimOf(values: Values): number {
  const width = Number(first(values.brim_width) ?? 0);
  if (width <= 0 || !['outer_only', 'outer_and_inner'].includes(first(values.brim_type) ?? '')) return 0;
  return width + Number(first(values.brim_object_gap) ?? 0);
}

/** Whether the profile itself makes supports. */
export const hasSupports = (values: Values): boolean => first(values.enable_support) === '1';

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
  // the distance is counted from the brim
  return brimOf(values) + number('skirt_distance', 2) + Math.max(loops, 1) * (widthOf('initial_layer_line_width') || widthOf('line_width') || nozzle);
}

/** The bed without a strip along its edge, counted from its own corner. */
export function within(bed: Bed, edge: number): Bed {
  if (edge <= 0) return bed;
  const moved = (polygon: readonly Point[]): Point[] => polygon.map(([x, y]) => [x - edge, y - edge]);
  return {
    ...bed,
    width: bed.width - 2 * edge,
    depth: bed.depth - 2 * edge,
    ...(bed.allowed && { allowed: bed.allowed.flatMap((area) => narrowed(area, edge)).map(moved) }),
    ...(bed.excluded && { excluded: bed.excluded.map(moved) }),
  };
}

/** What stays of an area when its edge moves inwards; it may fall apart. */
function narrowed(area: readonly Point[], by: number): Point[][] {
  const isRight = area.reduce((sum, [x, y], i) => sum + x * area[(i + 1) % area.length]![1] - area[(i + 1) % area.length]![0] * y, 0) < 0;
  // Clipper grows what runs clockwise
  const path = (isRight ? area.toReversed() : area).map(([x, y]) => ({ x, y }));
  return inflatePathsD([path], -by, JoinType.Miter, EndType.Polygon, 2, 4).map((left) => left.map(({ x, y }): Point => [x, y]));
}
