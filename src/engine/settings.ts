import type { Settings } from 'platenest';
import type { MakerFile, Values } from './printers.ts';

/** The project format the file declares; the slicer writes its own when it saves. */
export const PROJECT_VERSION = '02.05.00.66';

/** What the printer, its process and its filament say together; a later preset decides a setting they share, as in the slicer. */
export function presetValues(file: MakerFile, preset: string): Values {
  const { process, filament } = file.presets[preset]!;
  return { ...file.process[process], ...file.filament[filament], ...file.machine[preset] };
}

/**
 * The settings of a project for this printer, with the process and the filament its maker starts it with. `nozzle` is
 * the one that prints, from 1, and null on a printer without a choice.
 *
 * The slicers find a preset by its name and take the values of the file where they do not have it, so every value is
 * written. Where they have it, their window takes only those that are named as changed. The rules are those of BamDude's services/assembly/settings.py.
 */
export function projectSettings(file: MakerFile, preset: string, nozzle: number | null): Settings {
  const { process, filament, bedType, changed = [] } = file.presets[preset]!;
  const { filament_id: filamentId, ...values } = presetValues(file, preset);
  const variants = file.filament[filament]?.filament_extruder_variant;
  return {
    // the slicers' own word for no such area; a project without the setting is one of another bed to OrcaSlicer
    bed_exclude_area: ['0x0'],
    ...values,
    name: 'project_settings',
    from: 'project',
    version: PROJECT_VERSION,
    print_settings_id: process,
    printer_settings_id: preset,
    filament_settings_id: [filament],
    filament_ids: [filamentId ?? ''],
    filament_colour: [[values.default_filament_colour ?? []].flat().find((colour) => colour.trim()) ?? '#FFFFFF'],
    inherits_group: ['', '', ''],
    // of the process, the filament and the printer
    different_settings_to_system: ['', '', changed.join(';')],
    filament_self_index: Array.from({ length: Array.isArray(variants) && variants.length ? variants.length : 1 }, () => '1'),
    curr_bed_type: bedType,
    // without them the slicer picks the nozzle itself, maybe the one that does not reach these places
    ...(nozzle !== null && { filament_map: [String(nozzle)], filament_map_mode: 'Manual' }),
  };
}
