import { type Outline, faults } from 'platenest';
import { expect, test } from 'vitest';
import type { Values } from '../src/engine/printers.ts';
import { nozzlesOf, zoneOf } from '../src/engine/zone.ts';
import { index, makerFile } from './makers.ts';

const bambu = makerFile('bambu-lab.json');
const machine = (name: string) => bambu.machine[`Bambu Lab ${name} 0.4 nozzle`]!;
const square = { printable_area: ['0x0', '200x0', '200x200', '0x200'], printable_height: '200' };

test('P1S keeps its front left corner free', () => {
  expect(nozzlesOf(machine('P1S'))).toBe(1);
  expect(zoneOf(machine('P1S'), null)).toEqual({
    width: 256,
    depth: 256,
    height: 250,
    allowed: [],
    excluded: [[[0, 0], [18, 0], [18, 28], [0, 28]]],
  });
});

test('H2D: each nozzle has its own reach and height', () => {
  const h2d = machine('H2D');
  expect(nozzlesOf(h2d)).toBe(2);
  expect(zoneOf(h2d, 1)).toMatchObject({ width: 350, depth: 320, height: 320, allowed: [[[0, 0], [325, 0], [325, 320], [0, 320]]] });
  expect(zoneOf(h2d, 2)).toMatchObject({ height: 325, allowed: [[[25, 0], [350, 0], [350, 320], [25, 320]]] });
  expect(zoneOf(h2d, 1).excluded).toEqual([[[145, 310], [256, 310], [256, 326], [145, 326]]]);
});

test('a reach as large as the bed leaves the bed a plain rectangle', () => {
  expect(nozzlesOf(machine('X2D'))).toBe(2);
  expect(zoneOf(machine('X2D'), 1).allowed).toEqual([]);
  expect(zoneOf(machine('X2D'), 2).allowed).toHaveLength(1);
});

test('two nozzles that reach the same are no choice', () => {
  const both = { ...square, extruder_printable_area: ['10x0,200x0,200x200,10x200', '10x0,200x0,200x200,10x200'] };
  expect(nozzlesOf(both)).toBe(1);
  expect(zoneOf(both, null).allowed).toEqual([[[10, 0], [200, 0], [200, 200], [10, 200]]]);
});

test('a bed counted from its centre starts at 0', () => {
  const zone = zoneOf(
    { printable_area: ['-100x-100', '100x-100', '100x100', '-100x100'], printable_height: '200', bed_exclude_area: ['-100x-100', '-90x-100', '-90x-80', '-100x-80'] },
    null,
  );
  expect(zone).toEqual({ width: 200, depth: 200, height: 200, allowed: [], excluded: [[[0, 0], [10, 0], [10, 20], [0, 20]]] });
});

test('a round bed is a polygon', () => {
  const corners = Array.from({ length: 64 }, (_, i) => [110 * Math.cos((i * Math.PI) / 32), 110 * Math.sin((i * Math.PI) / 32)]);
  const zone = zoneOf({ printable_area: corners.map(([x, y]) => `${x}x${y}`), printable_height: '300' }, null);
  expect(zone.width).toBeCloseTo(220);
  expect(zone.allowed).toHaveLength(1);
  expect(zone.allowed[0]).toHaveLength(64);
  expect(Math.min(...zone.allowed[0]!.map(([x]) => x))).toBeCloseTo(0);
  expect(Math.min(...zone.allowed[0]!.map(([, y]) => y))).toBeCloseTo(0);
});

test.each([[['0x0']], [[]], [undefined], ['0x0'], [['0x0', '0x0', '0x0', '0x0']], [['300x0', '310x0', '310x10', '300x10']]])('%j excludes nothing', (area) => {
  const values = { ...square, ...(area && { bed_exclude_area: area }) } as Values;
  expect(zoneOf(values, null).excluded).toEqual([]);
});

test('eight points are two areas', () => {
  const two = ['0x0', '10x0', '10x10', '0x10', '190x0', '200x0', '200x10', '190x10'];
  expect(zoneOf({ ...square, bed_exclude_area: two }, null).excluded).toEqual([
    [[0, 0], [10, 0], [10, 10], [0, 10]],
    [[190, 0], [200, 0], [200, 10], [190, 10]],
  ]);
});

test('a corner written as one line in a list is kept free too', () => {
  const { machine } = makerFile('qidi.json');
  expect(zoneOf(machine['Qidi Q2 0.4 nozzle']!, null).excluded).toEqual([[[0, 0], [11, 0], [11, 16], [0, 16]]]);
  // the corners of X-Max 4 are one line that goes round them all
  const bed = zoneOf(machine['Qidi X-Max 4 0.4 nozzle']!, null);
  expect(bed.excluded).toHaveLength(1);
  const block: Outline = [{ outer: [[0, 0], [10, 0], [10, 10], [0, 10]], holes: [] }];
  const fits = (x: number, y: number) => faults([{ outline: block, count: 1 }], bed, 0, [{ item: 0, x, y, angle: 0 }]).length === 0;
  expect([[0, 0], [4, 15], [350, 379], [30, 379]].filter(([x, y]) => fits(x!, y!))).toEqual([]);
  expect([[200, 200], [20, 20], [0, 200], [380, 0], [200, 380]].filter(([x, y]) => !fits(x!, y!))).toEqual([]);
});

test('every printer of the list has a zone', () => {
  for (const maker of index.makers) {
    for (const [name, values] of Object.entries(makerFile(maker.file).machine)) {
      const count = nozzlesOf(values);
      for (const nozzle of count === 1 ? [null] : [1, 2]) {
        const { width, depth, height, allowed, excluded } = zoneOf(values, nozzle);
        expect([width, depth, height].every((side) => side > 0 && Number.isFinite(side)), name).toBe(true);
        expect([...allowed, ...excluded].flat(2).every(Number.isFinite), name).toBe(true);
        expect(allowed.length, name).toBeLessThanOrEqual(1);
      }
      expect(count, name).toBeLessThanOrEqual(2);
      // a reach is written as a rectangle, so it must not take the place of a bed that is none
      if (values.extruder_printable_area?.length) expect(zoneOf({ ...values, extruder_printable_area: [] }, null).allowed, name).toEqual([]);
    }
  }
});
