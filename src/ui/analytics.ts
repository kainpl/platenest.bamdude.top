import { useEffect, useState, useSyncExternalStore } from 'react';
import { storageOfPage } from './form.ts';

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

type Answer = 'yes' | 'no';
const KEY = 'platenest:analytics';

/** The measurement ID that the build was given. Without one there is no analytics, and nobody is asked. */
const idOfBuild = () => (import.meta.env.VITE_GA_ID as string | undefined) || null;

function keptAnswer(): Answer | null {
  const kept = storageOfPage()?.getItem(KEY);
  return kept === 'yes' || kept === 'no' ? kept : null;
}

function keep(answer: Answer) {
  try {
    storageOfPage()?.setItem(KEY, answer);
  } catch {
    // asked again the next time
  }
}

function start(id: string) {
  Reflect.set(window, `ga-disable-${id}`, false);
  if (window.dataLayer) return;
  const layer: unknown[] = (window.dataLayer = []);
  const gtag: (...entry: unknown[]) => void = function () {
    // eslint-disable-next-line prefer-rest-params -- Google's script passes over anything but an `arguments` object
    layer.push(arguments);
  };
  // people are asked about statistics only, so nothing is for advertising
  gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  // Cookies of this address alone: the other sites of bamdude.top ask for themselves. Given with `config` it comes too late:
  // what Google keeps for the ID wins, and the cookies go to the whole domain, where `stop` cannot delete them.
  gtag('set', { allow_google_signals: false, cookie_domain: 'none' });
  gtag('js', new Date());
  gtag('config', id);
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  document.head.append(script);
}

function stop(id: string) {
  Reflect.set(window, `ga-disable-${id}`, true);
  for (const cookie of document.cookie.split('; ')) {
    const name = cookie.split('=')[0]!;
    if (name.startsWith('_ga')) document.cookie = `${name}=; path=/; max-age=0`;
  }
}

const never = () => () => undefined;

/** Google Analytics, which runs only after a yes. */
export function useAnalytics() {
  const id = idOfBuild();
  // the ready HTML knows no answer yet
  const isInBrowser = useSyncExternalStore(never, () => true, () => false);
  const [said, setSaid] = useState<Answer | null>(null);
  const [isChanging, setIsChanging] = useState(false);
  const answer = said ?? (isInBrowser ? keptAnswer() : null);
  useEffect(() => {
    if (id && answer === 'yes') start(id);
    if (id && answer === 'no') stop(id);
  }, [id, answer]);
  return {
    isPossible: id !== null,
    isAsking: id !== null && isInBrowser && (answer === null || isChanging),
    ask: () => setIsChanging(true),
    say(next: Answer) {
      keep(next);
      setSaid(next);
      setIsChanging(false);
    },
  };
}
