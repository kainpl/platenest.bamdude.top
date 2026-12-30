import { useEffect, useMemo, useState } from 'react';
import { withSize } from '../engine/custom.ts';
import type { MakerFile, PrinterIndex } from '../engine/printers.ts';
import { nozzlesOf, zoneOf } from '../engine/zone.ts';
import { choiceOf, FIRST, FIRST_INDEX, parseSize, remember, remembered, type Remembered, storageOfPage, typedOf } from './form.ts';
import { useJson } from './useJson.ts';

/** The printer and the options: the first form, over it what this browser kept, over that what was changed. */
export function useForm() {
  const index = useJson<PrinterIndex>('index.json');
  const [changes, setChanges] = useState<Partial<Remembered>>({});
  const kept = useMemo(() => (index.value ? remembered(storageOfPage(), index.value) : FIRST), [index.value]);
  const { makers } = index.value ?? FIRST_INDEX;
  const form = useMemo(() => {
    const all = { ...kept, ...changes };
    // the list may be loading again, or be a new one that no longer has the printer
    return choiceOf({ makers }, all.preset) ? all : { ...all, preset: kept.preset };
  }, [kept, changes, makers]);
  const hasChanged = index.value !== null && Object.keys(changes).length > 0;
  useEffect(() => {
    if (hasChanged) remember(storageOfPage(), form);
  }, [hasChanged, form]);

  const choice = choiceOf({ makers }, form.preset)!;
  const loaded = useJson<MakerFile>(choice.maker.file);
  const own = loaded.value?.machine[form.preset] ?? null;
  // a list and a file of two releases: the printer is not in its maker's file
  const isUnknown = loaded.value !== null && own === null;

  const typed = choice.maker.custom ? form.size : null;
  const file = useMemo(() => {
    if (!loaded.value || !own || !typed) return loaded.value;
    const size = parseSize(typed);
    return size && withSize(loaded.value, form.preset, size);
  }, [loaded.value, own, typed, form.preset]);
  const machine = file?.machine[form.preset] ?? null;
  return {
    form,
    change: (values: Partial<Remembered>) => setChanges((all) => ({ ...all, ...values })),
    makers,
    choice,
    /** null while it loads, and while the size of the bed is no size. */
    file,
    machine,
    size: choice.maker.custom && own ? (typed ?? typedOf(zoneOf(own, null))) : null,
    nozzle: machine && nozzlesOf(machine) > 1 ? form.nozzle : null,
    hasFailed: index.hasFailed || loaded.hasFailed || isUnknown,
    retry() {
      if (index.hasFailed || isUnknown) index.retry();
      if (loaded.hasFailed || isUnknown) loaded.retry();
    },
  };
}
