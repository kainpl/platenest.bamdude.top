import { MAX_COPIES } from '../engine/plan.ts';
import type { Maker, Model, PrinterIndex, PrinterPreset } from '../engine/printers.ts';

/** What the page keeps in this browser. Parts are never kept. */
export interface Remembered {
  preset: string;
  /** From 1, the left one first. Counts only where the nozzles reach differently. */
  nozzle: number;
  /** As it was typed. */
  spacing: string;
  turn: 0 | 90 | 180;
  straighten: boolean;
}

export const FIRST: Remembered = { preset: 'Bambu Lab P1S 0.4 nozzle', nozzle: 1, spacing: '2', turn: 90, straighten: true };

/** The piece of the list that the page shows until the whole one is there. */
export const FIRST_INDEX: Pick<PrinterIndex, 'makers'> = {
  makers: [
    {
      name: 'Bambu Lab',
      file: 'bambu-lab.json',
      slicer: 'bambu',
      models: [{ name: 'Bambu Lab P1S', printers: [{ preset: FIRST.preset, label: '0.4' }] }],
    },
  ],
};

export const MAX_SPACING = 50;
const KEY = 'platenest:form';

export interface Choice {
  maker: Maker;
  model: Model;
  printer: PrinterPreset;
}

export function choiceOf({ makers }: Pick<PrinterIndex, 'makers'>, preset: string): Choice | null {
  for (const maker of makers) {
    for (const model of maker.models) {
      const printer = model.printers.find((other) => other.preset === preset);
      if (printer) return { maker, model, printer };
    }
  }
  return null;
}

/** Millimetres, written with a comma or a point. */
export function parseSpacing(text: string): number | null {
  const number = /^\d+([.,]\d*)?$/.test(text.trim()) ? Number(text.trim().replace(',', '.')) : NaN;
  return number <= MAX_SPACING ? number : null;
}

export function parseCount(text: string): number | null {
  const number = /^\d+$/.test(text.trim()) ? Number(text) : NaN;
  return number >= 1 && number <= MAX_COPIES ? number : null;
}

/** null where the browser does not let the page keep anything. */
export function storageOfPage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** What was kept, field by field: one that is no longer good is replaced by the first one. */
export function remembered(storage: Storage | null, index: Pick<PrinterIndex, 'makers'>): Remembered {
  let kept: unknown = null;
  try {
    kept = JSON.parse(storage?.getItem(KEY) ?? 'null');
  } catch {
    // no storage or not ours: the first form
  }
  const { preset, nozzle, spacing, turn, straighten } = (typeof kept === 'object' && kept !== null ? kept : {}) as Record<string, unknown>;
  return {
    preset: typeof preset === 'string' && choiceOf(index, preset) ? preset : FIRST.preset,
    nozzle: nozzle === 1 || nozzle === 2 ? nozzle : FIRST.nozzle,
    spacing: typeof spacing === 'string' && parseSpacing(spacing) !== null ? spacing : FIRST.spacing,
    turn: turn === 0 || turn === 90 || turn === 180 ? turn : FIRST.turn,
    straighten: typeof straighten === 'boolean' ? straighten : FIRST.straighten,
  };
}

export function remember(storage: Storage | null, form: Remembered) {
  try {
    storage?.setItem(KEY, JSON.stringify(form));
  } catch {
    // the page works without it
  }
}
