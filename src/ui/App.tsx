import { type Locale, texts } from '../text/index.ts';
import { Tool } from './Tool.tsx';

const LANGUAGES = [
  { locale: 'en', href: '/', short: 'EN', name: 'English' },
  { locale: 'uk', href: '/uk/', short: 'UK', name: 'Українська' },
] as const;

export function App({ locale }: { locale: Locale }) {
  const t = texts[locale];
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
        <a href="https://github.com/kainpl/platenest.bamdude.top" aria-label={t.nav.source} className="text-sm text-soft hover:text-ink">
          GitHub
        </a>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-16">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t.title}</h1>
        <p className="mt-3 max-w-3xl text-lg text-soft">{t.lead}</p>
        <p className="mt-2 text-sm text-soft">{t.privacy}</p>
        <Tool locale={locale} />
      </main>
    </>
  );
}
