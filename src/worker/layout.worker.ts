import { layouts, refusals, UnsafeLayout } from '../engine/plan.ts';
import type { LayoutMessage, LayoutRequest } from './layout.ts';

const say = (message: LayoutMessage) => self.postMessage(message);

self.onmessage = ({ data: { job, module } }: MessageEvent<LayoutRequest>) => {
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
};
