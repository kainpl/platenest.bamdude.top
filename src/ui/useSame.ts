import { useState } from 'react';

/** The list of the last time while it holds the same things, so that what is made from it is not made again. */
export function useSame<T>(list: readonly T[]): readonly T[] {
  const [kept, keep] = useState(list);
  if (kept.length === list.length && kept.every((one, i) => one === list[i])) return kept;
  keep(list);
  return list;
}
