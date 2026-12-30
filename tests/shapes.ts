import type { Mesh } from 'platenest';

type Corner = readonly [x: number, y: number, z: number];
export type Triangle = readonly [Corner, Corner, Corner];

/** A flat outline, counter-clockwise, with a height; every corner of it is seen from `apex`. */
export function prism(outline: readonly (readonly [number, number])[], height: number, apex: number): Triangle[] {
  const at = (i: number, z: number): Corner => [...outline[i % outline.length]!, z] as const;
  const caps = Array.from({ length: outline.length - 2 }, (_, i) => [apex, apex + i + 1, apex + i + 2] as const).flatMap(([a, b, c]): Triangle[] => [
    [at(a, height), at(b, height), at(c, height)],
    [at(a, 0), at(c, 0), at(b, 0)],
  ]);
  const sides = outline.flatMap((_, i): Triangle[] => [
    [at(i, 0), at(i + 1, 0), at(i + 1, height)],
    [at(i, 0), at(i + 1, height), at(i, height)],
  ]);
  return [...caps, ...sides];
}

/** The L of the samples, 60 x 50 x 10 mm: 12 corners, 20 triangles. */
export const bracket = (height = 10) => prism([[0, 0], [60, 0], [60, 12], [12, 12], [12, 50], [0, 50]], height, 3);
export const lid = (height = 5) => prism([[0, 0], [40, 0], [40, 25], [0, 25]], height, 0);

export const moved = (triangles: readonly Triangle[], [dx, dy, dz]: Corner): Triangle[] =>
  triangles.map((triangle) => triangle.map(([x, y, z]) => [x + dx, y + dy, z + dz]) as unknown as Triangle);

export function meshOf(triangles: readonly Triangle[]): Mesh {
  const corners = triangles.flat();
  return { vertices: corners.flat(), triangles: corners.map((_, i) => i) };
}

export function binary(triangles: readonly Triangle[], header = ''): Uint8Array {
  const bytes = new Uint8Array(84 + 50 * triangles.length);
  new TextEncoder().encodeInto(header, bytes.subarray(0, 80));
  const view = new DataView(bytes.buffer);
  view.setUint32(80, triangles.length, true);
  triangles.forEach((triangle, i) => triangle.flat().forEach((value, j) => view.setFloat32(84 + 50 * i + 12 + 4 * j, value, true)));
  return bytes;
}

export const text = (content: string) => new TextEncoder().encode(content);

export function ascii(triangles: readonly Triangle[], { newline = '\n', number = String as (value: number) => string } = {}): Uint8Array {
  const facets = triangles.flatMap((triangle) => [
    '  facet normal 0 0 0',
    '    outer loop',
    ...triangle.map((corner) => `      vertex ${corner.map(number).join(' ')}`),
    '    endloop',
    '  endfacet',
  ]);
  return text(['solid part', ...facets, 'endsolid part', ''].join(newline));
}
