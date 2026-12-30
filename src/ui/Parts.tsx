import { useEffect, useId, useState } from 'react';
import { ORIENTATIONS, type Orientation } from '../engine/orient.ts';
import { MAX_COPIES, MAX_PARTS, type Reason } from '../engine/plan.ts';
import type { Dictionary } from '../text/index.ts';
import { colourOf } from './colours.ts';
import { parseCount } from './form.ts';
import type { Part, Parts as PartsState } from './useParts.ts';

/** Files may be dropped anywhere: a browser opens one that misses the target, and the page would be gone. */
function useDrop(onFiles: (files: File[]) => void): boolean {
  const [isOver, setIsOver] = useState(false);
  useEffect(() => {
    const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false;
    const over = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setIsOver(true);
    };
    const leave = (event: DragEvent) => {
      if (!event.relatedTarget) setIsOver(false);
    };
    const drop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setIsOver(false);
      onFiles([...event.dataTransfer!.files]);
    };
    window.addEventListener('dragover', over);
    window.addEventListener('dragleave', leave);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragover', over);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('drop', drop);
    };
  }, [onFiles]);
  return isOver;
}

interface PartsProps {
  t: Dictionary['parts'];
  parts: PartsState;
  mode: 'fill' | 'count';
  /** Why a part is not laid out, by its id. */
  refused: ReadonlyMap<string, Reason>;
  spacing: number;
  /** What stays free along the edge for a skirt. */
  edge: number;
  /** How high this printer prints. */
  height: number | null;
  hasTooMany: boolean;
}

export function Parts({ t, parts: { parts, failures, leftOut, add, turn, change, remove }, mode, refused, spacing, edge, height, hasTooMany }: PartsProps) {
  const isOver = useDrop(add);
  function reasonOf({ id }: Part): string | null {
    const reason = refused.get(id);
    if (!reason) return null;
    if (reason === 'too_tall') return t.tooTall(height ?? 0);
    if (reason === 'no_edge' || reason === 'no_strip') return t.noEdge(spacing / 2 + edge, reason === 'no_edge');
    return t.refusals[reason];
  }
  return (
    <section aria-labelledby="parts">
      <h2 id="parts" className="text-lg font-bold">
        {t.title}
      </h2>
      <label
        data-over={isOver || undefined}
        className="mt-3 block cursor-pointer rounded-lg border-2 border-dashed border-edge px-4 py-6 text-center has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent hover:border-accent data-over:border-accent data-over:bg-panel"
      >
        <span className="block font-semibold text-accent">{isOver ? t.dropNow : t.choose}</span>
        <span className="mt-1 block text-sm text-soft">{t.drop}</span>
        <input
          type="file"
          multiple
          accept=".stl"
          aria-label={t.choose}
          className="sr-only"
          onChange={({ target }) => {
            add([...(target.files ?? [])]);
            target.value = ''; // the same file may be chosen again
          }}
        />
      </label>

      <div role="alert">
        {failures.length > 0 && (
          <ul className="mt-3 space-y-1 text-sm">
            {failures.map(({ id, name, fault }) => (
              <li key={id}>
                <span className="font-semibold wrap-anywhere">{name}</span> <span className="text-alarm">{t.faults[fault]}</span>
              </li>
            ))}
          </ul>
        )}
        {leftOut > 0 && <p className="mt-3 text-sm text-alarm">{t.tooManyParts(MAX_PARTS, leftOut)}</p>}
      </div>

      {parts.length > 0 && (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {parts.map((part, i) => (
            <Row
              key={part.id}
              t={t}
              part={part}
              colour={parts.length > 1 ? colourOf(i) : null}
              count={mode === 'count' ? 'wanted' : parts.length > 1 ? 'set' : null}
              refusal={reasonOf(part)}
              onTurn={(orientation) => turn(part, orientation)}
              onCount={(values) => change(part.id, values)}
              onRemove={() => remove(part.id)}
            />
          ))}
        </ul>
      )}
      <div role="alert">{hasTooMany && <p className="mt-2 text-sm text-alarm">{t.tooManyCopies(MAX_COPIES)}</p>}</div>
    </section>
  );
}

interface RowProps {
  t: Dictionary['parts'];
  part: Part;
  /** Of its copies on the plate, when there are several parts. */
  colour: string | null;
  /** Which of its two numbers the row asks for. */
  count: 'set' | 'wanted' | null;
  /** Why it is not laid out. */
  refusal: string | null;
  onTurn(orientation: Orientation): void;
  onCount(values: Partial<Pick<Part, 'set' | 'wanted'>>): void;
  onRemove(): void;
}

function Row({ t, part: { name, orientation, read, ...counts }, colour, count, refusal, onTurn, onCount, onRemove }: RowProps) {
  const errorId = useId();
  const isWrong = count !== null && parseCount(counts[count]) === null;
  return (
    <li className="py-3">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold wrap-anywhere">
            {colour && <span aria-hidden="true" className={`mr-2 inline-block size-3 rounded-sm bg-current ${colour}`} />}
            <span>{name}</span>
          </p>
          <p className="text-sm text-soft">{read ? t.size(...read.size) : t.reading}</p>
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label={t.remove(name)}
          className="-mr-2 grid size-9 shrink-0 cursor-pointer place-items-center rounded text-soft hover:bg-panel hover:text-ink"
        >
          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M3 3l10 10M13 3L3 13" />
          </svg>
        </button>
      </div>
      <div className="mt-2 flex items-center gap-3">
        <select
          aria-label={t.orientationOf(name)}
          value={orientation}
          disabled={!read}
          onChange={({ target }) => onTurn(target.value as Orientation)}
          className="field min-w-0 flex-1"
        >
          {ORIENTATIONS.map((other) => (
            <option key={other} value={other}>
              {t.orientations[other]}
            </option>
          ))}
        </select>
        {count && (
          <label className="flex items-center gap-2">
            <span className="text-sm text-soft">{t.counts[count]}</span>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={counts[count]}
              onChange={({ target }) => onCount({ [count]: target.value })}
              aria-label={count === 'set' ? t.inSet(name) : t.copiesOf(name)}
              aria-invalid={isWrong || undefined}
              aria-describedby={isWrong ? errorId : undefined}
              className="field w-16"
            />
          </label>
        )}
      </div>
      {isWrong && (
        <p id={errorId} className="mt-1 text-right text-sm text-alarm">
          {t.wrongCount(MAX_COPIES)}
        </p>
      )}
      {refusal && <p className="mt-2 text-sm text-alarm">{refusal}</p>}
    </li>
  );
}
