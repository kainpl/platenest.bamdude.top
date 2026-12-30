import { useCallback, useEffect, useState } from 'react';

const FAILED = 'failed';

/** A file of `public/printers/`; those that were loaded are kept. */
export function useJson<T extends object>(name: string): { value: T | null; hasFailed: boolean; retry(): void } {
  const [files, setFiles] = useState<Record<string, T | typeof FAILED>>({});
  const file = files[name];

  useEffect(() => {
    if (file !== undefined) return;
    let isOver = false;
    const keep = (value: T | typeof FAILED) => {
      if (!isOver) setFiles((all) => ({ ...all, [name]: value }));
    };
    fetch(`/printers/${name}`)
      .then((response) => {
        if (!response.ok) throw new Error(`${response.status}`);
        return response.json() as Promise<T>;
      })
      .then(keep, () => keep(FAILED));
    return () => {
      isOver = true;
    };
  }, [name, file]);

  const retry = useCallback(() => setFiles((all) => Object.fromEntries(Object.entries(all).filter(([other]) => other !== name))), [name]);
  return { value: file === undefined || file === FAILED ? null : file, hasFailed: file === FAILED, retry };
}
