import { useEffect, useMemo, useState } from 'react';
import type { MakerFile, PrinterIndex } from '../engine/printers.ts';
import { nozzlesOf } from '../engine/zone.ts';
import { choiceOf, FIRST, FIRST_INDEX, remember, remembered, type Remembered, storageOfPage } from './form.ts';
import { useJson } from './useJson.ts';

/** The printer and the options: the first form, over it what this browser kept, over that what was changed. */
export function useForm() {
  const index = useJson<PrinterIndex>('index.json');
  const [changes, setChanges] = useState<Partial<Remembered>>({});
  const kept = useMemo(() => (index.value ? remembered(storageOfPage(), index.value) : FIRST), [index.value]);
  const form = useMemo(() => ({ ...kept, ...changes }), [kept, changes]);
  const hasChanged = index.value !== null && Object.keys(changes).length > 0;
  useEffect(() => {
    if (hasChanged) remember(storageOfPage(), form);
  }, [hasChanged, form]);

  const { makers } = index.value ?? FIRST_INDEX;
  const choice = choiceOf({ makers }, form.preset)!;
  const file = useJson<MakerFile>(choice.maker.file);
  const machine = file.value?.machine[form.preset] ?? null;
  // a list and a file of two releases: the printer is not in its maker's file
  const isUnknown = file.value !== null && machine === null;
  return {
    form,
    change: (values: Partial<Remembered>) => setChanges((all) => ({ ...all, ...values })),
    makers,
    choice,
    file: file.value,
    machine,
    nozzle: machine && nozzlesOf(machine) > 1 ? form.nozzle : null,
    hasFailed: index.hasFailed || file.hasFailed || isUnknown,
    retry() {
      if (index.hasFailed || isUnknown) index.retry();
      if (file.hasFailed || isUnknown) file.retry();
    },
  };
}
