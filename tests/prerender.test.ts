// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { faults, outlineOf } from 'platenest';
import { describe, expect, test } from 'vitest';
import { layouts, refusals } from '../src/engine/plan.ts';
import { zoneOf } from '../src/engine/zone.ts';
import { pageOf } from '../src/entry-server.tsx';
import { type Locale, texts } from '../src/text/index.ts';
import { EXAMPLE } from '../src/ui/example.ts';
import listed from '../src/ui/makers.json' with { type: 'json' };
import { index, makerFile } from './makers.ts';
import { bracket, meshOf } from './shapes.ts';

const SITE = 'https://platenest.bamdude.top';
const template = readFileSync('index.html', 'utf8');

describe.each([
  ['en', '/'],
  ['uk', '/uk/'],
] as const)('%s', (locale: Locale, path) => {
  const html = pageOf(template, locale);
  const page = new DOMParser().parseFromString(html, 'text/html');
  const linkTo = (selector: string) => page.head.querySelector<HTMLLinkElement>(selector)?.getAttribute('href');
  const meta = (name: string) => page.head.querySelector(`meta[name="${name}"], meta[property="${name}"]`)?.getAttribute('content');
  const text = page.body.textContent!.replace(/\s+/g, ' ');

  test('is complete without JavaScript', () => {
    expect(page.documentElement.lang).toBe(locale);
    expect([...page.querySelectorAll('h1')].map((h1) => h1.textContent)).toEqual([texts[locale].title]);
    const { questions } = texts[locale].about;
    expect(questions).toHaveLength(9);
    for (const { question, answer } of questions) {
      expect(text).toContain(question);
      expect(text).toContain(answer);
    }
    for (const { name } of index.makers.filter(({ custom }) => !custom)) expect(text).toContain(name);
    expect(text).toContain(texts[locale].printer.custom);
  });

  test('tells search engines and link previews what it is', () => {
    expect(page.title).toBe(texts[locale].head.title);
    expect(page.title.length).toBeLessThanOrEqual(60);
    expect(meta('description')).toBe(texts[locale].head.description);
    expect(meta('description')!.length).toBeLessThanOrEqual(160);
    expect(linkTo('link[rel="canonical"]')).toBe(SITE + path);
    for (const [language, address] of [['en', '/'], ['uk', '/uk/'], ['x-default', '/']]) {
      expect(linkTo(`link[rel="alternate"][hreflang="${language}"]`)).toBe(SITE + address);
    }
    expect(meta('og:url')).toBe(SITE + path);
    const picture = `public${meta('og:image')!.slice(SITE.length)}`;
    expect(picture).toBe(locale === 'uk' ? 'public/og-uk.png' : 'public/og.png');
    const png = readFileSync(picture);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)].map(String)).toEqual([meta('og:image:width'), meta('og:image:height')]);
    expect(meta('og:image:alt')).toBe(texts[locale].about.example.picture(EXAMPLE.placements.length));
    expect(meta('og:title')).toBe(page.title);
    expect(meta('og:locale')).not.toBe(meta('og:locale:alternate'));
    // without it Google shows a small picture or none
    expect(meta('robots')).toBe('max-image-preview:large');
  });

  test('its structured data says what the page says', () => {
    const data = [...page.querySelectorAll('script[type="application/ld+json"]')].map((script) => JSON.parse(script.textContent!));
    expect(data.map((item) => item['@type'])).toEqual(['WebSite', 'WebApplication', 'FAQPage']);
    expect(data[0]).toMatchObject({ name: 'PlateNest', url: `${SITE}/` });
    expect(data[1]).toMatchObject({ url: SITE + path, inLanguage: locale, offers: { price: '0' }, image: meta('og:image') });
    expect(data[2].mainEntity.map((item: { name: string; acceptedAnswer: { text: string } }) => ({ question: item.name, answer: item.acceptedAnswer.text }))).toEqual(
      texts[locale].about.questions,
    );
  });

  test('passes its own content security policy', () => {
    expect(page.querySelectorAll('[style], style')).toHaveLength(0);
    const inline = [...page.querySelectorAll('script:not([src])')];
    expect(inline.every((script) => script.getAttribute('type') === 'application/ld+json')).toBe(true);
    expect(html).not.toMatch(/ on[a-z]+=/);
  });
});

test('the list under the tool is the list of the tool', () => {
  // a printer that anybody may have is no model of a maker
  const makers = index.makers.filter(({ custom }) => !custom);
  expect(listed).toEqual({
    sources: index.sources,
    models: makers.reduce((sum, { models }) => sum + models.length, 0),
    makers: makers.map(({ name }) => name),
  });
});

test('the example is what the page makes of the bracket', () => {
  const outline = outlineOf(meshOf(bracket()));
  const bed = zoneOf(makerFile('bambu-lab.json').machine['Bambu Lab P1S 0.4 nozzle']!, null);
  const job = { mode: 'fill', parts: [{ outline, height: 10, count: 1 }], bed, edge: 0, spacing: 2, turn: 90, straighten: true } as const;
  let copies = 0;
  for (const found of layouts(job, refusals(job), null, () => performance.now())) copies = found?.copies ?? copies;
  expect(EXAMPLE.placements).toHaveLength(copies);
  expect(EXAMPLE.bed).toEqual(bed);
  expect(faults([{ outline: EXAMPLE.outline, count: copies }], bed, 2, EXAMPLE.placements)).toEqual([]);
});
