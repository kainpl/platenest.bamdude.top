import type { Refusal } from 'platenest';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Found, Job } from '../engine/plan.ts';
import { startLayout } from '../worker/layout.ts';

export interface LayoutState<J extends Job = Job> {
  status: 'idle' | 'working' | 'done' | 'nothing' | 'unsafe' | 'crashed';
  /** For every part of the job; empty until the search says it. */
  refused: (Refusal | null)[];
  found: Found | null;
  /** What `found` was laid out for. */
  job: J | null;
  /** Ends the search and keeps what it found. */
  enough(): void;
}

/** Changes come in groups: a number is typed digit by digit. */
const PAUSE_MS = 300;

/** Searches a layout for the job, from the beginning whenever it is another one. Pass the same object for the same job. */
export function useLayout<J extends Job>(job: J | null, makeWorker?: () => Worker): LayoutState<J> {
  type Progress = Omit<LayoutState<J>, 'enough'>;
  const fresh: Progress = { status: job ? 'working' : 'idle', refused: [], found: null, job };
  const [progress, setProgress] = useState<Progress>(fresh);
  const stop = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!job) return;
    /** Changes the progress of this job; that of another one is over. */
    const update = (change: (now: Progress) => Partial<Progress>) =>
      setProgress((last) => {
        const now: Progress = last.job === job ? last : { status: 'working', refused: [], found: null, job };
        return { ...now, ...change(now) };
      });
    const timer = setTimeout(() => {
      stop.current = startLayout(
        job,
        (message) => {
          if (message.kind === 'refused') update(() => ({ refused: message.refused }));
          else if (message.kind === 'found') update(() => ({ found: message.found }));
          else update(({ found }) => ({ status: message.status, found: message.status === 'unsafe' ? null : found }));
        },
        () => update(({ found }) => ({ status: found ? 'done' : 'crashed' })),
        makeWorker,
      );
    }, PAUSE_MS);
    return () => {
      clearTimeout(timer);
      stop.current?.();
      stop.current = null;
    };
  }, [job, makeWorker]);

  const current = progress.job === job ? progress : fresh; // that of another job is never shown
  const canStop = current.status === 'working' && current.found !== null;
  const enough = useCallback(() => {
    if (!canStop) return;
    stop.current?.();
    setProgress((last) => ({ ...last, status: 'done' }));
  }, [canStop]);

  return { ...current, enough };
}
