import { expect, test } from 'vitest';
import { projectSettings } from '../src/engine/settings.ts';
import { makerFile } from './makers.ts';

const bambu = makerFile('bambu-lab.json');
const P1S = 'Bambu Lab P1S 0.4 nozzle';

test('P1S settings name its presets', () => {
  const settings = projectSettings(bambu, P1S, null);
  expect(settings).toMatchObject({
    name: 'project_settings',
    from: 'project',
    version: '02.05.00.66',
    printer_settings_id: P1S,
    print_settings_id: '0.20mm Standard @BBL X1C',
    filament_settings_id: ['Bambu PLA Basic @BBL P1S 0.4 nozzle'],
    filament_ids: ['GFA00'],
    inherits_group: ['', '', ''],
    different_settings_to_system: ['', '', ''],
    curr_bed_type: 'Textured PEI Plate',
  });
  expect(settings).not.toHaveProperty('filament_map');
  expect(settings).not.toHaveProperty('filament_id');
  expect(settings.filament_colour).toEqual([expect.stringMatching(/^#[0-9A-F]{6}/i)]);
});

test('the machine decides a setting that others have too, then the filament', () => {
  const settings = projectSettings(
    {
      presets: { m: { process: 'p', filament: 'f', bedType: 'Cool Plate' } },
      machine: { m: { a: 'machine' } },
      process: { p: { a: 'process', b: 'process', c: 'process' } },
      filament: { f: { a: 'filament', b: 'filament', filament_id: 'X', filament_extruder_variant: ['one', 'two'] } },
    },
    'm',
    null,
  );
  expect(settings).toMatchObject({ a: 'machine', b: 'filament', c: 'process', filament_ids: ['X'], filament_colour: ['#FFFFFF'], filament_self_index: ['1', '1'] });
});

test('every setting of the three presets is there', () => {
  const settings = projectSettings(bambu, P1S, null);
  const { process, filament } = bambu.presets[P1S]!;
  const keys = [bambu.machine[P1S]!, bambu.process[process]!, bambu.filament[filament]!].flatMap((values) => Object.keys(values));
  expect(keys.filter((key) => key !== 'filament_id' && !(key in settings))).toEqual([]);
  expect(keys.length).toBeGreaterThan(300);
});

test('H2D settings name the nozzle', () => {
  expect(projectSettings(bambu, 'Bambu Lab H2D 0.4 nozzle', 2)).toMatchObject({ filament_map: ['2'], filament_map_mode: 'Manual' });
});

// OrcaSlicer's command line takes a missing one for a change of the bed and moves every part to the middle.
test('a bed without blocked areas says so', () => {
  const file = makerFile('flsun.json');
  expect(file.machine['FLSun Q5 0.4 nozzle']).not.toHaveProperty('bed_exclude_area');
  expect(projectSettings(file, 'FLSun Q5 0.4 nozzle', null).bed_exclude_area).toEqual(['0x0']);
  expect(projectSettings(makerFile('bambu-lab.json'), 'Bambu Lab P1S 0.4 nozzle', null).bed_exclude_area).toEqual(['0x0', '18x0', '18x28', '0x28']);
});
