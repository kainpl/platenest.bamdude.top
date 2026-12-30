import { describe, expect, test } from 'vitest';
import type { Values } from '../src/engine/printers.ts';
import { index, makerFile } from './makers.ts';

const LEFT_OUT = [
  'name', 'inherits', 'from', 'type', 'setting_id', 'base_id', 'instantiation', 'description', 'include',
  'compatible_printers', 'compatible_printers_condition', 'compatible_prints', 'compatible_prints_condition',
];
const model = (maker: string, name: string) => index.makers.find((m) => m.name === maker)?.models.find((m) => m.name === name);

test('Bambu Lab comes first and the makers are all there', () => {
  expect(index.makers[0]).toMatchObject({ name: 'Bambu Lab', file: 'bambu-lab.json', slicer: 'bambu' });
  expect(index.makers.length).toBeGreaterThanOrEqual(66);
  expect(index.sources).toEqual({ bambuStudio: 'v02.09.02.65', orcaSlicer: 'v2.5.5' });
});

test('P1S has the presets both slicers know', () => {
  expect(makerFile('bambu-lab.json').presets['Bambu Lab P1S 0.4 nozzle']).toEqual({
    process: '0.20mm Standard @BBL X1C',
    filament: 'Bambu PLA Basic @BBL P1S 0.4 nozzle',
    bedType: 'Textured PEI Plate',
  });
});

test('every preset is listed once, under one maker', () => {
  const all = index.makers.flatMap((maker) => maker.models.flatMap((m) => m.printers.map((p) => p.preset)));
  expect(all.length).toBeGreaterThan(1000);
  expect(new Set(all).size).toBe(all.length);
});

describe.each(index.makers.map((maker) => [maker.name, maker] as const))('%s', (_, maker) => {
  const file = makerFile(maker.file);
  const listed = maker.models.flatMap((m) => m.printers.map((p) => p.preset));

  test('the list and the file name the same presets', () => {
    expect(Object.keys(file.presets).toSorted()).toEqual(listed.toSorted());
  });

  test('every preset is complete', () => {
    for (const preset of listed) {
      const { process, filament, bedType } = file.presets[preset]!;
      const machine = file.machine[preset]!;
      expect(machine, preset).toBeDefined();
      expect(file.process[process], preset).toBeDefined();
      expect(file.filament[filament], preset).toBeDefined();
      expect(['Cool Plate', 'Textured PEI Plate', 'High Temp Plate'], preset).toContain(bedType);
      const area = machine.printable_area as string[];
      expect(Array.isArray(area) && area.length >= 3, preset).toBe(true);
      for (const point of area) {
        const numbers = point.split('x').map(Number);
        expect(numbers.length === 2 && numbers.every(Number.isFinite), `${preset}: ${point}`).toBe(true);
      }
      expect(Number(machine.printable_height), preset).toBeGreaterThan(0);
      expect(machine.belt_printer ?? '0', `${preset} is a belt`).toBe('0');
    }
  });

  test('values are strings or lists of strings, and nothing left out is there', () => {
    for (const values of [file.machine, file.process, file.filament].flatMap((group) => Object.values<Values>(group))) {
      expect(LEFT_OUT.filter((key) => key in values)).toEqual([]);
      const odd = Object.entries(values).filter(([, value]) => typeof value !== 'string' && !(Array.isArray(value) && value.every((v) => typeof v === 'string')));
      expect(odd).toEqual([]);
    }
  });

  test('labels tell the printers of a model apart', () => {
    for (const m of maker.models) expect(new Set(m.printers.map((p) => p.label)).size, m.name).toBe(m.printers.length);
  });
});

test('H3C and P3C are marked as Bambu Studio only, P1S is not', () => {
  const only = (name: string) => model('Bambu Lab', `Bambu Lab ${name}`)?.studioOnly;
  expect([only('H3C'), only('P3C'), only('P1S')]).toEqual([true, true, undefined]);
});

test('a nozzle is the label, and the whole name where a model has two presets with it', () => {
  expect(model('Bambu Lab', 'Bambu Lab P1S')?.printers.map((p) => p.label)).toEqual(['0.2', '0.4', '0.6', '0.8']);
  const sv06 = model('Sovol', 'Sovol SV06')!.printers;
  expect(sv06.some((p) => p.label === p.preset)).toBe(true);
});
