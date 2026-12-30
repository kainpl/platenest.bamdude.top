/** The files of `public/printers/`, made by `scripts/printers.mjs` from the profiles of the two slicers. */

/** The settings of one preset, as the slicer writes them. */
export type Values = Readonly<Record<string, string | readonly string[]>>;

/** `preset` is the slicer's own name of a printer with its nozzle, `label` what tells it from the model's others. */
export interface PrinterPreset {
  preset: string;
  label: string;
}

export interface Model {
  name: string;
  /** OrcaSlicer does not have this printer. */
  studioOnly?: true;
  printers: PrinterPreset[];
}

export interface Maker {
  name: string;
  /** Where its presets are, next to the index. */
  file: string;
  slicer: 'bambu' | 'orca';
  /** Not a maker: the slicer's own printers for a machine that nobody made a preset for. */
  custom?: true;
  models: Model[];
}

export interface PrinterIndex {
  /** The slicers' versions the presets were taken from. */
  sources: { bambuStudio: string; orcaSlicer: string };
  makers: Maker[];
}

export interface MakerFile {
  /**
   * By the name of the printer preset: the process, the filament and the plate its maker starts it with. `changed` are
   * the settings of the printer that are not what the preset says.
   */
  presets: Record<string, { process: string; filament: string; bedType: string; changed?: readonly string[] }>;
  machine: Record<string, Values>;
  process: Record<string, Values>;
  filament: Record<string, Values>;
}
