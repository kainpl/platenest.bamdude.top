import { readFileSync } from 'node:fs';
import { expect, type Page, test as base } from '@playwright/test';
import { openProject } from 'platenest';
import { en } from '../src/text/en.ts';
import { uk } from '../src/text/uk.ts';
import { binary, bracket, lid } from '../tests/shapes.ts';

const file = (name: string, triangles: ReturnType<typeof bracket>) => ({ name, mimeType: 'model/stl', buffer: Buffer.from(binary(triangles)) });
const BRACKET = file('bracket.stl', bracket());
const LID = file('lid.stl', lid());

/** Every test fails on an error in the console, a broken policy among them, and on a request to anywhere but the site and `others`. */
const test = base.extend<{ others: string[]; requests: string[] }>({
  others: [[], { option: true }],
  requests: [
    async ({ page, baseURL, others }, use) => {
      const requests: string[] = [];
      const troubles: string[] = [];
      page.on('request', (request) => requests.push(request.url()));
      page.on('requestfailed', (request) => troubles.push(`failed: ${request.url()}`));
      page.on('response', (response) => response.status() >= 400 && troubles.push(`${response.status()}: ${response.url()}`));
      page.on('pageerror', (error) => troubles.push(error.message));
      page.on('console', (message) => ['error', 'warning'].includes(message.type()) && troubles.push(message.text()));
      await use(requests);
      expect(troubles).toEqual([]);
      const known = [baseURL, `blob:${baseURL}`, ...others];
      expect(requests.filter((url) => !known.some((origin) => url.startsWith(`${origin}/`)))).toEqual([]);
    },
    { auto: true },
  ],
});

/** Ends the search if it still goes on. */
async function finish(page: Page, enough: string, download: string) {
  await expect(page.getByRole('button', { name: download })).toBeEnabled();
  const button = page.getByRole('button', { name: enough });
  // it may be over between the question and the press
  if (await button.isVisible()) await button.click({ timeout: 5_000 }).catch(() => undefined);
  await expect(button).toBeHidden();
}

async function downloaded(page: Page, name: string) {
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name }).click()]);
  return { name: download.suggestedFilename(), project: openProject(new Uint8Array(readFileSync(await download.path()))) };
}

const copiesOf = (project: ReturnType<typeof openProject>) => project.plates.map(({ parts }) => parts.reduce((sum, { copies }) => sum + copies, 0));

test('STL in, project out', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByLabel(en.printer.maker).getByRole('option')).not.toHaveCount(1);
  const dropped = await page.evaluateHandle((bytes) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([new Uint8Array(bytes)], 'bracket.stl'));
    return transfer;
  }, [...BRACKET.buffer]);
  await page.dispatchEvent('body', 'drop', { dataTransfer: dropped });
  await expect(page.getByRole('status')).toHaveText(en.result.onPlate(34, null));
  await finish(page, en.result.enough, en.result.download);

  const { name, project } = await downloaded(page, en.result.download);
  expect(name).toBe('bracket – 34.3mf');
  expect(project.settings.printer_settings_id).toBe('Bambu Lab P1S 0.4 nozzle');
  expect(copiesOf(project)).toEqual([34]);
});

test('60 + 40 copies in Ukrainian', async ({ page }) => {
  await page.goto('/uk/');
  await page.locator('input[type=file]').setInputFiles([BRACKET, LID]);
  await page.getByLabel(uk.mode.count).check();
  await page.getByLabel(uk.parts.copiesOf('bracket.stl')).fill('60');
  await page.getByLabel(uk.parts.copiesOf('lid.stl')).fill('40');
  await finish(page, uk.result.enough, uk.result.download);

  const { project } = await downloaded(page, uk.result.download);
  await expect(page.getByRole('status')).toHaveText(uk.result.onPlates(100, project.plates.length));
  const copies = Object.fromEntries(['bracket', 'lid'].map((part) => [part, project.plates.flatMap(({ parts }) => parts).reduce((sum, { name, copies: n }) => sum + (name === part ? n : 0), 0)]));
  expect(copies).toEqual({ bracket: 60, lid: 40 });
});

test('a bed of a size that was typed', async ({ page }) => {
  await page.goto('/uk/');
  await page.getByLabel(uk.printer.maker).selectOption(uk.printer.custom);
  await page.getByLabel(uk.printer.model).selectOption({ label: 'Marlin' });
  await page.getByLabel(uk.printer.sides.width).fill('180');
  await page.getByLabel(uk.printer.sides.depth).fill('200,5');
  await page.getByLabel(uk.printer.sides.height).fill('170');
  await page.locator('input[type=file]').setInputFiles(BRACKET);
  await finish(page, uk.result.enough, uk.result.download);

  const { project } = await downloaded(page, uk.result.download);
  expect(project.settings).toMatchObject({
    printer_settings_id: 'MyMarlin 0.4 nozzle',
    printable_area: ['0x0', '180x0', '180x200.5', '0x200.5'],
    printable_height: '170',
    // the engine names the order of the print there, first
    different_settings_to_system: [expect.any(String), '', 'printable_area;printable_height'],
  });
  // 18 of them lie on a P1S by the slicers' own arrangement, on two thirds of its bed at least half as many
  expect(copiesOf(project)[0]).toBeGreaterThan(12);
});

test('a plain bed uses Sparrow', async ({ page, requests }) => {
  await page.goto('/');
  await page.getByLabel(en.printer.maker).selectOption('Creality');
  await page.getByLabel(en.printer.model).selectOption({ label: 'K1' });
  await page.locator('input[type=file]').setInputFiles(BRACKET);
  // the first layouts, without Sparrow, end at 23
  const copies = async () => parseInt((await page.getByRole('status').textContent())!, 10);
  await expect.poll(copies).toBeGreaterThan(23);
  await finish(page, en.result.enough, en.result.download);
  expect(requests.filter((url) => url.endsWith('.wasm'))).toHaveLength(1);
  const { project } = await downloaded(page, en.result.download);
  expect(project.settings.printer_settings_id).toBe('Creality K1 (0.4 nozzle)');
  expect(copiesOf(project)).toEqual([await copies()]);
});

test('a phone-sized window has no sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/uk/');
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(await overflow()).toBe(0);
  await page.locator('input[type=file]').setInputFiles([BRACKET, LID]);
  await expect(page.getByRole('button', { name: uk.result.download })).toBeEnabled();
  expect(await overflow()).toBe(0);
});

test.describe('with an ID for Google Analytics', () => {
  const [tag, collector] = ['https://www.googletagmanager.com', 'https://region1.google-analytics.com'];
  test.skip(!process.env.VITE_GA_ID, 'the site was built without one');
  test.use({ others: [tag, collector] });
  test('it starts after a yes, and the policy lets it', async ({ page, requests }) => {
    const toGoogle = () => requests.filter((url) => url.startsWith(tag) || url.startsWith(collector));
    // in place of Google's script, one that sends as that does
    await page.route(`${tag}/**`, (route) => route.fulfill({ contentType: 'text/javascript', body: `fetch('${collector}/g/collect', { method: 'POST', mode: 'no-cors' })` }));
    await page.route(`${collector}/**`, (route) => route.fulfill({ status: 204 }));
    await page.goto('/uk/');
    await expect(page.getByText(uk.consent.text)).toBeVisible();
    await page.locator('input[type=file]').setInputFiles(BRACKET);
    await finish(page, uk.result.enough, uk.result.download);
    expect(toGoogle()).toEqual([]);

    await page.getByRole('button', { name: uk.consent.yes, exact: true }).click();
    await expect.poll(toGoogle).toEqual([`${tag}/gtag/js?id=${process.env.VITE_GA_ID}`, `${collector}/g/collect`]);
    await expect(page.getByText(uk.consent.text)).toBeHidden();
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the text is there', async ({ page }) => {
    await page.goto('/uk/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(uk.title);
    for (const { question, answer } of uk.about.questions) {
      await expect(page.getByRole('heading', { name: question })).toBeVisible();
      await expect(page.getByText(answer)).toBeVisible();
    }
  });
});
