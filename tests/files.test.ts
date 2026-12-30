import { type Mesh, openProject, outlineOf } from 'platenest';
import { afterEach, expect, test, vi } from 'vitest';
import { projectSettings } from '../src/engine/settings.ts';
import { createDesk } from '../src/worker/desk.ts';
import { openFiles } from '../src/worker/files.ts';
import { makerFile } from './makers.ts';
import { binary, bracket, lid, meshOf, text } from './shapes.ts';

/** A worker that runs the real code here, and dies on a file called crash.stl. */
class LocalWorker {
  static all: LocalWorker[] = [];
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  dead = false;
  readonly messages: { kind: string }[] = [];
  readonly #desk = createDesk((answer) => {
    if (!this.dead) this.onmessage?.({ data: structuredClone(answer) } as MessageEvent);
  });

  constructor() {
    LocalWorker.all.push(this);
  }

  postMessage(message: Parameters<ReturnType<typeof createDesk>>[0]) {
    this.messages.push(message);
    if (message.kind === 'read' && message.file.name === 'crash.stl') setTimeout(() => !this.dead && this.onerror?.());
    else this.#desk(message);
  }

  terminate() {
    this.dead = true;
  }
}
const open = () => openFiles(() => new LocalWorker() as unknown as Worker);
const file = (name: string, bytes: Uint8Array) => new File([bytes as Uint8Array<ArrayBuffer>], name);

afterEach(() => {
  LocalWorker.all.length = 0;
});

test('a part is read, and turned from how it was drawn', async () => {
  const files = open();
  const part = await files.read('1', file('bracket.stl', binary(bracket())));
  expect(part).toEqual({ size: [60, 50, 10], height: 10, outline: outlineOf(meshOf(bracket())) });
  expect(await files.turn('1', 'x+90')).toMatchObject({ size: [60, 10, 50], height: 50 });
  expect(await files.turn('1', 'y+90')).toMatchObject({ size: [10, 50, 60] });
  expect(await files.turn('1', 'as_is')).toEqual(part);
});

test('a bad file says why, and the others stay', async () => {
  const files = open();
  await files.read('1', file('lid.stl', binary(lid())));
  await expect(files.read('2', file('page.stl', text('<html></html>')))).rejects.toMatchObject({ code: 'not_stl' });
  const large = file('large.stl', binary(lid()));
  vi.spyOn(large, 'size', 'get').mockReturnValue(100 * 1024 * 1024 + 1);
  await expect(files.read('3', large)).rejects.toMatchObject({ code: 'too_large' });
  expect(await files.turn('1', 'as_is')).toMatchObject({ size: [40, 25, 5] });
  expect(LocalWorker.all).toHaveLength(1);
});

test('the project holds the parts as they were turned', async () => {
  const files = open();
  await files.read('a', file('bracket.stl', binary(bracket())));
  await files.read('b', file('lid.stl', binary(lid())));
  await files.turn('b', 'x+90');
  const settings = projectSettings(makerFile('bambu-lab.json'), 'Bambu Lab P1S 0.4 nozzle', null);
  const bytes = await files.save([{ id: 'b', name: 'lid' }], settings, [[{ item: 0, x: 50, y: 50, angle: 0 }]]);
  const [part] = openProject(bytes).plates[0]!.parts;
  const heights = Array.from((part!.mesh as Mesh).vertices).filter((_, i) => i % 3 === 2);
  expect([part!.name, Math.max(...heights)]).toEqual(['lid', 25]);
});

test('after a crash the other parts are read again', async () => {
  const files = open();
  await files.read('1', file('bracket.stl', binary(bracket())));
  await files.turn('1', 'x180');
  await files.read('2', file('lid.stl', binary(lid())));
  const crashing = files.read('3', file('crash.stl', binary(lid())));
  const waiting = files.read('4', file('lid.stl', binary(lid(7))));
  await expect(crashing).rejects.toThrow('crashed');
  expect(await waiting).toMatchObject({ height: 7 });
  expect(await files.turn('1', 'y+90')).toMatchObject({ size: [10, 50, 60] });
  const settings = projectSettings(makerFile('bambu-lab.json'), 'Bambu Lab P1S 0.4 nozzle', null);
  await files.save([{ id: '2', name: 'lid' }], settings, [[{ item: 0, x: 50, y: 50, angle: 0 }]]);
  expect(LocalWorker.all).toHaveLength(2);
  expect(LocalWorker.all[0]!.dead).toBe(true);
});

test('a part that kills the worker when it is read again is not forgotten', async () => {
  const files = open();
  await files.read('1', file('bracket.stl', binary(bracket())));
  const heavy = file('heavy.stl', binary(lid()));
  await files.read('2', heavy);
  await expect(files.read('3', file('crash.stl', binary(lid())))).rejects.toThrow('crashed');
  const settings = projectSettings(makerFile('bambu-lab.json'), 'Bambu Lab P1S 0.4 nozzle', null);
  const save = () => files.save([{ id: '1', name: 'bracket' }, { id: '2', name: 'lid' }], settings, [[{ item: 1, x: 50, y: 50, angle: 0 }]]);
  // this time there is no memory left for it
  const name = vi.spyOn(heavy, 'name', 'get').mockReturnValue('crash.stl');
  const saving = save();
  const turning = files.turn('1', 'x180');
  await expect(saving).rejects.toThrow('crashed');
  expect(await turning).toMatchObject({ height: 10 });
  name.mockRestore();
  expect((await save()).length).toBeGreaterThan(1000);
});

test('a part that was dropped is not read again', async () => {
  const files = open();
  await files.read('1', file('bracket.stl', binary(bracket())));
  files.drop('1');
  await expect(files.read('3', file('crash.stl', binary(lid())))).rejects.toThrow('crashed');
  await files.read('2', file('lid.stl', binary(lid())));
  expect(LocalWorker.all[1]!.messages).toHaveLength(1);
});
