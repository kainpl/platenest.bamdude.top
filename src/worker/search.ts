import { layouts, refusals, UnsafeLayout } from '../engine/plan.ts';
import type { LayoutMessage, LayoutRequest } from './layout.ts';

/** What the layout worker does with a job: one message for the refusals, one for every better layout, one at the end. */
export function answerLayout({ job, module }: LayoutRequest, say: (message: LayoutMessage) => void) {
  const refused = refusals(job);
  say({ kind: 'refused', refused });
  let any = false;
  try {
    for (const found of layouts(job, refused, module, () => performance.now())) {
      if (!found) continue;
      any = true;
      say({ kind: 'found', found });
    }
  } catch (error) {
    if (!(error instanceof UnsafeLayout)) throw error;
    return say({ kind: 'end', status: 'unsafe' });
  }
  say({ kind: 'end', status: any ? 'done' : 'nothing' });
}
