// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Found, Job } from '../src/engine/plan.ts';
import { useLayout } from '../src/ui/useLayout.ts';

class FakeWorker {
  static all: FakeWorker[] = [];
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  terminated = false;
  posted: unknown[] = [];

  constructor() {
    FakeWorker.all.push(this);
  }
  postMessage(message: unknown) {
    this.posted.push(message);
  }
  terminate() {
    this.terminated = true;
  }
  say(data: unknown) {
    act(() => this.onmessage?.({ data } as MessageEvent));
  }
}
const makeWorker = () => new FakeWorker() as unknown as Worker;
const job = (spacing: number): Job & { note: string } => ({
  mode: 'fill',
  parts: [],
  // a bed with a free area takes no Sparrow, so nothing is fetched here
  bed: { width: 100, depth: 100, excluded: [[[0, 0], [5, 0], [5, 5]]] },
  spacing,
  edge: 3,
  turn: 90,
  straighten: true,
  note: 'for the one who asked',
});
const found = (copies: number): Found => ({ plates: [Array.from({ length: copies }, (_, x) => ({ item: 0, x, y: 0, angle: 0 }))], copies });
const start = () => act(() => vi.advanceTimersByTimeAsync(300));
const open = (first: ReturnType<typeof job> | null) => renderHook(({ value }) => useLayout(value, makeWorker), { initialProps: { value: first } });

beforeEach(() => {
  vi.useFakeTimers();
  FakeWorker.all.length = 0;
});
afterEach(() => {
  vi.useRealTimers();
});

test('without a job nothing runs', async () => {
  const { result } = open(null);
  await start();
  expect(result.current).toMatchObject({ status: 'idle', found: null, job: null });
  expect(FakeWorker.all).toHaveLength(0);
});

test('layouts come one after another until the search ends', async () => {
  const { result } = open(job(2));
  expect(result.current.status).toBe('working');
  await start();
  const [worker] = FakeWorker.all;
  expect(worker!.posted).toEqual([{ job: expect.objectContaining({ spacing: 2, edge: 3 }), module: null }]);
  worker!.say({ kind: 'refused', refused: [null, 'too_tall'] });
  worker!.say({ kind: 'found', found: found(3) });
  worker!.say({ kind: 'found', found: found(4) });
  expect(result.current).toMatchObject({ status: 'working', found: { copies: 4 }, refused: [null, 'too_tall'] });
  worker!.say({ kind: 'end', status: 'done' });
  expect(result.current).toMatchObject({ status: 'done', found: { copies: 4 } });
  expect(worker!.terminated).toBe(true);
});

test('a new job drops the old layout at once', async () => {
  const [a, b] = [job(2), job(3)];
  const { result, rerender } = open(a);
  await start();
  const [first] = FakeWorker.all;
  first!.say({ kind: 'found', found: found(3) });
  expect(result.current.job).toBe(a);

  rerender({ value: b });
  expect(result.current).toMatchObject({ status: 'working', found: null, refused: [] });
  expect(result.current.job).toBe(b);
  expect(first!.terminated).toBe(true);
  first!.say({ kind: 'found', found: found(9) });
  expect(result.current.found).toBeNull();
  await start();
  expect(FakeWorker.all).toHaveLength(2);
});

test('"enough" keeps the best layout and stops the worker', async () => {
  const { result } = open(job(2));
  await start();
  const [worker] = FakeWorker.all;
  worker!.say({ kind: 'found', found: found(5) });
  act(() => result.current.enough());
  expect(result.current).toMatchObject({ status: 'done', found: { copies: 5 } });
  expect(worker!.terminated).toBe(true);
  worker!.say({ kind: 'end', status: 'nothing' });
  expect(result.current.status).toBe('done');
});

test('"enough" before the first layout changes nothing', async () => {
  const { result } = open(job(2));
  await start();
  act(() => result.current.enough());
  expect(FakeWorker.all[0]!.terminated).toBe(false);
  FakeWorker.all[0]!.say({ kind: 'found', found: found(1) });
  expect(result.current).toMatchObject({ status: 'working', found: { copies: 1 } });
});

test('changes that come together start one search', async () => {
  const { rerender } = open(job(1));
  await act(() => vi.advanceTimersByTimeAsync(100));
  rerender({ value: job(2) });
  await act(() => vi.advanceTimersByTimeAsync(100));
  rerender({ value: job(3) });
  await start();
  expect(FakeWorker.all.map(({ posted }) => posted)).toEqual([[{ job: expect.objectContaining({ spacing: 3 }), module: null }]]);
});

test('a crash is a state, and the next job works', async () => {
  const { result, rerender } = open(job(1));
  await start();
  act(() => FakeWorker.all[0]!.onerror?.());
  expect(result.current.status).toBe('crashed');
  rerender({ value: job(2) });
  expect(result.current.status).toBe('working');
  await start();
  expect(FakeWorker.all).toHaveLength(2);
});

test('a crash after a layout leaves that layout', async () => {
  const { result } = open(job(1));
  await start();
  FakeWorker.all[0]!.say({ kind: 'found', found: found(5) });
  act(() => FakeWorker.all[0]!.onerror?.());
  expect(result.current).toMatchObject({ status: 'done', found: { copies: 5 } });
});

test('a layout that is not safe is taken back', async () => {
  const { result } = open(job(1));
  await start();
  FakeWorker.all[0]!.say({ kind: 'end', status: 'unsafe' });
  expect(result.current).toMatchObject({ status: 'unsafe', found: null });
});

test('leaving the page stops the worker', async () => {
  const { unmount } = open(job(1));
  await start();
  unmount();
  expect(FakeWorker.all[0]!.terminated).toBe(true);
});
