import type { MakerFile } from './printers.ts';

/** Of a bed, and how high the printer prints, in mm. */
export interface Size {
  width: number;
  depth: number;
  height: number;
}

/**
 * The file of the custom printers with another bed for one of them: a rectangle that begins at the zero point, like the
 * one its preset has. `preset` has to be in the file.
 */
export function withSize(file: MakerFile, preset: string, { width, depth, height }: Size): MakerFile {
  const size = {
    printable_area: [[0, 0], [width, 0], [width, depth], [0, depth]].map(([x, y]) => `${x}x${y}`),
    printable_height: String(height),
  };
  return {
    ...file,
    presets: { ...file.presets, [preset]: { ...file.presets[preset]!, changed: Object.keys(size) } },
    machine: { ...file.machine, [preset]: { ...file.machine[preset], ...size } },
  };
}
