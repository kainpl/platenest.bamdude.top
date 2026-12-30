import type { Dictionary } from '../text/index.ts';
import { Field } from './Field.tsx';
import { MAX_SPACING, parseSpacing, type Remembered } from './form.ts';

type Mode = 'fill' | 'count';

export function ModeChoice({ t, mode, onMode }: { t: Dictionary['mode']; mode: Mode; onMode(mode: Mode): void }) {
  return (
    <fieldset>
      <legend className="text-lg font-bold">{t.title}</legend>
      <div className="mt-2 space-y-2">
        {(['fill', 'count'] as const).map((value) => (
          <div key={value} className="grid grid-cols-[auto_1fr] gap-x-3">
            <input
              id={`mode-${value}`}
              type="radio"
              name="mode"
              checked={mode === value}
              onChange={() => onMode(value)}
              aria-describedby={`mode-${value}-hint`}
              className="mt-1 size-4 accent-brand"
            />
            <label htmlFor={`mode-${value}`} className="font-medium">
              {t[value]}
            </label>
            <p id={`mode-${value}-hint`} className="col-start-2 text-sm text-soft">
              {t.hints[value]}
            </p>
          </div>
        ))}
      </div>
    </fieldset>
  );
}

type Values = Pick<Remembered, 'spacing' | 'turn' | 'straighten'>;

export function Options({ t, values: { spacing, turn, straighten }, onChange }: { t: Dictionary['options']; values: Values; onChange(values: Partial<Values>): void }) {
  const canStraighten = turn === 90;
  return (
    <section aria-labelledby="options">
      <h2 id="options" className="text-lg font-bold">
        {t.title}
      </h2>
      <div className="mt-3 grid grid-cols-2 items-end gap-3">
        <Field label={t.spacing} error={parseSpacing(spacing) === null ? t.wrongSpacing(MAX_SPACING) : null} hint={t.spacingHint} className="self-start">
          {(field) => (
            <input
              {...field}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={spacing}
              onChange={({ target }) => onChange({ spacing: target.value })}
              className="field w-full"
            />
          )}
        </Field>
        <Field label={t.turn} className="self-start">
          {(field) => (
            <select {...field} value={turn} onChange={({ target }) => onChange({ turn: Number(target.value) as Values['turn'] })} className="field w-full">
              {([90, 180, 0] as const).map((value) => (
                <option key={value} value={value}>
                  {t.turns[value]}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      <div className="mt-3 grid grid-cols-[auto_1fr] gap-x-3">
        <input
          id="straighten"
          type="checkbox"
          checked={canStraighten && straighten}
          disabled={!canStraighten}
          onChange={({ target }) => onChange({ straighten: target.checked })}
          aria-describedby="straighten-hint"
          className="mt-1 size-4 accent-brand"
        />
        <label htmlFor="straighten" className="font-medium">
          {t.straighten}
        </label>
        <p id="straighten-hint" className="col-start-2 text-sm text-soft">
          {canStraighten ? t.straightenHint : t.straightenOff}
        </p>
      </div>
    </section>
  );
}
