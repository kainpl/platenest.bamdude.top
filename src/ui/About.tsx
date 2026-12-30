import type { ReactNode } from 'react';
import { type Locale, texts } from '../text/index.ts';
import { EXAMPLE } from './example.ts';
import listed from './makers.json' with { type: 'json' };
import { PlateView } from './PlateView.tsx';

const OURS = EXAMPLE.placements.length;
/** The best plate of each slicer, with the version that made it. */
const MEASURED = [
  ['PlateNest', OURS],
  ['Bambu Studio 02.09.02.65', 20],
  ['OrcaSlicer 2.5.4', 18],
] as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-4 border-t border-line py-10 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <h2 className="text-2xl font-bold tracking-tight text-balance">{title}</h2>
      <div className="max-w-3xl space-y-4">{children}</div>
    </section>
  );
}

/** What stands under the tool. Nothing here waits for a file: it is in the HTML that a search engine gets. */
export function About({ locale }: { locale: Locale }) {
  const { what, how, example, printers, questionsTitle, questions } = texts[locale].about;
  return (
    <div className="mt-16">
      <Section title={what.title}>
        <p>{what.text}</p>
      </Section>
      <Section title={how.title}>
        <ol className="space-y-4">
          {how.steps.map(({ title, text }, i) => (
            <li key={title} className="grid grid-cols-[2rem_minmax(0,1fr)]">
              <span className="font-bold text-accent">{i + 1}</span>
              <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="text-soft">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>
      <Section title={example.title(OURS, MEASURED[1][1])}>
        <p>{example.text}</p>
        <div className="grid items-start gap-8 sm:grid-cols-2">
          <div className="space-y-4">
            <table className="w-full text-left">
              <thead className="text-sm text-soft">
                <tr className="border-b border-edge">
                  <th scope="col" className="py-2 pr-4 font-normal">{example.layout}</th>
                  <th scope="col" className="py-2 text-right font-normal">{example.copies}</th>
                </tr>
              </thead>
              <tbody>
                {MEASURED.map(([who, copies]) => (
                  <tr key={who} className="border-b border-line first:font-semibold">
                    <th scope="row" className="py-2 pr-4 [font-weight:inherit]">{who}</th>
                    <td className="py-2 text-right tabular-nums">{copies}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p>{example.boxes}</p>
            <p className="text-sm text-soft">{example.measured}</p>
          </div>
          <PlateView
            bed={EXAMPLE.bed}
            outlines={[EXAMPLE.outline]}
            placements={EXAMPLE.placements}
            label={example.picture(OURS)}
            className="aspect-square w-full max-w-sm"
          />
        </div>
      </Section>
      <Section title={printers.title}>
        <p>{printers.text}</p>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {listed.makers.map((maker) => (
            <li key={maker}>{maker}</li>
          ))}
        </ul>
        <p>{printers.custom}</p>
        <p className="text-sm text-soft">{printers.missing}</p>
      </Section>
      <Section title={questionsTitle}>
        <div className="space-y-6">
          {questions.map(({ question, answer }) => (
            <div key={question}>
              <h3 className="font-semibold">{question}</h3>
              <p className="mt-1 text-soft">{answer}</p>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
