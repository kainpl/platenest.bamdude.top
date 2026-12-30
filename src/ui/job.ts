import type { Job } from '../engine/plan.ts';
import type { MakerFile } from '../engine/printers.ts';

/** A job with everything its file is made of, so that the file always belongs to the layout on the screen. */
export interface PageJob extends Job {
  /** In the order of `parts`; the name is that of the part in the project. */
  files: { id: string; name: string }[];
  printer: { file: MakerFile; preset: string; nozzle: number | null; studioOnly: boolean; custom: boolean };
}
