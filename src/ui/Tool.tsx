import type { Refusal } from 'platenest';
import { useMemo, useState } from 'react';
import { type Job, MAX_COPIES } from '../engine/plan.ts';
import type { MakerFile } from '../engine/printers.ts';
import { zoneOf } from '../engine/zone.ts';
import type { Dictionary } from '../text/index.ts';
import { ModeChoice, Options } from './Options.tsx';
import { parseCount, parseSpacing } from './form.ts';
import { Parts } from './Parts.tsx';
import { PrinterPicker } from './PrinterPicker.tsx';
import { useForm } from './useForm.ts';
import { useLayout } from './useLayout.ts';
import { useParts } from './useParts.ts';

/** A job with everything its file is made of, so that the file always belongs to the layout on the screen. */
export interface PageJob extends Job {
  files: { id: string; name: string }[];
  printer: { file: MakerFile; preset: string; nozzle: number | null };
}

export function Tool({ t }: { t: Dictionary }) {
  const { form, change, makers, choice, file, machine, nozzle, hasFailed, retry } = useForm();
  const parts = useParts();
  const [mode, setMode] = useState<'fill' | 'count'>('fill');

  const all = parts.parts;
  const counts = useMemo(
    () => all.map(({ set, wanted }) => (mode === 'count' ? parseCount(wanted) : all.length > 1 ? parseCount(set) : 1)),
    [all, mode],
  );
  const hasTooMany = counts.reduce<number>((sum, count) => sum + (count ?? 0), 0) > MAX_COPIES;
  const spacing = parseSpacing(form.spacing);
  const { preset, turn, straighten } = form;

  const job = useMemo((): PageJob | null => {
    if (!file || !machine || spacing === null || all.length === 0 || hasTooMany) return null;
    const items = all.flatMap(({ read, isReading }, i) => (read && !isReading && counts[i] ? [{ outline: read.outline, height: read.height, count: counts[i] }] : []));
    if (items.length < all.length) return null;
    return {
      mode,
      parts: items,
      bed: zoneOf(machine, nozzle),
      spacing,
      turn,
      straighten,
      files: all.map(({ id, name }) => ({ id, name: name.replace(/\.stl$/i, '') })),
      printer: { file, preset, nozzle },
    };
  }, [file, machine, preset, nozzle, spacing, turn, straighten, all, counts, hasTooMany, mode]);
  const layout = useLayout(job);
  const refused = new Map<string, Refusal>(layout.refused.flatMap((refusal, i) => (refusal && layout.job ? [[layout.job.files[i]!.id, refusal]] : [])));

  const { found, status } = layout;
  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <form className="space-y-8" onSubmit={(event) => event.preventDefault()}>
        <Parts t={t.parts} parts={parts} mode={mode} refused={refused} height={machine ? zoneOf(machine, nozzle).height : null} hasTooMany={hasTooMany} />
        <ModeChoice t={t.mode} mode={mode} onMode={setMode} />
        <PrinterPicker
          t={t.printer}
          makers={makers}
          choice={choice}
          nozzle={nozzle}
          hasFailed={hasFailed}
          onPreset={(value) => change({ preset: value })}
          onNozzle={(value) => change({ nozzle: value })}
          onRetry={retry}
        />
        <Options t={t.options} values={form} onChange={change} />
      </form>
      <section aria-live="polite">
        {found && <p>{t.result.copies(found.copies)}</p>}
        {status === 'nothing' && <p>{refused.size === layout.job?.parts.length ? t.result.noneFits : t.result.setTooLarge}</p>}
      </section>
    </div>
  );
}
