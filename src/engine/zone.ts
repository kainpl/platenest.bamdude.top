import type { Bed, Point } from 'platenest';
import type { Values } from './printers.ts';

// The size of the plate is not what a nozzle can print on. A printer preset says the rest in `extruder_printable_area`
// and `extruder_printable_height` (one entry per nozzle, the left one first), `bed_exclude_area` and
// `wrapping_exclude_area`. The last one only matters to the slicer with wrap detection on; it stays free here always,
// because it is small and a part in it costs a print. The rules are those of BamDude's services/assembly/zone.py.

export type Zone = Bed & Required<Pick<Bed, 'height' | 'allowed' | 'excluded'>>;

type Value = string | readonly string[] | undefined;

const listOf = (value: Value): readonly string[] => (typeof value === 'string' ? [value] : (value ?? []));

/** Points written as a list of "XxY", as one line with commas, or as a list with such a line in it. */
const pointsOf = (value: Value): Point[] =>
  listOf(value)
    .flatMap((line) => line.split(','))
    .map((point) => point.trim().split('x').map(Number))
    .filter((point): point is [number, number] => point.length === 2 && point.every(Number.isFinite));

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function boxOf(points: readonly Point[]): Box {
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

const cornersOf = ({ x0, y0, x1, y1 }: Box): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

function areaOf(points: readonly Point[]): number {
  let twice = 0;
  for (const [i, [x, y]] of points.entries()) {
    const [nextX, nextY] = points[(i + 1) % points.length]!;
    twice += x * nextY - nextX * y;
  }
  return Math.abs(twice) / 2;
}

/** Two rectangles are written as one list of eight points. */
function polygonsOf(value: Value): Point[][] {
  const points = pointsOf(value);
  const size = points.length > 4 && points.length % 4 === 0 ? 4 : points.length;
  return Array.from({ length: size < 3 ? 0 : points.length / size }, (_, i) => points.slice(i * size, (i + 1) * size));
}

const reachesOf = (machine: Values): Box[] =>
  listOf(machine.extruder_printable_area)
    .map(pointsOf)
    .filter((points) => points.length >= 3)
    .map(boxOf);

/** How many nozzles there are to choose from: 1 when all of them reach the same. */
export function nozzlesOf(machine: Values): number {
  return Math.max(1, new Set(reachesOf(machine).map((reach) => JSON.stringify(reach))).size);
}

/** Where a nozzle prints, counted from the front left corner of the bed. `nozzle` is from 1, null without a choice. */
export function zoneOf(machine: Values, nozzle: number | null): Zone {
  const bed = pointsOf(machine.printable_area);
  const { x0, y0, x1, y1 } = boxOf(bed);
  const [width, depth] = [x1 - x0, y1 - y0];
  const number = (nozzle ?? 1) - 1;
  const height = Number(listOf(machine.extruder_printable_height)[number]) || Number(listOf(machine.printable_height)[0]);

  const reach = reachesOf(machine)[number];
  const all: Box = { x0, y0, x1, y1 };
  const reached = reach && { x0: Math.max(reach.x0, x0), y0: Math.max(reach.y0, y0), x1: Math.min(reach.x1, x1), y1: Math.min(reach.y1, y1) };
  const isRectangle = Math.abs(areaOf(bed) - width * depth) < 1e-3;
  let allowed: Point[][] = isRectangle ? [] : [bed];
  if (reached && JSON.stringify(reached) !== JSON.stringify(all)) allowed = [cornersOf(reached)];

  // without area or beside the bed: they forbid nothing, but the search is weaker on a bed that has any
  const excluded = [...polygonsOf(machine.bed_exclude_area), ...polygonsOf(machine.wrapping_exclude_area)].filter((polygon) => {
    const box = boxOf(polygon);
    return Math.min(box.x1, x1) > Math.max(box.x0, x0) && Math.min(box.y1, y1) > Math.max(box.y0, y0);
  });

  const moved = (polygon: Point[]): Point[] => polygon.map(([x, y]) => [x - x0, y - y0]);
  return { width, depth, height, allowed: allowed.map(moved), excluded: excluded.map(moved) };
}
