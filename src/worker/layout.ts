import type { Refusal } from 'platenest';
import sparrowUrl from 'platenest/sparrow.wasm?url';
import type { Found, Job } from '../engine/plan.ts';

export interface LayoutRequest {
  job: Job;
  module: WebAssembly.Module | null;
}

export type LayoutMessage =
  | { kind: 'refused'; refused: (Refusal | null)[] }
  | { kind: 'found'; found: Found }
  | { kind: 'end'; status: 'done' | 'nothing' | 'unsafe' };

let sparrow: Promise<WebAssembly.Module | null> | undefined;

/** Compiled from bytes, because then it does not matter how the server calls the type of the file. */
async function loadSparrow(): Promise<WebAssembly.Module | null> {
  try {
    const response = await fetch(sparrowUrl);
    if (!response.ok) throw new Error(`${response.status}`);
    return await WebAssembly.compile(await response.arrayBuffer());
  } catch {
    sparrow = undefined; // the search does without it, and the next one asks again
    return null;
  }
}

const start = () => new Worker(new URL('./layout.worker.ts', import.meta.url), { type: 'module' });

/** Runs a search until it ends or the function that is returned stops it. A search does not listen, so it is killed. */
export function startLayout(job: Job, onMessage: (message: LayoutMessage) => void, onCrash: () => void, makeWorker: () => Worker = start): () => void {
  const worker = makeWorker();
  let isOver = false;
  const stop = () => {
    isOver = true;
    worker.terminate();
  };
  worker.onmessage = ({ data }: MessageEvent<LayoutMessage>) => {
    if (isOver) return;
    if (data.kind === 'end') stop();
    onMessage(data);
  };
  worker.onerror = () => {
    if (isOver) return;
    stop();
    onCrash();
  };
  const { mode, parts, bed, edge, spacing, turn, straighten } = job;
  const post = (module: WebAssembly.Module | null) => {
    if (!isOver) worker.postMessage({ job: { mode, parts, bed, edge, spacing, turn, straighten }, module } satisfies LayoutRequest);
  };
  // Sparrow works on a plain rectangle only
  if (bed.allowed?.length || bed.excluded?.length) post(null);
  else void (sparrow ??= loadSparrow()).then(post);
  return stop;
}
