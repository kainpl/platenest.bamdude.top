// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from '../src/ui/App.tsx';
import { stlFile, stubPage } from './page.ts';
import { bracket, lid, prism } from './shapes.ts';

let missing: Set<string>;
let renamed: Map<string, string>;
let changeIndex: (index: string) => string;
beforeEach(() => {
  localStorage.clear();
  changeIndex = (index) => index;
  ({ missing, renamed } = stubPage(undefined, undefined, (index) => changeIndex(index)));
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const user = userEvent.setup({ applyAccept: false });
const add = (...files: File[]) => user.upload(screen.getByLabelText('Choose STL files'), files);
const rowOf = async (name: string) => (await screen.findByText(name)).closest('li')!;
const choose = (label: string, option: string) => user.selectOptions(screen.getByLabelText(label), option);
const ready = async () => {
  render(<App locale="en" />);
  await screen.findByRole('option', { name: 'Creality' });
};
const found = (text: RegExp) => screen.findByText(text, {}, { timeout: 8000 });
const DOWNLOAD = /Download the project/;

test('one part in "fill" has no count field; two have, and start at 1', async () => {
  await ready();
  await add(stlFile('bracket.stl', bracket()));
  expect(within(await rowOf('bracket.stl')).queryByRole('textbox')).toBeNull();
  await add(stlFile('lid.stl', lid()));
  await rowOf('lid.stl');
  expect(screen.getByLabelText('bracket.stl in a set')).toHaveValue('1');
  expect(screen.getByLabelText('lid.stl in a set')).toHaveValue('1');
});

test('the count of a set and the wanted number are separate', async () => {
  await ready();
  await add(stlFile('bracket.stl', bracket()), stlFile('lid.stl', lid()));
  await rowOf('lid.stl');
  await user.click(screen.getByLabelText('This many copies'));
  await user.clear(screen.getByLabelText('Copies of lid.stl'));
  await user.type(screen.getByLabelText('Copies of lid.stl'), '60');
  await user.click(screen.getByLabelText('Fill a plate'));
  expect(screen.getByLabelText('lid.stl in a set')).toHaveValue('1');
  await user.click(screen.getByLabelText('This many copies'));
  expect(screen.getByLabelText('Copies of lid.stl')).toHaveValue('60');
});

test('a part shows its size and turns', async () => {
  await ready();
  await add(stlFile('bracket.stl', bracket()));
  const row = await rowOf('bracket.stl');
  expect(await within(row).findByText('60 × 50 × 10 mm')).toBeInTheDocument();
  await user.selectOptions(within(row).getByLabelText('Orientation of bracket.stl'), 'Turn 90° about X');
  expect(await within(row).findByText('60 × 10 × 50 mm')).toBeInTheDocument();
});

test('the nozzle choice shows for H2D and not for P1S', async () => {
  await ready();
  expect(screen.getByLabelText('Model')).toHaveDisplayValue('P1S');
  expect(screen.queryByLabelText('Print with')).toBeNull();
  await choose('Model', 'H2D');
  expect(await screen.findByLabelText('Print with')).toHaveDisplayValue('Left nozzle');
});

test('another model keeps the nozzle size when it can', async () => {
  await ready();
  await choose('Nozzle size', '0.6 mm');
  await choose('Model', 'A1');
  expect(screen.getByLabelText('Nozzle size')).toHaveDisplayValue('0.6 mm');
  await choose('Maker', 'Creality');
  expect(screen.getByLabelText('Maker')).toHaveDisplayValue('Creality');
});

const CUSTOM = 'Custom printer (your bed size)';
const type = async (label: string, text: string) => {
  await user.clear(screen.getByLabelText(label));
  await user.type(screen.getByLabelText(label), text);
};

test('a custom printer takes the size of its bed, others have no such fields', async () => {
  await ready();
  expect(screen.queryByLabelText('Width X, mm')).toBeNull();
  await choose('Maker', CUSTOM);
  // what the slicer's own profile says
  expect(await screen.findByLabelText('Width X, mm')).toHaveValue('250');
  expect(screen.getByLabelText('Height Z, mm')).toHaveValue('250');
  await add(stlFile('bracket.stl', bracket()));
  await found(/^\d+ copies on a plate/);

  await type('Width X, mm', '120');
  await type('Depth Y, mm', '110,5');
  expect(screen.getByText(/^120 × 110\.5 mm from above/)).toBeInTheDocument();
  await found(/^\d copies on a plate/);
  expect(screen.getByText(/^The project carries a general profile/)).toBeInTheDocument();

  // the bed is the person's, whatever firmware runs it
  await choose('Model', 'Marlin');
  expect(screen.getByLabelText('Width X, mm')).toHaveValue('120');
  await choose('Maker', 'Creality');
  expect(screen.queryByLabelText('Width X, mm')).toBeNull();
  await found(/^\d\d copies on a plate/);
  expect(screen.queryByText(/^The project carries a general profile/)).toBeNull();
});

test('a part taller than a custom printer prints is refused by the height that was typed', async () => {
  await ready();
  await choose('Maker', CUSTOM);
  await screen.findByLabelText('Height Z, mm');
  await add(stlFile('mast.stl', bracket(300)));
  expect(await within(await rowOf('mast.stl')).findByText(/Too tall: .*250 mm/, {}, { timeout: 5000 })).toBeInTheDocument();
  await type('Height Z, mm', '400');
  await found(/^\d+ copies/);
});

test('a bed of no size is named, and nothing is laid out with a guess', async () => {
  await ready();
  await choose('Maker', CUSTOM);
  await screen.findByLabelText('Width X, mm');
  await add(stlFile('bracket.stl', bracket()));
  await found(/^\d+ copies/);
  await type('Width X, mm', '5');
  expect(screen.getByLabelText('Width X, mm')).toHaveAccessibleDescription('A number from 50 to 2000');
  expect(screen.getByLabelText('Depth Y, mm')).toBeValid();
  // the last bed that was one stays in the picture
  expect(screen.getByText(/^250 × 250 mm from above/)).toBeInTheDocument();
  expect(screen.getByText('Correct the marked number to get a layout.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: DOWNLOAD })).toBeNull();
});

test('"straighten" is off and disabled unless turns are by 90°, and comes back', async () => {
  await ready();
  const box = screen.getByLabelText('Straighten parts');
  expect(box).toBeChecked();
  await choose('Turns', 'Only by 180°');
  expect(box).not.toBeChecked();
  expect(box).toBeDisabled();
  await choose('Turns', 'By 90°');
  expect(box).toBeChecked();
  expect(box).toBeEnabled();
});

test('a spacing that is no number is named, and nothing is laid out with a guess', async () => {
  await ready();
  await add(stlFile('bracket.stl', bracket()));
  await found(/^\d+ copies/);
  const field = screen.getByLabelText('Spacing, mm');
  await user.clear(field);
  await user.type(field, 'abc');
  expect(field).toBeInvalid();
  expect(field).toHaveAccessibleDescription(/from 0 to 50/);
  expect(screen.queryByText(/^\d+ copies/)).toBeNull();
  await user.clear(field);
  await user.type(field, '1,5');
  expect(field).toBeValid();
  await found(/^\d+ copies/);
});

test('a bad file is named with its reason, the good one stays', async () => {
  await ready();
  await add(stlFile('empty.stl', []), stlFile('lid.stl', lid()));
  expect(await screen.findByText('empty.stl')).toBeInTheDocument();
  expect(screen.getByText(/There are no triangles in it/)).toBeInTheDocument();
  await rowOf('lid.stl');
  await found(/^\d+ copies/);
});

test('a bad file added to a finished layout leaves it as it is', async () => {
  await ready();
  await add(stlFile('lid.stl', lid()));
  await found(/^\d+ copies on a plate/);
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Enough' })).toBeNull(), { timeout: 15000 });
  const said: string[] = [];
  const status = screen.getAllByRole('status').find((element) => /copies/.test(element.textContent))!;
  const watch = new MutationObserver(() => said.push(status.textContent));
  watch.observe(status, { childList: true, characterData: true, subtree: true });
  await add(stlFile('empty.stl', []));
  await screen.findByText(/There are no triangles in it/);
  await new Promise((done) => setTimeout(done, 600)); // longer than the page waits before a search
  watch.disconnect();
  expect(said).toEqual([]);
  expect(screen.queryByRole('button', { name: 'Enough' })).toBeNull();
  expect(screen.getByRole('button', { name: DOWNLOAD })).toBeInTheDocument();
});

test('a part too tall for this printer says so in its row, and no longer after a printer change', async () => {
  await ready();
  await add(stlFile('mast.stl', bracket(300)));
  const row = await rowOf('mast.stl');
  expect(await within(row).findByText(/Too tall: .*250 mm/, {}, { timeout: 5000 })).toBeInTheDocument();
  await choose('Model', 'H2S');
  await waitFor(() => expect(within(row).queryByText(/Too tall/)).toBeNull());
  await found(/^\d+ copies/);
});

test('a part that is too large only for the free edge says so', async () => {
  await ready();
  await choose('Model', 'A1');
  await add(stlFile('tile.stl', prism([[0, 0], [255, 0], [255, 255], [0, 255]], 5, 0)));
  const row = await rowOf('tile.stl');
  expect(await within(row).findByText(/1 mm along the edge of the plate stays free\. Lower the spacing/, {}, { timeout: 5000 })).toBeInTheDocument();
  const field = screen.getByLabelText('Spacing, mm');
  expect(field).toHaveAccessibleDescription(/half of it/i);
  await user.clear(field);
  await user.type(field, '1');
  await found(/^1 copy on a plate/);
});

test('less spacing is not offered where the strip for the skirt is what lacks', async () => {
  await ready();
  await choose('Maker', 'Anker');
  await choose('Nozzle size', '0.2 mm');
  await add(stlFile('tile.stl', prism([[0, 0], [230, 0], [230, 230], [0, 230]], 5, 0)));
  const row = await rowOf('tile.stl');
  expect(await within(row).findByText(/4\.5 mm along the edge of the plate stays free\. Turn the part or choose another printer/, {}, { timeout: 5000 })).toBeInTheDocument();
});

test('with no part that fits there is a message and no download', async () => {
  await ready();
  await add(stlFile('mast.stl', bracket(300)));
  await found(/None of these parts fits/);
  expect(screen.queryByRole('button', { name: DOWNLOAD })).toBeNull();
});

test('the 51st part is left out', async () => {
  await ready();
  await add(...Array.from({ length: 51 }, (_, i) => stlFile(`part ${i + 1}.stl`, lid())));
  await rowOf('part 50.stl');
  expect(screen.queryByText('part 51.stl')).toBeNull();
  expect(screen.getByText(/At most 50 different parts/)).toBeInTheDocument();
});

test('more than 1000 copies are refused, in one part and together', async () => {
  await ready();
  await add(stlFile('bracket.stl', bracket()), stlFile('lid.stl', lid()));
  await rowOf('lid.stl');
  await user.click(screen.getByLabelText('This many copies'));
  const [first, second] = [screen.getByLabelText('Copies of bracket.stl'), screen.getByLabelText('Copies of lid.stl')];
  await user.clear(first);
  await user.type(first, '1001');
  expect(first).toHaveAccessibleDescription(/from 1 to 1000/);
  await user.clear(first);
  await user.type(first, '600');
  expect(first).toBeValid();
  await user.clear(second);
  await user.type(second, '401');
  expect(screen.getByText(/At most 1000 copies together/)).toBeInTheDocument();
});

test('the printer file that does not load offers "Try again" and keeps the parts', async () => {
  missing.add('creality.json');
  await ready();
  await add(stlFile('lid.stl', lid()));
  await rowOf('lid.stl');
  await choose('Maker', 'Creality');
  const again = await screen.findByRole('button', { name: 'Try again' });
  expect(screen.getByText('lid.stl')).toBeInTheDocument();
  missing.clear();
  await user.click(again);
  await found(/^\d+ copies/);
  expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
});

test('the list of printers that does not load offers "Try again"', async () => {
  missing.add('index.json');
  render(<App locale="en" />);
  const again = await screen.findByRole('button', { name: 'Try again' });
  missing.clear();
  await user.click(again);
  await screen.findByRole('option', { name: 'Creality' });
});

test('a printer that its maker\'s file does not have is no endless wait', async () => {
  renamed.set('creality.json', 'dremel.json');
  await ready();
  await choose('Maker', 'Creality');
  expect(await screen.findByText(/The printer profile did not load/)).toBeInTheDocument();
});

test.each(['still has', 'no longer has'])('"Try again" keeps the page when the new list %s the printer', async (has) => {
  renamed.set('creality.json', 'dremel.json');
  await ready();
  await add(stlFile('lid.stl', lid()));
  await rowOf('lid.stl');
  await choose('Maker', 'Creality');
  const again = await screen.findByRole('button', { name: 'Try again' });
  renamed.clear();
  if (has === 'no longer has') {
    changeIndex = (text) => {
      const index = JSON.parse(text) as { makers: { name: string }[] };
      return JSON.stringify({ ...index, makers: index.makers.filter(({ name }) => name !== 'Creality') });
    };
  }
  await user.click(again);
  await screen.findByRole('option', { name: 'Anycubic' });
  expect(screen.getByLabelText('Maker')).toHaveDisplayValue(has === 'still has' ? 'Creality' : 'Bambu Lab');
  expect(screen.getByText('lid.stl')).toBeInTheDocument();
  await found(/^\d+ copies/);
  expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
});

test('the form comes back with the page, the parts do not', async () => {
  await ready();
  await choose('Model', 'H2D');
  await choose('Turns', 'Do not turn');
  await add(stlFile('lid.stl', lid()));
  await rowOf('lid.stl');
  document.body.innerHTML = '';
  await ready();
  expect(screen.getByLabelText('Model')).toHaveDisplayValue('H2D');
  expect(screen.getByLabelText('Turns')).toHaveDisplayValue('Do not turn');
  expect(screen.queryByText('lid.stl')).toBeNull();
});

test('the bed of a custom printer comes back with the page', async () => {
  await ready();
  await choose('Maker', CUSTOM);
  await screen.findByLabelText('Width X, mm');
  await type('Width X, mm', '330');
  document.body.innerHTML = '';
  await ready();
  expect(screen.getByLabelText('Maker')).toHaveDisplayValue(CUSTOM);
  expect(await screen.findByLabelText('Width X, mm')).toHaveValue('330');
  expect(screen.getByLabelText('Depth Y, mm')).toHaveValue('250');
});

test('a printer whose profile draws a skirt keeps room for it, and the page says so', async () => {
  await ready();
  expect(screen.queryByText(/draws a skirt/)).toBeNull();
  await choose('Maker', 'Creality');
  await choose('Model', 'Ender-3 Max');
  expect(await screen.findByText(/A strip of [\d.]+ mm along the edge stays free: .+ draws a skirt there\./)).toBeInTheDocument();
  await add(stlFile('bracket.stl', bracket()));
  await found(/^\d+ copies on a plate/);
  // a corner of the first copy, with half the spacing beyond the strip
  const [x] = /translate\(([\d.]+)/.exec(document.querySelector('use')!.getAttribute('transform')!)!.slice(1).map(Number);
  expect(x).toBeGreaterThan(6);
});

test('a printer whose profile draws a brim says how much spacing that takes', async () => {
  await ready();
  await add(stlFile('bracket.stl', bracket()));
  await found(/^\d+ copies on a plate/);
  expect(screen.getByText(/^Brims and supports are not counted/)).toBeInTheDocument();
  await choose('Maker', 'Anycubic');
  await choose('Model', 'Kobra 2 Neo');
  expect(await found(/^The profile of this printer draws a brim of 5\.2 mm around every part\. Raise the spacing to 10\.3 mm/)).toBeInTheDocument();
  expect(screen.queryByText(/^Brims and supports are not counted/)).toBeNull();
});

test('files dropped anywhere on the page are added, and a part can be removed', async () => {
  await ready();
  const dataTransfer = { types: ['Files'], files: [stlFile('lid.stl', lid())] };
  fireEvent.dragOver(document.body, { dataTransfer });
  expect(screen.getByText('Drop the files to add them')).toBeInTheDocument();
  fireEvent.drop(document.body, { dataTransfer });
  await rowOf('lid.stl');
  expect(screen.queryByText('Drop the files to add them')).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Remove lid.stl' }));
  expect(screen.queryByText('lid.stl')).toBeNull();
});
