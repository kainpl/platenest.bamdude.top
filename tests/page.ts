import { existsSync, readFileSync } from 'node:fs';
import { vi } from 'vitest';
import { createDesk } from '../src/worker/desk.ts';
import type { LayoutRequest } from '../src/worker/layout.ts';
import { answerLayout } from '../src/worker/search.ts';
import type { Triangle } from './shapes.ts';
import { binary } from './shapes.ts';

/** Runs what the two workers do, on this thread. */
class PageWorker {
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  #isOver = false;
  readonly #work: (data: never) => void;

  constructor(url: URL | string) {
    const say = (data: unknown) => {
      if (!this.#isOver) this.onmessage?.({ data: structuredClone(data) } as MessageEvent);
    };
    if (String(url).includes('files.worker')) this.#work = createDesk(say) as (data: never) => void;
    else this.#work = (request: LayoutRequest) => answerLayout(request, say);
  }
  postMessage(data: unknown) {
    setTimeout(() => !this.#isOver && this.#work(data as never));
  }
  terminate() {
    this.#isOver = true;
  }
}

/** Gives the page its workers and the real printer files. `missing` names the files that do not load now, `renamed` others that come instead,
 * `change` makes another list of printers. */
export function stubPage(missing = new Set<string>(), renamed = new Map<string, string>(), change = (index: string) => index) {
  vi.stubGlobal('Worker', PageWorker);
  vi.stubGlobal('fetch', async (address: string | URL) => {
    const name = String(address).split('/printers/')[1];
    const path = `public/printers/${renamed.get(name ?? '') ?? name}`;
    if (!name || missing.has(name) || !existsSync(path)) return new Response('', { status: 404 });
    const text = readFileSync(path, 'utf8');
    return new Response(name === 'index.json' ? change(text) : text);
  });
  return { missing, renamed };
}

export function stlFile(name: string, triangles: Triangle[]): File {
  const bytes = binary(triangles);
  const file = new File([bytes as Uint8Array<ArrayBuffer>], name);
  // jsdom's File cannot give its bytes back
  return Object.assign(file, { arrayBuffer: async () => bytes.slice().buffer });
}
