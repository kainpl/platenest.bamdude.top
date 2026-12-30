import { openProject } from 'platenest';
import { expect, test } from 'vitest';
import { withSize } from '../src/engine/custom.ts';
import { projectBytes } from '../src/engine/project.ts';
import { projectSettings } from '../src/engine/settings.ts';
import { zoneOf } from '../src/engine/zone.ts';
import { makerFile } from './makers.ts';
import { lid, meshOf } from './shapes.ts';

const file = makerFile('custom-printer.json');
const PRESET = 'MyKlipper 0.4 nozzle';
const SIZE = { width: 300, depth: 310.5, height: 400 };

test('the bed and the height are those that were typed', () => {
  expect(zoneOf(withSize(file, PRESET, SIZE).machine[PRESET]!, null)).toEqual({ ...SIZE, allowed: [], excluded: [] });
});

test('the file itself and its other printers stay as they are', () => {
  const before = structuredClone(file);
  const other = withSize(file, PRESET, SIZE);
  expect(file).toEqual(before);
  expect(other.machine['MyMarlin 0.4 nozzle']).toBe(file.machine['MyMarlin 0.4 nozzle']);
});

// A window of either slicer that has the preset itself takes its own bed otherwise.
test('the project names the bed and the height as changed', () => {
  expect(projectSettings(withSize(file, PRESET, SIZE), PRESET, null)).toMatchObject({
    printer_settings_id: PRESET,
    printable_area: ['0x0', '300x0', '300x310.5', '0x310.5'],
    printable_height: '400',
    different_settings_to_system: ['', '', 'printable_area;printable_height'],
  });
  expect(projectSettings(file, PRESET, null).different_settings_to_system).toEqual(['', '', '']);
});

test('the second plate lies as far as the wider bed takes', () => {
  const place = { item: 0, x: 10, y: 10, angle: 0 };
  const parts = [{ name: 'lid', mesh: meshOf(lid()) }];
  const bytes = projectBytes(parts, projectSettings(withSize(file, PRESET, SIZE), PRESET, null), [[place], [place]]);
  const { settings, plates } = openProject(bytes);
  expect(settings.printable_area).toEqual(['0x0', '300x0', '300x310.5', '0x310.5']);
  const [first, second] = plates.map((plate) => plate.parts[0]!.transform[9]!);
  expect(second! - first!).toBeCloseTo(300 * 1.2, 3);
});
