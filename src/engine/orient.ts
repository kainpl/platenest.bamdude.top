import type { Mesh } from 'platenest';

/** How a part lies: as drawn, a quarter turn around X or Y, or upside down. The list of BamDude. */
export const ORIENTATIONS = ['as_is', 'x+90', 'x-90', 'y+90', 'y-90', 'x180'] as const;
export type Orientation = (typeof ORIENTATIONS)[number];

/** Which axis of the drawing each new axis takes, and its sign. All of them are turns, none a mirror. */
const AXES: Record<Orientation, readonly [axis: number, sign: number][]> = {
  as_is: [[0, 1], [1, 1], [2, 1]],
  'x+90': [[0, 1], [2, -1], [1, 1]],
  'x-90': [[0, 1], [2, 1], [1, -1]],
  'y+90': [[2, 1], [1, 1], [0, -1]],
  'y-90': [[2, -1], [1, 1], [0, 1]],
  x180: [[0, 1], [1, -1], [2, -1]],
};

/** The part turned that way, with its box starting at (0, 0, 0). */
export function orient({ vertices, triangles }: Mesh, orientation: Orientation): Mesh {
  const turned = new Float32Array(vertices.length);
  for (const [to, [from, sign]] of AXES[orientation].entries()) {
    let low = Infinity;
    for (let i = from; i < vertices.length; i += 3) low = Math.min(low, sign * vertices[i]!);
    for (let i = 0; i < vertices.length; i += 3) turned[i + to] = sign * vertices[i + from]! - low;
  }
  return { vertices: turned, triangles };
}
