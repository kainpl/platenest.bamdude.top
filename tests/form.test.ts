import { expect, test } from 'vitest';
import { choiceOf, FIRST, FIRST_INDEX, parseCount, parseSize, parseSpacing, remember, remembered } from '../src/ui/form.ts';
import { index } from './makers.ts';

const storageWith = (text: string | null) => ({ getItem: () => text }) as unknown as Storage;

test('spacing', () => {
  expect(['1,5', '1.5', ' 2 ', '0', '50', '', 'abc', '-1', '51', '1e1', '1,5,2'].map(parseSpacing)).toEqual([1.5, 1.5, 2, 0, 50, null, null, null, null, null, null]);
});

test('counts', () => {
  expect(['1', ' 60 ', '1000', '0', '1001', '1.5', '', 'x'].map(parseCount)).toEqual([1, 60, 1000, null, null, null, null, null]);
});

test('the size of a bed', () => {
  expect(parseSize({ width: '300', depth: ' 310,5 ', height: '50' })).toEqual({ width: 300, depth: 310.5, height: 50 });
  for (const side of ['', '49', '2001', '-300', '300x300', 'abc']) expect(parseSize({ width: '300', depth: side, height: '400' }), side).toBeNull();
});

test('what was chosen comes back', () => {
  let text = '';
  const storage = { getItem: () => text, setItem: (_: string, value: string) => (text = value) } as unknown as Storage;
  const form = { preset: 'Bambu Lab H2D 0.4 nozzle', nozzle: 2, size: { width: '300', depth: '310,5', height: '400' }, spacing: '1,5', turn: 180, straighten: false } as const;
  remember(storage, form);
  expect(remembered(storage, index)).toEqual(form);
});

test.each([null, '{broken', 'null', '[]', '5'])('%s opens with the first form', (text) => {
  expect(remembered(storageWith(text), index)).toEqual(FIRST);
});

test.each([
  ['{"preset":"Gone 0.4","spacing":"5"}', { spacing: '5' }],
  ['{"spacing":5,"turn":0}', { turn: 0 }],
  ['{"spacing":"abc","nozzle":2}', { nozzle: 2 }],
  ['{"turn":45,"straighten":false}', { straighten: false }],
  ['{"nozzle":7,"straighten":"yes","preset":"Bambu Lab A1 0.4 nozzle"}', { preset: 'Bambu Lab A1 0.4 nozzle' }],
  ['{"size":{"width":"300","depth":"9","height":"300"},"turn":0}', { turn: 0 }],
  ['{"size":{"width":300,"depth":"300","height":"300"},"turn":0}', { turn: 0 }],
  ['{"size":{"width":"300"},"turn":0}', { turn: 0 }],
  ['{"size":"300","turn":0}', { turn: 0 }],
])('%s: a bad field alone falls back', (text, good) => {
  expect(remembered(storageWith(text), index)).toEqual({ ...FIRST, ...good });
});

test('storage that throws opens with the first form', () => {
  const broken = {
    getItem: () => {
      throw new Error('denied');
    },
    setItem: () => {
      throw new Error('full');
    },
  } as unknown as Storage;
  expect(remembered(broken, index)).toEqual(FIRST);
  expect(remembered(null, index)).toEqual(FIRST);
  expect(() => remember(broken, FIRST)).not.toThrow();
  expect(() => remember(null, FIRST)).not.toThrow();
});

test('the printer that the finished page shows is in the list just so', () => {
  const { maker, model, printer } = choiceOf(index, FIRST.preset)!;
  expect(FIRST_INDEX.makers).toEqual([{ ...maker, models: [{ ...model, printers: [printer] }] }]);
});
