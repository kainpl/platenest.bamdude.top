import type { Locale } from '../text/index.ts';

export const REPOSITORY = 'https://github.com/kainpl/platenest.bamdude.top';

/** To our landing in the same language; `place` says in its statistics where on this page the link was. */
export const toBamDude = (locale: Locale, place: 'result' | 'footer') =>
  `https://bamdude.top/${locale === 'uk' ? 'uk/' : ''}?utm_source=platenest&utm_medium=tool&utm_campaign=${place}`;
