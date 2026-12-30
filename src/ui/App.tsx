import { type Locale, texts } from '../text/index.ts';
import { About } from './About.tsx';
import { useAnalytics } from './analytics.ts';
import { Consent } from './Consent.tsx';
import { REPOSITORY, toBamDude } from './links.ts';
import { Tool } from './Tool.tsx';

const LANGUAGES = [
  { locale: 'en', href: '/', short: 'EN', name: 'English' },
  { locale: 'uk', href: '/uk/', short: 'UK', name: 'Українська' },
] as const;

const LINK = 'text-ink underline underline-offset-2 hover:text-accent';

export function App({ locale }: { locale: Locale }) {
  const t = texts[locale];
  const analytics = useAnalytics();
  return (
    <>
      <header className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-4">
        <a href={locale === 'uk' ? '/uk/' : '/'} className="text-lg font-bold">
          PlateNest
        </a>
        <nav aria-label={t.nav.languages} className="ml-auto flex gap-1 text-sm">
          {LANGUAGES.map(({ locale: other, href, short, name }) => (
            <a
              key={other}
              href={href}
              hrefLang={other}
              lang={other}
              aria-label={name}
              aria-current={other === locale ? 'page' : undefined}
              className="rounded px-2 py-1 text-soft hover:text-ink aria-[current]:bg-panel aria-[current]:font-semibold aria-[current]:text-ink"
            >
              {short}
            </a>
          ))}
        </nav>
        <a href={REPOSITORY} aria-label={t.nav.source} className="text-sm text-soft hover:text-ink">
          GitHub
        </a>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t.title}</h1>
        <p className="mt-3 max-w-3xl text-lg text-soft">{t.lead}</p>
        <p className="mt-2 text-sm text-soft">{t.privacy}</p>
        <Tool locale={locale} />
        <About locale={locale} />
      </main>
      <footer className="border-t border-line bg-panel">
        <div className="mx-auto max-w-6xl space-y-3 px-4 py-8 text-sm text-soft">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            <li>
              <a href={toBamDude(locale, 'footer')} className={LINK}>
                BamDude
              </a>
            </li>
            <li>
              <a href={REPOSITORY} className={LINK}>
                {t.footer.source}
              </a>
            </li>
            <li>
              <a href={`${REPOSITORY}/blob/main/LICENSE`} className={LINK}>
                {t.footer.licence}
              </a>
            </li>
            <li>
              {t.footer.engine}{' '}
              <a href="https://github.com/kainpl/platenest" className={LINK}>
                GitHub
              </a>
              {', '}
              <a href="https://www.npmjs.com/package/platenest" className={LINK}>
                npm
              </a>
            </li>
            {analytics.isPossible && (
              <li>
                <button type="button" onClick={analytics.ask} className={`cursor-pointer ${LINK}`}>
                  {t.consent.change}
                </button>
              </li>
            )}
          </ul>
          <p>{t.footer.presets}</p>
          <p>{t.footer.independent}</p>
        </div>
      </footer>
      {analytics.isAsking && <Consent locale={locale} say={analytics.say} />}
    </>
  );
}
