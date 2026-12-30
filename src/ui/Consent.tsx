import { type Locale, texts } from '../text/index.ts';

const BUTTON = 'cursor-pointer rounded-md border border-edge px-4 py-1.5 font-semibold hover:bg-panel';

/** The question before Google Analytics. Both answers look the same, and the page works without one. */
export function Consent({ locale, say }: { locale: Locale; say: (answer: 'yes' | 'no') => void }) {
  const t = texts[locale].consent;
  return (
    <section aria-label={t.title} className="fixed inset-x-4 bottom-4 z-10 rounded-lg border border-edge bg-raised p-4 text-sm shadow-lg sm:left-auto sm:w-96">
      <p>{t.text}</p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => say('yes')} className={BUTTON}>
          {t.yes}
        </button>
        <button type="button" onClick={() => say('no')} className={BUTTON}>
          {t.no}
        </button>
      </div>
    </section>
  );
}
