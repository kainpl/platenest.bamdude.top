import { expect, test } from 'vitest';
import type { Mesh } from 'platenest';
import { ORIENTATIONS, orient } from '../src/engine/orient.ts';
import { readStl } from '../src/engine/stl.ts';
import { binary, bracket, moved } from './shapes.ts';

const mesh = readStl(binary(bracket()));

const range = ({ vertices }: Mesh, axis: number) => {
  const values = Array.from(vertices).filter((_, i) => i % 3 === axis);
  return [Math.min(...values), Math.max(...values)];
};
const boxOf = (part: Mesh) => [0, 1, 2].map((axis) => range(part, axis));

/** Negative when the part is turned inside out. */
function volume({ vertices, triangles }: Mesh): number {
  const at = (v: number) => [0, 1, 2].map((axis) => vertices[3 * v + axis]!) as [number, number, number];
  let six = 0;
  for (let i = 0; i < triangles.length; i += 3) {
    const [a, b, c] = [at(triangles[i]!), at(triangles[i + 1]!), at(triangles[i + 2]!)];
    six += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  }
  return six / 6;
}

test.each([
  ['as_is', [60, 50, 10]],
  ['x+90', [60, 10, 50]],
  ['x-90', [60, 10, 50]],
  ['y+90', [10, 50, 60]],
  ['y-90', [10, 50, 60]],
  ['x180', [60, 50, 10]],
] as const)('%s is a turn, not a mirror, and lies on the bed', (orientation, size) => {
  const turned = orient(mesh, orientation);
  expect(boxOf(turned)).toEqual(size.map((side) => [0, side]));
  expect(volume(turned)).toBeCloseTo(10 * (60 * 12 + 12 * 38));
});

test('the six are all there are', () => {
  expect(ORIENTATIONS).toEqual(['as_is', 'x+90', 'x-90', 'y+90', 'y-90', 'x180']);
});

test('x-90 puts the back of the part on the bed', () => {
  // the corner that was at the back, y = 50, has x of 0 to 12
  const { vertices } = orient(mesh, 'x-90');
  const low = Array.from({ length: vertices.length / 3 }, (_, i) => i).filter((i) => vertices[3 * i + 2] === 0);
  expect(Math.max(...low.map((i) => vertices[3 * i]!))).toBe(12);
});

test('a part drawn far from zero and below it starts at 0', () => {
  const far = readStl(binary(moved(bracket(), [1000, -500, -30])));
  expect(boxOf(orient(far, 'as_is'))).toEqual([[0, 60], [0, 50], [0, 10]]);
});

test('the mesh itself stays as it was', () => {
  const before = Array.from(mesh.vertices);
  orient(mesh, 'x180');
  expect(Array.from(mesh.vertices)).toEqual(before);
});
