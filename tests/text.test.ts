import { expect, test } from 'vitest';
import { localeOf, texts } from '../src/text/index.ts';

/** Every string of a dictionary, those that a function builds included. */
function* strings(value: unknown): Generator<string> {
  if (typeof value === 'string') yield value;
  else if (typeof value === 'function') for (const n of [0, 1, 2, 5, 21]) yield* strings(value(n, n, n));
  else if (value && typeof value === 'object') for (const inner of Object.values(value)) yield* strings(inner);
}

test('locale comes from the path', () => {
  expect(['/', '/uk', '/uk/', '/ukulele'].map(localeOf)).toEqual(['en', 'uk', 'uk', 'en']);
});

test.each(['en', 'uk'] as const)('no text in %s uses the em dash', (locale) => {
  const all = [...strings(texts[locale])];
  expect(all.length).toBeGreaterThan(0);
  expect(all.filter((text) => text.includes('—'))).toEqual([]);
});
