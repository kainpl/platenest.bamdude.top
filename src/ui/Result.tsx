import type { Bed } from 'platenest';
import { useMemo, useState } from 'react';
import type { Found } from '../engine/plan.ts';
import { fileNameOf, MAX_PLATES } from '../engine/project.ts';
import { presetValues, projectSettings } from '../engine/settings.ts';
import { brimOf, hasSupports } from '../engine/skirt.ts';
import type { Dictionary, Locale } from '../text/index.ts';
import type { Files } from '../worker/files.ts';
import type { PageJob } from './job.ts';
import { toBamDude } from './links.ts';
import { PlateView } from './PlateView.tsx';
import type { LayoutState } from './useLayout.ts';

/** What the page waits for before there is anything to lay out. */
export type Waiting = 'empty' | 'reading' | 'printer' | 'wrong';

/** More different parts than this can take the search a minute. */
const MANY_PARTS = 10;

interface ResultProps {
  t: Dictionary['result'];
  locale: Locale;
  layout: LayoutState<PageJob>;
  /** Of the chosen printer; null until its profile loads. */
  bed: Bed | null;
  /** What stays free along the edge of that bed for a skirt. */
  edge: number;
  waiting: Waiting | null;
  save: Files['save'];
}

export function Result({ t, locale, layout: { status, found, refused, job, enough }, bed, edge, waiting, save }: ResultProps) {
  const [number, setNumber] = useState(0);
  const plates = found?.plates ?? [];
  const shown = Math.max(0, Math.min(number, plates.length - 1));
  const outlines = useMemo(() => job?.parts.map(({ outline }) => outline) ?? [], [job]);
  const area = job?.bed ?? bed ?? { width: 256, depth: 256 };
  const strip = job?.edge ?? edge;
  const isBlocked = Boolean(area.allowed?.length || area.excluded?.length);
  const onPlate = plates[shown]?.length ?? 0;

  function headline(): string {
    if (waiting) return t.waiting[waiting];
    if (found && job) return found.plates.length > 1 ? t.onPlates(found.copies, found.plates.length) : t.onPlate(found.copies, setsOf(job, refused, found));
    if (status === 'nothing') return refused.every((reason) => reason !== null) ? t.noneFits : t.setTooLarge;
    if (status === 'unsafe' || status === 'crashed') return t[status];
    return job && job.parts.length > MANY_PARTS ? t.searchingLong : t.searching;
  }
  const isBad = !found && ['nothing', 'unsafe', 'crashed'].includes(status);

  return (
    <section aria-label={t.title} className="min-w-0 lg:sticky lg:top-6 lg:self-start">
      <div className="flex min-h-9 flex-wrap items-center gap-x-4 gap-y-2">
        <p role="status" className={isBad ? 'font-medium text-alarm' : found ? 'text-2xl font-bold tracking-tight' : 'text-soft'}>
          {headline()}
        </p>
        {found && status === 'working' && (
          <p className="flex items-center gap-3 text-sm text-soft">
            {job?.mode !== 'count' ? t.oneMore : plates.length > 1 ? t.fewerPlates : t.tighter}
            <button type="button" onClick={enough} className="cursor-pointer rounded-md border border-edge px-3 py-1.5 font-medium text-ink hover:bg-panel">
              {t.enough}
            </button>
          </p>
        )}
      </div>

      <PlateView
        bed={area}
        outlines={outlines}
        placements={plates[shown] ?? []}
        label={onPlate > 0 ? t.plateWith(shown + 1, plates.length, onPlate) : t.emptyPlate}
        className="mt-3 block max-h-[52vh] w-full"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm text-soft">
        <p>
          {t.view(area.width, area.depth)}
          {isBlocked && <> {t.hatched}</>}
          {strip > 0 && <> {t.skirt(strip)}</>}
        </p>
        {plates.length > 1 && (
          <div className="flex items-center gap-1">
            <Arrow label={t.previous} sign="‹" isOff={shown === 0} onGo={() => setNumber(shown - 1)} />
            <span className="min-w-24 text-center text-ink">{t.plate(shown + 1, plates.length)}</span>
            <Arrow label={t.next} sign="›" isOff={shown === plates.length - 1} onGo={() => setNumber(shown + 1)} />
          </div>
        )}
      </div>

      {found && job && (
        <>
          {plates.length > MAX_PLATES ? (
            <p role="alert" className="mt-6 max-w-prose font-medium text-alarm">
              {t.tooManyPlates(plates.length, MAX_PLATES)}
            </p>
          ) : (
            <Download t={t} job={job} found={found} save={save} />
          )}
          <aside className="mt-8 border-t border-line pt-6">
            <p className="max-w-prose">{t.bamdude}</p>
            <a
              href={toBamDude(locale, 'result')}
              className="mt-2 inline-block font-semibold text-accent underline underline-offset-4"
            >
              {t.meet}
            </a>
          </aside>
        </>
      )}
    </section>
  );
}

/** How many whole sets are on the plate, or null when the copies are no set or a part of it was left out. */
function setsOf(job: PageJob, refused: LayoutState['refused'], found: Found): number | null {
  const inSet = job.parts.reduce((sum, { count }) => sum + count, 0);
  return job.mode === 'fill' && inSet > 1 && !refused.some(Boolean) ? found.copies / inSet : null;
}

function Arrow({ label, sign, isOff, onGo }: { label: string; sign: string; isOff: boolean; onGo(): void }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={isOff}
      onClick={onGo}
      className="grid size-9 cursor-pointer place-items-center rounded text-xl text-ink hover:bg-panel disabled:cursor-default disabled:opacity-30"
    >
      <span aria-hidden="true">{sign}</span>
    </button>
  );
}

function Download({ t, job, found, save }: { t: Dictionary['result']; job: PageJob; found: Found; save: Files['save'] }) {
  const [state, setState] = useState<'ready' | 'saving' | 'failed'>('ready');

  const profile = useMemo(() => {
    const values = presetValues(job.printer.file, job.printer.preset);
    return { brim: brimOf(values), hasSupports: hasSupports(values) };
  }, [job]);
  const isTooClose = profile.brim > job.spacing / 2;
  const warnings = [job.printer.studioOnly && t.studioOnly, isTooClose && t.brim(profile.brim), profile.hasSupports && t.supports].filter((text) => text !== false);

  async function download() {
    if (state === 'saving') return;
    setState('saving');
    try {
      const { file, preset, nozzle } = job.printer;
      const bytes = await save(job.files, projectSettings(file, preset, nozzle), found.plates);
      const url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'model/3mf' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = fileNameOf(job.files[found.plates[0]![0]!.item]!.name, found.copies);
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000); // a browser may ask the person where to save first
      setState('ready');
    } catch {
      setState('failed');
    }
  }

  return (
    <div className="mt-6">
      {warnings.length > 0 && (
        <div className="mb-4 max-w-prose space-y-2 text-sm font-medium">
          {warnings.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={download}
        aria-disabled={state === 'saving' || undefined}
        className="w-full cursor-pointer rounded-lg bg-brand px-6 py-3 text-lg font-bold text-black hover:bg-brand-light aria-disabled:cursor-progress aria-disabled:opacity-60 sm:w-auto"
      >
        {state === 'saving' ? t.preparing : t.download}
      </button>
      <div role="alert">{state === 'failed' && <p className="mt-2 text-sm text-alarm">{t.notSaved}</p>}</div>
      <div className="mt-3 max-w-prose space-y-2 text-sm text-soft">
        <p>{job.printer.custom ? t.checkCustom : t.check}</p>
        {!isTooClose && !profile.hasSupports && <p>{t.notCounted}</p>}
      </div>
    </div>
  );
}
