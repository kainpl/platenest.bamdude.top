import { useMemo, useState } from 'react';
import { MAX_COPIES, type Reason } from '../engine/plan.ts';
import { presetValues } from '../engine/settings.ts';
import { skirtOf } from '../engine/skirt.ts';
import { zoneOf } from '../engine/zone.ts';
import { type Locale, texts } from '../text/index.ts';
import { ModeChoice, Options } from './Options.tsx';
import { parseCount, parseSize, parseSpacing } from './form.ts';
import type { PageJob } from './job.ts';
import { Parts } from './Parts.tsx';
import { PrinterPicker } from './PrinterPicker.tsx';
import { Result, type Waiting } from './Result.tsx';
import { useForm } from './useForm.ts';
import { useLayout } from './useLayout.ts';
import { useParts } from './useParts.ts';
import { useSame } from './useSame.ts';

export function Tool({ locale }: { locale: Locale }) {
  const t = texts[locale];
  const { form, change, makers, choice, file, machine, nozzle, size, hasFailed, retry } = useForm();
  const parts = useParts();
  const [mode, setMode] = useState<'fill' | 'count'>('fill');

  const all = useSame(parts.parts.filter(({ isNew }) => !isNew));
  const counts = useMemo(
    () => all.map(({ set, wanted }) => (mode === 'count' ? parseCount(wanted) : all.length > 1 ? parseCount(set) : 1)),
    [all, mode],
  );
  const hasTooMany = counts.reduce<number>((sum, count) => sum + (count ?? 0), 0) > MAX_COPIES;
  const spacing = parseSpacing(form.spacing);
  const { preset, turn, straighten } = form;
  const studioOnly = choice.model.studioOnly ?? false;
  const custom = choice.maker.custom ?? false;

  const bed = useMemo(() => (machine ? zoneOf(machine, nozzle) : null), [machine, nozzle]);
  // the picture keeps the last bed while a size is typed or a printer loads
  const [lastBed, setLastBed] = useState(bed);
  if (bed && bed !== lastBed) setLastBed(bed);
  const edge = useMemo(() => (file && machine ? skirtOf(presetValues(file, preset)) : 0), [file, machine, preset]);
  const job = useMemo((): PageJob | null => {
    if (!file || !bed || spacing === null || all.length === 0 || hasTooMany) return null;
    const items = all.flatMap(({ read, isReading }, i) => (read && !isReading && counts[i] ? [{ outline: read.outline, height: read.height, count: counts[i] }] : []));
    if (items.length < all.length) return null;
    return {
      mode,
      parts: items,
      bed,
      edge,
      spacing,
      turn,
      straighten,
      files: all.map(({ id, name }) => ({ id, name: name.replace(/\.stl$/i, '') })),
      printer: { file, preset, nozzle, studioOnly, custom },
    };
  }, [file, bed, edge, preset, nozzle, studioOnly, custom, spacing, turn, straighten, all, counts, hasTooMany, mode]);
  const layout = useLayout(job);
  const refused = new Map<string, Reason>(layout.refused.flatMap((refusal, i) => (refusal && layout.job ? [[layout.job.files[i]!.id, refusal]] : [])));

  function waitsFor(): Waiting | null {
    if (job) return null;
    if (all.length === 0) return parts.parts.length > 0 ? 'reading' : 'empty';
    if (spacing === null || hasTooMany || counts.includes(null) || (size && !parseSize(size))) return 'wrong';
    return all.some(({ isReading }) => isReading) ? 'reading' : 'printer';
  }

  return (
    <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <form className="space-y-8" onSubmit={(event) => event.preventDefault()}>
        <Parts t={t.parts} parts={parts} mode={mode} refused={refused} spacing={spacing ?? 0} edge={edge} height={bed && bed.height} hasTooMany={hasTooMany} />
        <ModeChoice t={t.mode} mode={mode} onMode={setMode} />
        <PrinterPicker
          t={t.printer}
          makers={makers}
          choice={choice}
          nozzle={nozzle}
          size={size}
          hasFailed={hasFailed}
          onPreset={(value) => change({ preset: value })}
          onNozzle={(value) => change({ nozzle: value })}
          onSize={(value) => change({ size: value })}
          onRetry={retry}
        />
        <Options t={t.options} values={form} onChange={change} />
      </form>
      <Result t={t.result} locale={locale} layout={layout} bed={bed ?? lastBed} edge={edge} waiting={waitsFor()} save={parts.files.save} />
    </div>
  );
}
