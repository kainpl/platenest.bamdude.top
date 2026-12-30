import { faults, heightOf, type Mesh, outlineOf, place, type Placement, type Point } from 'platenest';
import { afterEach, expect, test } from 'vitest';
import { type Found, type Job, layouts, refusals } from '../src/engine/plan.ts';
import { zoneOf } from '../src/engine/zone.ts';
import { makerFile } from './makers.ts';
import { bracket, lid, meshOf, prism } from './shapes.ts';

const P1S = zoneOf(makerFile('bambu-lab.json').machine['Bambu Lab P1S 0.4 nozzle']!, null);
const PLAIN = { width: 256, depth: 256, height: 250, allowed: [], excluded: [] };

const part = (mesh: Mesh, count = 1) => ({ outline: outlineOf(mesh), height: heightOf(mesh), count });
const brackets = (count = 1) => part(meshOf(bracket()), count);
const lids = (count = 1) => part(meshOf(lid()), count);
const job = (values: Partial<Job> & Pick<Job, 'parts'>): Job => ({ mode: 'fill', bed: P1S, edge: 0, spacing: 2, turn: 90, straighten: true, ...values });

const checked: [Job, Found][] = [];
/** Every layout of a job, in order. */
function run(values: Partial<Job> & Pick<Job, 'parts'>): Found[] {
  const whole = job(values);
  const found = [...layouts(whole, refusals(whole), null, () => performance.now())].filter((layout) => layout !== null);
  for (const layout of found) checked.push([whole, layout]);
  return found;
}

/** Whether a straight line between two corners of a copy crosses the corner of a P1S that stays free. */
function wrapsAround({ parts }: Job, placement: Placement): boolean {
  const corners = place(parts[placement.item]!.outline, placement).flatMap(({ outer }) => outer);
  const isFree = ([x, y]: Point) => x < 17.9 && y < 27.9;
  return corners.some(([ax, ay]) => corners.some(([bx, by]) => Array.from({ length: 101 }, (_, i) => i / 100).some((t) => isFree([ax + t * (bx - ax), ay + t * (by - ay)]))));
}

afterEach(() => {
  for (const [whole, { plates, copies }] of checked.splice(0)) {
    expect(copies).toBe(plates.flat().length);
    for (const plate of plates) {
      expect(plate.length).toBeGreaterThan(0);
      expect(faults(whole.parts, whole.bed, whole.spacing, plate)).toEqual([]);
      if (whole.bed === P1S) expect(plate.filter((placement) => wrapsAround(whole, placement))).toEqual([]);
    }
  }
});

test('fills a P1S plate with at least 34 brackets, none of them around the free corner', () => {
  const found = run({ parts: [brackets()] });
  expect(found.at(-1)!.plates).toHaveLength(1);
  expect(found.at(-1)!.copies).toBeGreaterThanOrEqual(34);
  expect(found.map(({ copies }) => copies)).toEqual(found.map(({ copies }) => copies).toSorted((a, b) => a - b));
});

test('a set stays whole', () => {
  const found = run({ parts: [brackets(1), lids(2)] });
  expect(found.at(-1)!.copies).toBeGreaterThanOrEqual(3 * 12);
  for (const { plates } of found) {
    const count = (item: number) => plates[0]!.filter((placement) => placement.item === item).length;
    expect(count(1)).toBe(2 * count(0));
  }
});

test('60 brackets: a full plate, the rest on the second', () => {
  const { plates, copies } = run({ mode: 'count', parts: [brackets(60)] }).at(-1)!;
  expect(plates).toHaveLength(2);
  expect(copies).toBe(60);
  expect(plates[0]).toEqual(expect.arrayContaining(plates[1]!));
  // the rest stands at the front
  const last = Math.max(...plates[1]!.map(({ y }) => y));
  expect(plates[0]!.filter(({ y }) => y < last - 1e-9).length).toBeLessThanOrEqual(plates[1]!.length);
});

test('fewer than a plate holds: one plate with just that many', () => {
  const found = run({ mode: 'count', parts: [brackets(7)] });
  expect(found.at(-1)).toMatchObject({ copies: 7 });
  expect(found.at(-1)!.plates).toHaveLength(1);
});

test('stops when a denser plate could not save one', () => {
  const start = performance.now();
  run({ mode: 'count', parts: [brackets(60)], bed: PLAIN });
  expect(performance.now() - start).toBeLessThan(5000);
});

test('several parts go on as few plates as spread finds', () => {
  const found = run({ mode: 'count', parts: [brackets(60), lids(40)] });
  expect(found.at(-1)!.copies).toBe(100);
  expect(found.at(-1)!.plates.length).toBeLessThanOrEqual(3);
});

test('a refused part is left out and the numbers stay', () => {
  const parts = [part(meshOf(bracket(300))), lids(5)];
  expect(refusals(job({ parts }))).toEqual(['too_tall', null]);
  const [found] = run({ mode: 'count', parts });
  expect(found!.copies).toBe(5);
  expect(found!.plates.flat().every(({ item }) => item === 1)).toBe(true);
});

test('with no part that can be laid out there is nothing', () => {
  expect(run({ parts: [part(meshOf(bracket(300)))] })).toEqual([]);
  expect(run({ mode: 'count', parts: [part(meshOf(bracket(300)))] })).toEqual([]);
});

test('a set that does not fit one plate finds nothing', () => {
  expect(run({ parts: [brackets(100)] })).toEqual([]);
});

test('a part that fits the plate but not beside the free edge is refused for that', () => {
  const tile = (side: number) => part(meshOf(prism([[0, 0], [side, 0], [side, side], [0, side]], 10, 0)));
  expect(refusals(job({ parts: [tile(255), tile(257), tile(254)], bed: PLAIN }))).toEqual(['no_edge', 'too_large', null]);
  expect(refusals(job({ parts: [tile(255)], bed: PLAIN, spacing: 1 }))).toEqual([null]);
  // here less spacing is no help: the strip for the skirt stays
  expect(refusals(job({ parts: [tile(250)], bed: PLAIN, spacing: 0, edge: 5 }))).toEqual(['no_strip']);
  expect(refusals(job({ parts: [tile(250), tile(246)], bed: PLAIN, spacing: 2, edge: 5 }))).toEqual(['no_strip', 'no_edge']);
  // the reason is about the bed: around the free corner of a P1S a tile does not fit at all
  expect(refusals(job({ parts: [tile(255)] }))).toEqual(['too_large']);
});

test('many parts get a first layout before all their turns are tried', () => {
  const wedge = (side: number, count: number) => part(meshOf(prism([[0, 0], [side, 0], [0, side]], 10, 0)), count);
  const found = run({ mode: 'count', parts: [wedge(110, 14), wedge(100, 14)] });
  expect(found.length).toBeGreaterThan(1);
  expect(found[0]!.copies).toBe(28);
  expect(found[0]!.plates.flat().every(({ angle }) => angle === 0)).toBe(true);
  expect(found.at(-1)!.plates.length).toBeLessThan(found[0]!.plates.length);
});

test('of as many plates the layout with all the turns is kept', () => {
  const found = run({ mode: 'count', parts: [brackets(5), lids(3)] });
  expect(found.map(({ plates }) => plates.length)).toEqual([1, 1]);
  expect(found.at(-1)!.plates.flat().some(({ angle }) => angle !== 0)).toBe(true);
});

test('without turns the same layout is not made twice', () => {
  expect(run({ mode: 'count', parts: [brackets(60), lids(40)], bed: PLAIN, turn: 0 })).toHaveLength(1);
});

test('a part that fits only when turned does not stop the others', () => {
  const beam = part(meshOf(prism([[0, 0], [20, 0], [20, 200], [0, 200]], 10, 0)), 2);
  const [found] = run({ mode: 'count', parts: [beam, lids(3)], bed: { width: 220, depth: 100, height: 250 } });
  expect(found!.copies).toBe(5);
});

test('a part that fits only around the free corner is refused', () => {
  const notched = part(meshOf(prism([[20, 0], [250, 0], [250, 250], [0, 250], [0, 30], [20, 30]], 10, 5)));
  expect(refusals(job({ parts: [notched], turn: 0 }))).toEqual(['too_large']);
  expect(refusals(job({ parts: [notched], turn: 0, bed: PLAIN }))).toEqual([null]);
});

test('straightening works with quarter turns only', () => {
  const [cos, sin] = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)];
  const tilted = part(meshOf(bracket().map((triangle) => triangle.map(([x, y, z]) => [x * cos - y * sin, x * sin + y * cos, z])) as unknown as ReturnType<typeof bracket>));
  const angles = (turn: Job['turn']) => new Set(run({ parts: [tilted], turn }).at(-1)!.plates[0]!.map(({ angle }) => angle));
  expect([...angles(0)]).toEqual([0]);
  expect([...angles(180)].every((angle) => angle === 0 || angle === 180)).toBe(true);
  expect([...angles(90)].every((angle) => angle % 90 !== 0)).toBe(true);
});
