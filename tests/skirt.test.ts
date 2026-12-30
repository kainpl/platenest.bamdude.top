import { areaOf, boundsOf, faults, outlineOf, place } from 'platenest';
import { expect, test } from 'vitest';
import { layouts, refusals } from '../src/engine/plan.ts';
import { presetValues } from '../src/engine/settings.ts';
import { brimOf, skirtOf, within } from '../src/engine/skirt.ts';
import { zoneOf } from '../src/engine/zone.ts';
import { makerFile } from './makers.ts';
import { bracket, meshOf } from './shapes.ts';

const skirt = { skirt_loops: '2', skirt_distance: '5', skirt_height: '1', draft_shield: 'disabled', initial_layer_line_width: '0.42' };

test('the reach of a skirt is its distance and its lines', () => {
  expect(skirtOf(skirt)).toBeCloseTo(5.84);
  expect(skirtOf({ ...skirt, initial_layer_line_width: '120%', nozzle_diameter: ['0.4'] })).toBeCloseTo(5.96);
  expect(skirtOf({ ...skirt, initial_layer_line_width: '0', line_width: '0.5' })).toBeCloseTo(6);
  expect(skirtOf({ ...skirt, initial_layer_line_width: '0', line_width: '0', nozzle_diameter: ['0.6'] })).toBeCloseTo(6.2);
});

test('no loops, no height, no skirt; a draft shield is one', () => {
  expect(skirtOf({ ...skirt, skirt_loops: '0' })).toBe(0);
  expect(skirtOf({ ...skirt, skirt_height: '0' })).toBe(0);
  expect(skirtOf({ ...skirt, skirt_loops: '0', draft_shield: 'enabled' })).toBeCloseTo(5.42);
});

test('a profile that says nothing gets what the slicer takes: one loop 2 mm away', () => {
  expect(skirtOf({ nozzle_diameter: ['0.4'] })).toBeCloseTo(2.4);
});

test('the brim a profile draws around every part, and the skirt beyond it', () => {
  const brim = { brim_type: 'outer_only', brim_width: '5' };
  expect(brimOf(brim)).toBe(5);
  expect(brimOf({ ...brim, brim_type: 'outer_and_inner' })).toBe(5);
  for (const type of ['auto_brim', 'no_brim', 'inner_only', 'brim_ears']) expect(brimOf({ ...brim, brim_type: type })).toBe(0);
  expect(brimOf({ brim_width: '5' })).toBe(0);
  // a gap alone is no brim
  expect(brimOf({ ...brim, brim_width: '0', brim_object_gap: '0.1' })).toBe(0);
  // it starts beyond the gap
  expect(brimOf({ ...brim, brim_object_gap: '0.15' })).toBeCloseTo(5.15);
  expect(brimOf({ ...brim, brim_type: 'no_brim', brim_object_gap: '0.15' })).toBe(0);
  expect(skirtOf({ ...skirt, ...brim })).toBeCloseTo(10.84);
  expect(skirtOf({ ...skirt, ...brim, skirt_loops: '0' })).toBe(0);
});

test('a plain bed stays plain, free areas keep their place', () => {
  const bed = { width: 200, depth: 100, height: 50, allowed: [], excluded: [[[0, 0], [20, 0], [20, 20], [0, 20]] as [number, number][]] };
  expect(within(bed, 5)).toEqual({ width: 190, depth: 90, height: 50, allowed: [], excluded: [[[-5, -5], [15, -5], [15, 15], [-5, 15]]] });
  expect(within(bed, 0)).toBe(bed);
});

test('a round bed and a six-sided one are narrower on every side', () => {
  const round = Array.from({ length: 72 }, (_, i): [number, number] => [100 + 100 * Math.cos((i * Math.PI) / 36), 100 + 100 * Math.sin((i * Math.PI) / 36)]);
  for (const outer of [round, round.toReversed()]) {
    const [inner] = within({ width: 200, depth: 200, allowed: [outer] }, 10).allowed!;
    for (const [x, y] of inner!) expect(Math.hypot(x - 90, y - 90)).toBeCloseTo(90, 0);
  }
  const zone = zoneOf(makerFile('deltamaker.json').machine['DeltaMaker 2 0.35 nozzle']!, null);
  const [left, , right] = boundsOf(within(zone, 4).allowed!.map((outer) => ({ outer, holes: [] })));
  // the corners at the sides are blunt, so they move by more than the strip
  expect(right - left).toBeLessThan(zone.width - 8);
  expect(right - left).toBeGreaterThan(zone.width - 12);
});

test('a bed with hollows in its edge keeps what is between them', () => {
  const zone = zoneOf(makerFile('artillery.json').machine['Artillery M1 Pro 0.2 nozzle']!, null);
  const inner = within(zone, 3).allowed!.map((outer) => ({ outer, holes: [] }));
  expect(areaOf(inner)).toBeGreaterThan(0.93 * areaOf(zone.allowed.map((outer) => ({ outer, holes: [] }))));
  const [left, front, right, back] = boundsOf(inner);
  expect(Math.min(left, front)).toBeGreaterThanOrEqual(-0.01);
  expect(right).toBeLessThanOrEqual(zone.width - 6 + 0.01);
  expect(back).toBeLessThanOrEqual(zone.depth - 6 + 0.01);
});

test('the skirt of an Ender-3 Max stays on its bed', () => {
  const file = makerFile('creality.json');
  const preset = 'Creality Ender-3 Max 0.4 nozzle';
  const reach = skirtOf(presetValues(file, preset));
  expect(reach).toBeGreaterThan(5.5);
  const bed = zoneOf(file.machine[preset]!, null);
  const outline = outlineOf(meshOf(bracket()));
  const job = { mode: 'fill' as const, bed, edge: reach, spacing: 2, turn: 90 as const, straighten: true, parts: [{ outline, height: 10, count: 1 }] };
  const [placements] = [...layouts(job, refusals(job), null, () => performance.now())].findLast((found) => found !== null)!.plates;
  expect(placements!.length).toBeGreaterThan(30);
  expect(faults([{ outline, count: 1 }], bed, 2, placements!)).toEqual([]);
  const boxes = placements!.map((placement) => boundsOf(place(outline, placement)));
  expect(Math.min(...boxes.map(([x, y]) => Math.min(x, y)))).toBeGreaterThanOrEqual(reach);
  expect(Math.max(...boxes.map(([, , x, y]) => Math.max(x, y)))).toBeLessThanOrEqual(300 - reach);
});

test('a part that only fits without the skirt is refused', () => {
  const bed = { width: 60, depth: 60, height: 50, allowed: [], excluded: [] };
  const parts = [{ outline: outlineOf(meshOf(bracket())), height: 10, count: 1 }];
  const job = { mode: 'fill' as const, bed, spacing: 0, turn: 90 as const, straighten: true, parts };
  expect(refusals({ ...job, edge: 0 })).toEqual([null]);
  expect(refusals({ ...job, edge: 3 })[0]).not.toBeNull();
});
