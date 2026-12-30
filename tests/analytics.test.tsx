// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { en } from '../src/text/en.ts';
import { App } from '../src/ui/App.tsx';
import { stubPage } from './page.ts';

const ID = 'G-TEST123456';
const { yes, no, change } = en.consent;
const user = userEvent.setup();

beforeEach(() => {
  stubPage();
  vi.stubEnv('VITE_GA_ID', ID);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  localStorage.clear();
  tags().forEach((tag) => tag.remove());
  delete window.dataLayer;
});

const tags = () => [...document.head.querySelectorAll<HTMLScriptElement>('script[src*="googletagmanager"]')];
const isAsked = () => screen.queryByRole('button', { name: yes }) !== null;
const isOff = () => Reflect.get(window, `ga-disable-${ID}`);
const press = (name: string) => user.click(screen.getByRole('button', { name }));
const reload = () => {
  document.body.replaceChildren();
  render(<App locale="en" />);
};

test('a build without an ID asks nobody and loads nothing', () => {
  vi.stubEnv('VITE_GA_ID', '');
  localStorage.setItem('platenest:analytics', 'yes');
  reload();
  expect(isAsked()).toBe(false);
  expect(screen.queryByRole('button', { name: change })).toBeNull();
  expect(tags()).toEqual([]);
});

test('Google gets nothing before the answer, and after a yes only what was asked for', async () => {
  reload();
  expect(isAsked()).toBe(true);
  expect(tags()).toEqual([]);
  expect(window.dataLayer).toBeUndefined();

  await press(yes);
  expect(isAsked()).toBe(false);
  expect(tags().map(({ src }) => src)).toEqual([`https://www.googletagmanager.com/gtag/js?id=${ID}`]);
  const told = window.dataLayer!.map((entry) => Object.prototype.toString.call(entry) === '[object Arguments]' && [...(entry as IArguments)]);
  expect(told).toEqual([
    ['consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }],
    ['set', { allow_google_signals: false, cookie_domain: 'none' }],
    ['js', expect.any(Date)],
    ['config', ID],
  ]);
});

test('the answer is kept', async () => {
  reload();
  await press(no);
  expect(isAsked()).toBe(false);
  reload();
  expect(isAsked()).toBe(false);
  expect(tags()).toEqual([]);

  await press(change);
  await press(yes);
  tags().forEach((tag) => tag.remove());
  delete window.dataLayer;
  reload();
  expect(isAsked()).toBe(false);
  expect(tags()).toHaveLength(1);
});

test('a yes can be taken back', async () => {
  reload();
  await press(yes);
  expect(isOff()).toBe(false);
  document.cookie = '_ga=GA1.1.1.1; path=/';
  document.cookie = '_ga_TEST123456=GS2.1; path=/';
  document.cookie = 'other=1; path=/';

  await press(change);
  await press(no);
  expect(isOff()).toBe(true);
  expect(document.cookie).toBe('other=1');

  await press(change);
  await press(yes);
  expect(isOff()).toBe(false);
  expect(tags()).toHaveLength(1);
});
