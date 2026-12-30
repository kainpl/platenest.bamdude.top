import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { type Locale, texts } from './text/index.ts';
import { App } from './ui/App.tsx';
import { REPOSITORY } from './ui/links.ts';

const SITE = 'https://platenest.bamdude.top';
const PATHS: Record<Locale, string> = { en: '/', uk: '/uk/' };
const LICENCE = 'https://www.gnu.org/licenses/agpl-3.0.html';

const escaped = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** `<` cannot stand in it as it is: `</script>` in a text would end the data. */
const dataOf = (value: object) => `<script type="application/ld+json">${JSON.stringify(value).replaceAll('<', '\\u003c')}</script>`;

export const render = (locale: Locale): string =>
  renderToString(
    <StrictMode>
      <App locale={locale} />
    </StrictMode>,
  );

export function headOf(locale: Locale): string {
  const { head, about } = texts[locale];
  const url = SITE + PATHS[locale];
  const named = { description: head.description, 'twitter:card': 'summary_large_image' };
  const shared = {
    'og:type': 'website',
    'og:site_name': 'PlateNest',
    'og:url': url,
    'og:title': head.title,
    'og:description': head.description,
    'og:image': `${SITE}/og.png`,
    'og:image:width': '1200',
    'og:image:height': '630',
    'og:locale': locale === 'uk' ? 'uk_UA' : 'en_US',
  };
  const languages = [...Object.entries(PATHS), ['x-default', PATHS.en]];
  return [
    `<title>${escaped(head.title)}</title>`,
    ...Object.entries(named).map(([name, content]) => `<meta name="${name}" content="${escaped(content)}" />`),
    `<link rel="canonical" href="${url}" />`,
    ...languages.map(([language, path]) => `<link rel="alternate" hreflang="${language}" href="${SITE}${path}" />`),
    ...Object.entries(shared).map(([property, content]) => `<meta property="${property}" content="${escaped(content)}" />`),
    dataOf({
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'PlateNest',
      url,
      description: head.description,
      inLanguage: locale,
      applicationCategory: 'DesignApplication',
      operatingSystem: 'Any',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      license: LICENCE,
      sameAs: REPOSITORY,
      publisher: { '@type': 'Organization', name: 'BamDude', url: 'https://bamdude.top/' },
    }),
    dataOf({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: locale,
      mainEntity: about.questions.map(({ question, answer }) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: { '@type': 'Answer', text: answer },
      })),
    }),
  ].join('\n    ');
}

/** The finished page: `template` is index.html, as it is or as the build left it. */
export function pageOf(template: string, locale: Locale): string {
  const parts: [string, string][] = [
    ['<html lang="en">', `<html lang="${locale}">`],
    ['<title>PlateNest</title>', headOf(locale)],
    ['<div id="root"></div>', `<div id="root">${render(locale)}</div>`],
  ];
  return parts.reduce((page, [from, to]) => {
    if (page.split(from).length !== 2) throw new Error(`index.html has to have ${from} once`);
    return page.replace(from, () => to);
  }, template);
}
