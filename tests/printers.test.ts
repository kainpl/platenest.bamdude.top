import { describe, expect, test } from 'vitest';
import type { Values } from '../src/engine/printers.ts';
import { index, makerFile } from './makers.ts';

const LEFT_OUT = [
  'name', 'inherits', 'from', 'type', 'setting_id', 'base_id', 'instantiation', 'description', 'include',
  'post_process', 'compatible_printers', 'compatible_printers_condition', 'compatible_prints', 'compatible_prints_condition',
];
const model = (maker: string, name: string) => index.makers.find((m) => m.name === maker)?.models.find((m) => m.name === name);

test('Bambu Lab comes first and the makers are all there', () => {
  expect(index.makers[0]).toMatchObject({ name: 'Bambu Lab', file: 'bambu-lab.json', slicer: 'bambu' });
  expect(index.makers.length).toBeGreaterThanOrEqual(65);
  expect(index.sources).toEqual({ bambuStudio: 'v02.09.02.65', orcaSlicer: 'v2.5.5' });
});

test('the printers for a bed of any size come next, under every firmware the slicer has', () => {
  const custom = index.makers.filter((maker) => maker.custom);
  expect(custom).toEqual([index.makers[1]]);
  expect(custom[0]).toMatchObject({ name: 'Custom Printer', file: 'custom-printer.json', slicer: 'orca' });
  expect(custom[0]!.models.map(({ name }) => /^Generic (.+) Printer$/.exec(name)?.[1])).toEqual(['Klipper', 'Marlin', 'Repetier', 'RRF', 'ToolChanger']);
});

test('P1S has the presets both slicers know', () => {
  expect(makerFile('bambu-lab.json').presets['Bambu Lab P1S 0.4 nozzle']).toEqual({
    process: '0.20mm Standard @BBL X1C',
    filament: 'Bambu PLA Basic @BBL P1S 0.4 nozzle',
    bedType: 'Textured PEI Plate',
  });
});

// A third of the makers name a process or a filament that is not made for the printer. The slicer then takes another one.
test.each([
  // another one of the same name, before the "@"
  ['artillery.json', 'Artillery M1 Pro 0.4 nozzle', 'process', '0.20mm Standard @Artillery M1 Pro 0.4 nozzle'],
  ['artillery.json', 'Artillery M1 Pro 0.2 nozzle', 'filament', 'Artillery PLA Basic @Artillery M1 Pro 0.2 nozzle'],
  ['comgrow.json', 'Comgrow T500 0.6 nozzle', 'process', '0.20mm Standard @Comgrow T500 0.6'],
  // of the same height, of the same material
  ['ratrig.json', 'RatRig V-Core 4 300 0.4 nozzle', 'process', '0.20mm Quality @RatRig V-Core 4 0.4'],
  ['creality.json', 'Creality Ender-3 0.2 nozzle', 'filament', 'Generic PLA @Creality'],
  // the first one
  ['custom-printer.json', 'MyKlipper 0.2 nozzle', 'process', '0.08mm Extra Fine @MyKlipper'],
  // its profile names nothing
  ['custom-printer.json', 'MyMarlin 0.4 nozzle', 'process', '0.20mm Standard @MyMarlin'],
  ['custom-printer.json', 'MyMarlin 0.4 nozzle', 'filament', 'Generic PLA @System'],
  // a condition instead of a list
  ['prusa.json', 'Prusa CORE One 0.4 nozzle', 'process', '0.20mm SPEED @CORE One 0.4'],
  // its maker has none for it, the library of all makers has
  ['creality.json', 'Creality Ender-3 V3 KE 0.6 nozzle', 'filament', 'Generic PLA @System'],
  ['prusa.json', 'Prusa CORE One L HF 0.5 nozzle', 'filament', 'Generic PLA @System'],
] as const)('%s: %s has the right %s', (maker, preset, kind, name) => {
  expect(makerFile(maker).presets[preset]![kind]).toBe(name);
});

test('no printer starts with layers its nozzle cannot print', () => {
  const wrong = index.makers.flatMap(({ file: name }) => {
    const file = makerFile(name);
    return Object.entries(file.presets).filter(([preset, { process }]) => {
      const nozzle = Math.min(...[file.machine[preset]!.nozzle_diameter ?? '0.4'].flat().map(Number));
      return Number(file.process[process]!.layer_height) > nozzle; // Creality's own of 0.2 mm for 0.2 mm do slice
    });
  });
  expect(wrong).toEqual([]);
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
      expect(Object.keys(values).filter((key) => LEFT_OUT.includes(key) || /^print_?host/.test(key))).toEqual([]);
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
