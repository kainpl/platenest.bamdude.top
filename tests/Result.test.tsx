// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Placement } from 'platenest';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { fileNameOf } from '../src/engine/project.ts';
import { projectSettings } from '../src/engine/settings.ts';
import { texts } from '../src/text/index.ts';
import type { PageJob } from '../src/ui/job.ts';
import { Result } from '../src/ui/Result.tsx';
import type { LayoutState } from '../src/ui/useLayout.ts';
import { makerFile } from './makers.ts';

const PRESET = 'Bambu Lab P1S 0.4 nozzle';
const file = makerFile('bambu-lab.json');
const outline = [{ outer: [[0, 0], [10, 0], [10, 10]] as [number, number][], holes: [] }];
const plate = (copies: number, item = 0): Placement[] => Array.from({ length: copies }, (_, i) => ({ item, x: 12 * i, y: 5, angle: 0 }));

const job = (values: Partial<PageJob> = {}): PageJob => ({
  mode: 'fill',
  parts: [{ outline, height: 10, count: 1 }],
  bed: { width: 256, depth: 256 },
  edge: 0,
  spacing: 2,
  turn: 90,
  straighten: true,
  files: [{ id: 'a', name: 'bracket' }],
  printer: { file, preset: PRESET, nozzle: null, studioOnly: false, custom: false },
  ...values,
});
const layout = (plates: Placement[][], values: Partial<LayoutState<PageJob>> = {}): LayoutState<PageJob> => ({
  status: 'done',
  refused: [null],
  found: { plates, copies: plates.flat().length },
  job: job(),
  enough: vi.fn(),
  ...values,
});
const save = vi.fn<(...asked: unknown[]) => Promise<Uint8Array>>();
const show = (state: LayoutState<PageJob>, waiting: 'empty' | 'reading' | 'printer' | 'wrong' | null = null) => (
  <Result t={texts.en.result} locale="en" layout={state} bed={null} edge={0} waiting={waiting} save={save} />
);
const DOWNLOAD = /Download the project/;
const user = userEvent.setup();
const saved: { name: string; href: string }[] = [];

beforeEach(() => {
  save.mockReset().mockResolvedValue(new Uint8Array([1, 2, 3]));
  saved.length = 0;
  URL.createObjectURL = vi.fn(() => 'blob:file');
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    saved.push({ name: this.download, href: this.href });
  });
});
afterEach(() => {
  vi.restoreAllMocks();
});

test('before the first part there is an empty plate and what to do', () => {
  render(show(layout([], { status: 'idle', found: null, job: null }), 'empty'));
  expect(screen.getByRole('status')).toHaveTextContent('Add a part to see how many fit');
  expect(screen.getByRole('img', { name: /Empty plate/ })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: DOWNLOAD })).toBeNull();
  expect(screen.queryByRole('link', { name: 'Meet BamDude' })).toBeNull();
});

test('every plate is counted and can be seen', async () => {
  const full = plate(34);
  render(show(layout([full, full, plate(2)], { job: job({ mode: 'count' }) })));
  expect(screen.getByRole('status')).toHaveTextContent('70 copies on 3 plates');
  expect(screen.getByText('Plate 1 of 3')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Previous plate' })).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Next plate' }));
  expect(screen.getByRole('img', { name: 'Plate 2 of 3: 34 copies' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Next plate' }));
  expect(screen.getByRole('img', { name: 'Plate 3 of 3: 2 copies' }).querySelectorAll('use')).toHaveLength(2);
  expect(screen.getByRole('button', { name: 'Next plate' })).toBeDisabled();
});

test('one plate has no arrows; sets are counted', () => {
  const parts = [{ outline, height: 10, count: 1 }, { outline, height: 10, count: 2 }];
  const files = [{ id: 'a', name: 'bracket' }, { id: 'b', name: 'lid' }];
  render(show(layout([[...plate(13), ...plate(26, 1)]], { refused: [null, null], job: job({ parts, files }) })));
  expect(screen.getByRole('status')).toHaveTextContent('39 copies on a plate, 13 full sets');
  expect(screen.queryByRole('button', { name: 'Next plate' })).toBeNull();
});

test('while the search goes on it can be ended', async () => {
  const state = layout([plate(3)], { status: 'working' });
  const { rerender } = render(show(state));
  expect(screen.getByText('Looking for one more…')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Enough' }));
  expect(state.enough).toHaveBeenCalledOnce();
  rerender(show({ ...state, status: 'done' }));
  expect(screen.queryByRole('button', { name: 'Enough' })).toBeNull();
});

test('a wanted number is searched for fewer plates, and many parts are said to take long', () => {
  const { rerender } = render(show(layout([plate(3), plate(3)], { status: 'working', job: job({ mode: 'count' }) })));
  expect(screen.getByText('Looking for fewer plates…')).toBeInTheDocument();
  rerender(show(layout([plate(3)], { status: 'working', job: job({ mode: 'count' }) })));
  expect(screen.getByText('Looking for a tighter layout…')).toBeInTheDocument();
  const many = Array.from({ length: 11 }, () => ({ outline, height: 10, count: 1 }));
  rerender(show(layout([], { status: 'working', found: null, job: job({ mode: 'count', parts: many }) })));
  expect(screen.getByRole('status')).toHaveTextContent(/With this many different parts it can take a minute or two/);
  rerender(show(layout([], { status: 'working', found: null })));
  expect(screen.getByRole('status')).toHaveTextContent(/^Looking for a layout…$/);
});

test('the file is made from the layout on the screen', async () => {
  const state = layout([plate(3)], { job: job({ printer: { file, preset: 'Bambu Lab H2D 0.4 nozzle', nozzle: 2, studioOnly: false, custom: false } }) });
  render(show(state));
  await user.click(screen.getByRole('button', { name: DOWNLOAD }));
  expect(save).toHaveBeenCalledExactlyOnceWith(state.job!.files, projectSettings(file, 'Bambu Lab H2D 0.4 nozzle', 2), state.found!.plates);
  await waitFor(() => expect(saved).toEqual([{ name: 'bracket – 3.3mf', href: 'blob:file' }]));
});

test('while the file is made the button says so and cannot be pressed twice', async () => {
  let resolve: (bytes: Uint8Array) => void;
  save.mockReturnValue(new Promise((done) => (resolve = done)));
  render(show(layout([plate(3)])));
  await user.click(screen.getByRole('button', { name: DOWNLOAD }));
  const button = screen.getByRole('button', { name: 'Preparing the file…' });
  await user.click(button);
  expect(save).toHaveBeenCalledOnce();
  resolve!(new Uint8Array(1));
  expect(await screen.findByRole('button', { name: DOWNLOAD })).toBeEnabled();
});

test('a file that cannot be made is said, and can be asked for again', async () => {
  save.mockRejectedValueOnce(new Error('crashed'));
  render(show(layout([plate(3)])));
  await user.click(screen.getByRole('button', { name: DOWNLOAD }));
  expect(await screen.findByText(/The file could not be made/)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: DOWNLOAD }));
  await waitFor(() => expect(saved).toHaveLength(1));
  expect(screen.queryByText(/The file could not be made/)).toBeNull();
});

test('H3C says that only Bambu Studio knows it', () => {
  const { rerender } = render(show(layout([plate(3)])));
  expect(screen.queryByText(/OrcaSlicer does not have this printer/)).toBeNull();
  rerender(show(layout([plate(3)], { job: job({ printer: { file, preset: PRESET, nozzle: null, studioOnly: true, custom: false } }) })));
  expect(screen.getByText(/OrcaSlicer does not have this printer/)).toBeInTheDocument();
});

test.each([
  ['nothing', [null], 'This many copies'],
  ['nothing', ['too_tall'], 'None of these parts fits'],
  ['unsafe', [null], 'did not pass the final check'],
  ['crashed', [], 'out of memory'],
] as const)('%s with %j says "%s" and gives no file', (status, refused, text) => {
  render(show(layout([], { status, refused: [...refused], found: null })));
  expect(screen.getByRole('status')).toHaveTextContent(text);
  expect(screen.queryByRole('button', { name: DOWNLOAD })).toBeNull();
});

test('a project takes 36 plates at most: more crash both slicers', () => {
  const plates = (count: number) => Array.from({ length: count }, () => plate(1));
  const { rerender } = render(show(layout(plates(36), { job: job({ mode: 'count' }) })));
  expect(screen.getByRole('button', { name: DOWNLOAD })).toBeInTheDocument();
  rerender(show(layout(plates(37), { job: job({ mode: 'count' }) })));
  expect(screen.getByText(/37 plates.* at most 36/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: DOWNLOAD })).toBeNull();
});

test('sets with a part left out are not called full', () => {
  const parts = [{ outline, height: 10, count: 1 }, { outline, height: 400, count: 2 }, { outline, height: 10, count: 1 }];
  const files = ['bracket', 'mast', 'lid'].map((name) => ({ id: name, name }));
  render(show(layout([[...plate(13), ...plate(13, 2)]], { refused: [null, 'too_tall', null], job: job({ parts, files }) })));
  expect(screen.getByRole('status')).toHaveTextContent(/^26 copies on a plate$/);
});

test('what the profile draws around the parts is said before the button', () => {
  const kobra = { file: makerFile('anycubic.json'), preset: 'Anycubic Kobra 2 Neo 0.4 nozzle', nozzle: null, studioOnly: false, custom: false };
  const { rerender } = render(show(layout([plate(3)], { job: job({ printer: kobra }) })));
  const brim = screen.getByText(/draws a brim/);
  expect(brim.compareDocumentPosition(screen.getByRole('button', { name: DOWNLOAD })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(screen.queryByText(/makes supports/)).toBeNull();
  const supported = { ...file, process: { ...file.process, [file.presets[PRESET]!.process]: { ...file.process[file.presets[PRESET]!.process]!, enable_support: '1' } } };
  rerender(show(layout([plate(3)], { job: job({ printer: { file: supported, preset: PRESET, nozzle: null, studioOnly: false, custom: false } }) })));
  expect(screen.getByText(/The profile of this printer makes supports/)).toBeInTheDocument();
  expect(screen.queryByText(/^Brims and supports are not counted/)).toBeNull();
});

test('the way to BamDude comes with a layout, in the language of the page', () => {
  render(<Result t={texts.uk.result} locale="uk" layout={layout([plate(3)])} bed={null} edge={0} waiting={null} save={save} />);
  expect(screen.getByRole('link', { name: 'Познайомитися з BamDude' })).toHaveAttribute(
    'href',
    'https://bamdude.top/uk/?utm_source=platenest&utm_medium=tool&utm_campaign=result',
  );
});

test('the name of the file', () => {
  expect(fileNameOf('Кришка <v2>: "a/b"', 34)).toBe('Кришка _v2__ _a_b_ – 34.3mf');
});
