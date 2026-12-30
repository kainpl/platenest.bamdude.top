import type { Model, PrinterIndex } from '../engine/printers.ts';
import type { Dictionary } from '../text/index.ts';
import { Field } from './Field.tsx';
import { type Choice, MAX_SIDE, MIN_SIDE, parseSide, type TypedSize } from './form.ts';

interface PrinterPickerProps {
  t: Dictionary['printer'];
  makers: PrinterIndex['makers'];
  choice: Choice;
  /** Which nozzle prints, for a printer whose nozzles reach differently. */
  nozzle: number | null;
  /** Of a custom printer. */
  size: TypedSize | null;
  hasFailed: boolean;
  onPreset(preset: string): void;
  onNozzle(nozzle: number): void;
  onSize(size: TypedSize): void;
  onRetry(): void;
}

const SIDES = ['width', 'depth', 'height'] as const;

export function PrinterPicker({ t, makers, choice: { maker, model, printer }, nozzle, size, hasFailed, onPreset, onNozzle, onSize, onRetry }: PrinterPickerProps) {
  /** The same nozzle size where the other model has it. */
  const presetOf = ({ printers }: Model) =>
    (printers.find(({ label }) => label === printer.label) ?? printers.find(({ label }) => label === '0.4') ?? printers[0]!).preset;
  const shortName = (name: string) =>
    maker.custom ? name.replace(/^Generic (.+) Printer$/, '$1') : name.startsWith(`${maker.name} `) ? name.slice(maker.name.length + 1) : name;

  return (
    <section aria-labelledby="printer">
      <h2 id="printer" className="text-lg font-bold">
        {t.title}
      </h2>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Field label={t.maker} className="col-span-2">
          {(field) => (
            <select
              {...field}
              value={maker.name}
              onChange={({ target }) => onPreset(presetOf(makers.find(({ name }) => name === target.value)!.models[0]!))}
              className="field w-full"
            >
              {makers.map(({ name, custom }) => (
                <option key={name} value={name}>
                  {custom ? t.custom : name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label={t.model}>
          {(field) => (
            <select
              {...field}
              value={model.name}
              onChange={({ target }) => onPreset(presetOf(maker.models.find(({ name }) => name === target.value)!))}
              className="field w-full"
            >
              {maker.models.map(({ name }) => (
                <option key={name} value={name}>
                  {shortName(name)}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label={t.size}>
          {(field) => (
            <select {...field} value={printer.preset} onChange={({ target }) => onPreset(target.value)} className="field w-full">
              {model.printers.map(({ preset, label }) => (
                <option key={preset} value={preset}>
                  {/^[\d.]+$/.test(label) ? t.millimetres(Number(label)) : label}
                </option>
              ))}
            </select>
          )}
        </Field>
        {nozzle !== null && (
          <Field label={t.nozzle} className="col-span-2">
            {(field) => (
              <select {...field} value={nozzle} onChange={({ target }) => onNozzle(Number(target.value))} className="field w-full">
                <option value={1}>{t.left}</option>
                <option value={2}>{t.right}</option>
              </select>
            )}
          </Field>
        )}
      </div>
      {size && (
        <>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {SIDES.map((side) => (
              <Field key={side} label={t.sides[side]} error={parseSide(size[side]) === null ? t.wrongSide(MIN_SIDE, MAX_SIDE) : null}>
                {(field) => (
                  <input
                    {...field}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={size[side]}
                    onChange={({ target }) => onSize({ ...size, [side]: target.value })}
                    className="field w-full"
                  />
                )}
              </Field>
            ))}
          </div>
          <p className="mt-1 text-sm text-soft">{t.sidesHint}</p>
        </>
      )}
      <div role="alert">
        {hasFailed && (
          <p className="mt-3 text-sm text-alarm">
            {t.failed}{' '}
            <button type="button" onClick={onRetry} className="cursor-pointer font-semibold underline">
              {t.retry}
            </button>
          </p>
        )}
      </div>
    </section>
  );
}
