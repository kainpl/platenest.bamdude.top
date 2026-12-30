import type { Placement, Settings } from 'platenest';
import type { Orientation } from '../engine/orient.ts';
import { StlError } from '../engine/stl.ts';
import type { Answer, ReadPart, Request } from './desk.ts';

export type { ReadPart } from './desk.ts';

export interface Files {
  /** Rejects with an `StlError`, or with `Error('crashed')`. */
  read(id: string, file: File): Promise<ReadPart>;
  turn(id: string, orientation: Orientation): Promise<ReadPart>;
  drop(id: string): void;
  /** A project with these parts; `item` of a placement counts them. */
  save(parts: { id: string; name: string }[], settings: Settings, plates: Placement[][]): Promise<Uint8Array>;
}

type Open = Request extends infer R ? (R extends Request ? Omit<R, 'number'> : never) : never;
interface Waiting {
  request: Open;
  /** Read again for another request, and nobody waits for it. */
  isAgain: boolean;
  resolve(value: never): void;
  reject(error: Error): void;
}

/** The parts a request cannot do without. */
const neededBy = (request: Open): string[] => (request.kind === 'save' ? request.parts.map(({ id }) => id) : request.kind === 'turn' ? [request.id] : []);

const start = () => new Worker(new URL('./files.worker.ts', import.meta.url), { type: 'module' });

/** The parts, in a worker of their own. When it dies, the next one reads the files that did not kill it again. */
export function openFiles(makeWorker: () => Worker = start): Files {
  const known = new Map<string, { file: File; orientation: Orientation }>();
  const waiting = new Map<number, Waiting>();
  let worker: Worker | null = null;
  let loaded = new Set<string>();
  let count = 0;

  function crash() {
    worker?.terminate();
    worker = null;
    loaded = new Set();
    // requests are answered in order, so the first one was being worked on
    const [first, ...others] = [...waiting.values()];
    waiting.clear();
    const killer = first?.request.kind === 'read' ? first.request.id : null;
    // a part that was read before may be read another time; it is what needs it now that fails, or this would not end
    if (killer !== null && !first!.isAgain) known.delete(killer);
    first?.reject(new Error('crashed'));
    for (const { request, isAgain, resolve, reject } of others) {
      if (isAgain) continue; // who needs it asks for it
      if (killer !== null && neededBy(request).includes(killer)) reject(new Error('crashed'));
      else send(request, resolve, reject);
    }
  }

  function post(request: Open, resolve: Waiting['resolve'], reject: Waiting['reject'], isAgain = false) {
    if (!worker) {
      const made = makeWorker();
      made.onmessage = ({ data }: MessageEvent<Answer>) => {
        const asked = waiting.get(data.number);
        if (worker !== made || !asked) return;
        if ('fault' in data && data.fault === 'crashed') return crash();
        waiting.delete(data.number);
        if (!('fault' in data)) return asked.resolve(data.value as never);
        if (asked.request.kind === 'read') {
          if (asked.isAgain) loaded.delete(asked.request.id);
          else known.delete(asked.request.id);
        }
        asked.reject(new StlError(data.fault as StlError['code']));
      };
      made.onerror = () => worker === made && crash();
      worker = made;
    }
    const number = ++count;
    waiting.set(number, { request, isAgain, resolve, reject });
    worker.postMessage({ ...request, number });
  }

  function send(request: Open, resolve: Waiting['resolve'], reject: Waiting['reject']) {
    for (const id of neededBy(request)) {
      const part = known.get(id);
      if (loaded.has(id) || !part) continue;
      loaded.add(id);
      post({ kind: 'read', id, ...part }, () => {}, () => {}, true);
    }
    if (request.kind === 'read') loaded.add(request.id);
    post(request, resolve, reject);
  }
  const ask = <T>(request: Open) => new Promise<T>((resolve, reject) => send(request, resolve, reject));

  return {
    read(id, file) {
      known.set(id, { file, orientation: 'as_is' });
      return ask({ kind: 'read', id, file, orientation: 'as_is' });
    },
    turn(id, orientation) {
      known.set(id, { ...known.get(id)!, orientation });
      return ask({ kind: 'turn', id, orientation });
    },
    drop(id) {
      known.delete(id);
      if (loaded.delete(id)) void ask({ kind: 'drop', id });
    },
    save: (parts, settings, plates) => ask({ kind: 'save', parts, settings, plates }),
  };
}
