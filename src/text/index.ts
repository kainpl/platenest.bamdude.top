import { en } from './en.ts';
import { uk } from './uk.ts';

export type Locale = 'en' | 'uk';
/** English decides which texts there are: a key that another language lacks does not compile. */
export type Dictionary = typeof en;

export const texts: Record<Locale, Dictionary> = { en, uk };

export function localeOf(pathname: string): Locale {
  return pathname === '/uk' || pathname.startsWith('/uk/') ? 'uk' : 'en';
}
