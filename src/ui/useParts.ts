import { useState } from 'react';
import type { Orientation } from '../engine/orient.ts';
import { MAX_PARTS } from '../engine/plan.ts';
import { StlError, type StlFault } from '../engine/stl.ts';
import { type Files, openFiles, type ReadPart } from '../worker/files.ts';

export interface Part {
  id: string;
  /** The name of its file. */
  name: string;
  orientation: Orientation;
  /** How many of it are in a set, and how many copies are wanted: two numbers, as they were typed. */
  set: string;
  wanted: string;
  /** null until the file was read. */
  read: ReadPart | null;
  isReading: boolean;
  /** Until all the files that were added with it are read. It is not laid out before, and a bad file changes nothing. */
  isNew: boolean;
}

export interface Failure {
  id: string;
  name: string;
  fault: StlFault | 'crashed';
}

interface State {
  parts: Part[];
  /** The files of the last time that could not be read, and how many were over the limit. */
  failures: Failure[];
  leftOut: number;
}

export interface Parts extends State {
  files: Files;
  add(files: readonly File[]): void;
  turn(part: Part, orientation: Orientation): void;
  change(id: string, values: Partial<Pick<Part, 'set' | 'wanted'>>): void;
  remove(id: string): void;
}

let count = 0;

export function useParts(): Parts {
  const [files] = useState(() => openFiles());
  const [state, setState] = useState<State>({ parts: [], failures: [], leftOut: 0 });

  const change = (id: string, values: Partial<Part>) =>
    setState((now) => ({ ...now, parts: now.parts.map((part) => (part.id === id ? { ...part, ...values } : part)) }));

  function follow({ id, name }: Pick<Part, 'id' | 'name'>, orientation: Orientation, reading: Promise<ReadPart>): Promise<void> {
    // a part may be gone by now, or lie another way
    const isAsked = (part: Part) => part.id === id && part.orientation === orientation;
    return reading.then(
      (read) => setState((now) => ({ ...now, parts: now.parts.map((part) => (isAsked(part) ? { ...part, read, isReading: false } : part)) })),
      (error: unknown) =>
        setState((now) => {
          if (!now.parts.some((part) => part.id === id)) return now;
          const fault = error instanceof StlError ? error.code : 'crashed';
          return { ...now, parts: now.parts.filter((part) => part.id !== id), failures: [...now.failures, { id, name, fault }] };
        }),
    );
  }

  return {
    ...state,
    files,
    add(list) {
      const room = MAX_PARTS - state.parts.length;
      const added = list.slice(0, room).map((file) => ({
        file,
        part: { id: String(++count), name: file.name, orientation: 'as_is', set: '1', wanted: '1', read: null, isReading: true, isNew: true } satisfies Part,
      }));
      setState((now) => ({ parts: [...now.parts, ...added.map(({ part }) => part)], failures: [], leftOut: list.length - added.length }));
      const ids = new Set(added.map(({ part }) => part.id));
      void Promise.all(added.map(({ file, part }) => follow(part, 'as_is', files.read(part.id, file)))).then(() =>
        setState((now) => ({ ...now, parts: now.parts.map((part) => (ids.has(part.id) ? { ...part, isNew: false } : part)) })),
      );
    },
    turn(part, orientation) {
      change(part.id, { orientation, isReading: true });
      void follow(part, orientation, files.turn(part.id, orientation));
    },
    change,
    remove(id) {
      files.drop(id);
      setState((now) => ({ ...now, parts: now.parts.filter((part) => part.id !== id) }));
    },
  };
}
