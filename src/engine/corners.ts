import { type Bed, faults, type Outline, type Placement, type Point } from 'platenest';

// Bambu Studio does not slice a plate where the convex hull of a copy meets an area that stays free
// (`layered_print_cleareance_valid` in its Print.cpp): an L may not stand around the cut corner of a P1S, though it does
// not touch it. platenest sees outlines only, so the page looks after that itself.

/** Every corner of the outline, joined on the outside. */
export function hullOf(outline: Outline): Outline {
  const points = outline.flatMap(({ outer }) => outer).toSorted(([ax, ay], [bx, by]) => ax - bx || ay - by);
  const half = (sorted: readonly Point[]) => {
    const chain: Point[] = [];
    for (const point of sorted) {
      for (;;) {
        const [a, b] = [chain.at(-2), chain.at(-1)];
        if (!a || !b || (b[0] - a[0]) * (point[1] - a[1]) - (b[1] - a[1]) * (point[0] - a[0]) > 0) break;
        chain.pop();
      }
      chain.push(point);
    }
    return chain.slice(0, -1);
  };
  return points.length < 3 ? outline : [{ outer: [...half(points), ...half(points.toReversed())], holes: [] }];
}

/** Whether a copy stands around an area that stays free. `hulls` are those of the parts, by `item`. */
export const standsAround = (hulls: readonly Outline[], bed: Bed, placement: Placement): boolean =>
  !!bed.excluded?.length && faults(hulls.map((outline) => ({ outline, count: 1 })), bed, 0, [placement]).length > 0;

const REACH = 40;
const THIN = 0.1;

/**
 * The bed with a thin wall out of every corner of its free areas. A part has to cross it to stand around the corner, so
 * the search finds other places; what still gets around the end of a wall is for `standsAround`.
 */
export function withWalls(bed: Bed): Bed {
  const walls = (bed.excluded ?? []).flatMap((area) => {
    const middle = [0, 1].map((axis) => area.reduce((sum, point) => sum + point[axis]!, 0) / area.length) as [number, number];
    return area
      .filter(([x, y]) => x > 0.01 && y > 0.01 && x < bed.width - 0.01 && y < bed.depth - 0.01)
      .map(([x, y]): Point[] => {
        const length = Math.hypot(x - middle[0], y - middle[1]) || 1;
        const [dx, dy] = [(x - middle[0]) / length, (y - middle[1]) / length];
        const [sideX, sideY] = [(-dy * THIN) / 2, (dx * THIN) / 2];
        const [endX, endY] = [x + dx * REACH, y + dy * REACH];
        return [[x - sideX, y - sideY], [endX - sideX, endY - sideY], [endX + sideX, endY + sideY], [x + sideX, y + sideY]];
      });
  });
  return { ...bed, excluded: [...(bed.excluded ?? []), ...walls] };
}
