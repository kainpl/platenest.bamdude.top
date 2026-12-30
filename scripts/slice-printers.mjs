// Slices a project of the page for every printer of its list, with the command line of the installed slicers:
//
//   node scripts/slice-printers.mjs --report <file.json> [--studio <exe>] [--orca <exe>] [--maker creality.json] [--jobs 6]
//
// The first plate holds copies at the outermost places the layout uses, the second one a set of two different parts.
// That a slicer ends well does not prove the project: what it says of the first layer of each plate has to be the parts
// that were put there, by name, area and place. Bambu Lab's printers are sliced in both slicers, and a P1S once more with
// as many plates as a project may have. A custom printer is sliced with other beds too. A stopped run goes on where it
// was: what the report has as good is not sliced again.
//
// Printers whose preset cannot be sliced go into scripts/left-out.json by hand, with the reason.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { areaOf, boundsOf, outlineOf, place } from 'platenest';
import { withSize } from '../src/engine/custom.ts';
import { layouts, refusals } from '../src/engine/plan.ts';
import { MAX_PLATES, projectBytes } from '../src/engine/project.ts';
import { presetValues, projectSettings } from '../src/engine/settings.ts';
import { brimOf, skirtOf } from '../src/engine/skirt.ts';
import { nozzlesOf, zoneOf } from '../src/engine/zone.ts';
import { bracket, lid, meshOf } from '../tests/shapes.ts';

const { values: options } = parseArgs({
  options: {
    report: { type: 'string' },
    studio: { type: 'string', default: 'C:/Program Files/Bambu Studio/bambu-studio.exe' },
    orca: { type: 'string', default: 'C:/Program Files/OrcaSlicer/orca-slicer.exe' },
    maker: { type: 'string' },
    jobs: { type: 'string', default: '6' },
  },
});
if (!options.report) throw new Error('usage: node scripts/slice-printers.mjs --report <file.json> [--maker <file>] [--jobs 6]');

const PRINTERS = new URL('../public/printers/', import.meta.url);
const HEIGHT = 3;
const SPACING = 2;
const LIMIT = 120_000;
/** Beds for the custom printers besides their own. */
const SIZES = [{ width: 180, depth: 200.5, height: 170 }, { width: 420, depth: 350, height: 500 }];
const read = (name) => JSON.parse(readFileSync(new URL(name, PRINTERS), 'utf8'));

/** The bracket and the lid, small enough for some of each on the smallest plate. */
function partsFor(zone) {
  const free = zone.allowed.length ? boundsOf(zone.allowed.map((outer) => ({ outer, holes: [] }))) : [0, 0, zone.width, zone.depth];
  const scale = (0.27 * Math.min(free[2] - free[0], free[3] - free[1])) / 60;
  return [['bracket', bracket(HEIGHT)], ['lid', lid(HEIGHT)]].map(([name, triangles]) => {
    const mesh = meshOf(triangles.map((triangle) => triangle.map(([x, y, z]) => [x * scale, y * scale, z])));
    return { name, mesh, outline: outlineOf(mesh) };
  });
}

function bestOf(job) {
  let best = null;
  for (const found of layouts(job, refusals(job), null, () => performance.now())) best = found ?? best;
  return best;
}

/** The project of a printer and what has to be on its plates. */
function projectOf({ file, preset, nozzle, count = 2 }) {
  const machine = file.machine[preset];
  const zone = zoneOf(machine, nozzle);
  const parts = partsFor(zone);
  const job = { mode: 'fill', bed: zone, edge: skirtOf(presetValues(file, preset)), spacing: SPACING, turn: 90, straighten: true };
  const itemOf = ({ outline }) => ({ outline, height: HEIGHT, count: 1 });
  const full = bestOf({ ...job, parts: [itemOf(parts[0])] });
  const set = bestOf({ ...job, mode: 'count', parts: parts.map(itemOf) });
  if (!full || !set) return null;

  const bounds = (copy) => boundsOf(place(parts[copy.item].outline, copy));
  const outermost = [0, 1, 2, 3].map((side) => full.plates[0].toSorted((a, b) => (side < 2 ? 1 : -1) * (bounds(a)[side] - bounds(b)[side]))[0]);
  const plates = Array.from({ length: count }, (_, i) => (i % 2 ? set.plates[0] : [...new Set(outermost)]));
  const bed = [machine.printable_area].flat().flatMap((points) => points.split(',')).map((point) => point.split('x').map(Number));
  const [left, front] = [0, 1].map((axis) => Math.min(...bed.map((point) => point[axis])));
  const expected = plates.map((plate) => {
    const all = plate.map(bounds);
    const box = [0, 1, 2, 3].map((side) => Math[side < 2 ? 'min' : 'max'](...all.map((one) => one[side])) + (side % 2 ? front : left));
    return { names: [...new Set(plate.map(({ item }) => item))].toSorted().map((item) => ({ name: parts[item].name, area: areaOf(parts[item].outline) })), box };
  });
  return { bytes: projectBytes(parts, projectSettings(file, preset, nozzle), plates), expected, brim: brimOf(presetValues(file, preset)) };
}

function run(exe, args, cwd) {
  return new Promise((done) => {
    const child = spawn(exe, args, { windowsHide: true, cwd });
    let said = '';
    const hear = (data) => (said = (said + data).slice(-2000));
    child.stdout.on('data', hear);
    child.stderr.on('data', hear);
    const timer = setTimeout(() => child.kill(), LIMIT);
    child.on('error', (error) => done({ code: null, said: error.message }));
    child.on('close', (code) => {
      clearTimeout(timer);
      done({ code: code === null ? null : code | 0, said });
    });
  });
}

/** The entries of a ZIP that the slicer wrote, by name. */
async function entriesOf(path, wanted) {
  const bytes = readFileSync(path);
  const { inflateRawSync } = await import('node:zlib');
  const entries = {};
  const end = bytes.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'));
  for (let at = bytes.readUInt32LE(end + 16), left = bytes.readUInt16LE(end + 10); left > 0; left--) {
    const [nameLength, extra, comment] = [28, 30, 32].map((offset) => bytes.readUInt16LE(at + offset));
    const name = bytes.toString('utf8', at + 46, at + 46 + nameLength);
    if (wanted(name)) {
      const from = bytes.readUInt32LE(at + 42);
      const start = from + 30 + bytes.readUInt16LE(from + 26) + bytes.readUInt16LE(from + 28);
      const data = bytes.subarray(start, start + bytes.readUInt32LE(at + 20));
      entries[name] = bytes.readUInt16LE(at + 10) === 0 ? data : inflateRawSync(data);
    }
    at += 46 + nameLength + extra + comment;
  }
  return entries;
}

/** What is wrong with a sliced plate, or null. */
function faultOf(plate, { names, box }, brim) {
  const found = Object.fromEntries(plate.bbox_objects.map(({ name, area }) => [name, area]));
  for (const { name, area } of names) {
    if (!(name in found)) return `no ${name} on the plate, but ${Object.keys(found)}`;
    if (Math.abs(found[name] - area) > 0.05 * area) return `${name} has ${Math.round(found[name])} mm² and not ${Math.round(area)}`;
  }
  // not `bbox_all`: that one has the skirt in it; the brim is in both
  const all = [0, 1, 2, 3].map((side) => Math[side < 2 ? 'min' : 'max'](...plate.bbox_objects.map(({ bbox }) => bbox[side])));
  const off = Math.max(...box.map((side, i) => Math.abs(side - all[i])));
  return off > 1 + brim ? `the parts are ${off.toFixed(1)} mm from where they were put: ${all.map(Math.round)} and not ${box.map(Math.round)}` : null;
}

async function slice({ exe, ...task }, folder) {
  const project = projectOf(task);
  if (!project) return 'the parts do not fit on the plate';
  const out = join(folder, 'out');
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(folder, 'data'), { recursive: true });
  mkdirSync(out);
  const input = join(folder, 'in.3mf');
  writeFileSync(input, project.bytes);
  const { code, said } = await run(exe, ['--datadir', join(folder, 'data'), '--slice', '0', '--debug', '1', '--outputdir', out, '--export-3mf', 'out.3mf', input], folder);
  if (code !== 0) {
    const result = join(out, 'result.json');
    const why = existsSync(result) ? JSON.parse(readFileSync(result, 'utf8')).error_string : said.trim().split('\n').slice(-2).join(' ');
    return code === null ? `stopped after ${LIMIT / 1000} s ${said}` : `exit ${code}: ${why}`;
  }
  const codes = readdirSync(out).filter((name) => name.endsWith('.gcode'));
  if (codes.length !== project.expected.length) return `${codes.length} plates sliced`;
  const plates = await entriesOf(join(out, 'out.3mf'), (name) => /^Metadata\/plate_\d+\.json$/.test(name));
  for (const [i, expected] of project.expected.entries()) {
    const plate = plates[`Metadata/plate_${i + 1}.json`];
    const fault = plate ? faultOf(JSON.parse(plate.toString('utf8')), expected, project.brim) : 'nothing said about the plate';
    if (fault) return `plate ${i + 1}: ${fault}`;
  }
  return null;
}

const report = resolve(options.report);
mkdirSync(dirname(report), { recursive: true });
const results = existsSync(report) ? JSON.parse(readFileSync(report, 'utf8')) : {};
const save = () => {
  writeFileSync(`${report}.new`, `${JSON.stringify(results, null, 1)}\n`);
  renameSync(`${report}.new`, report);
};

const tasks = [];
for (const maker of read('index.json').makers) {
  if (options.maker && maker.file !== options.maker) continue;
  const file = read(maker.file);
  for (const model of maker.models) {
    const slicers = maker.slicer === 'bambu' ? ['studio', ...(model.studioOnly ? [] : ['orca'])] : ['orca'];
    for (const { preset } of model.printers) {
      const nozzles = nozzlesOf(file.machine[preset]);
      for (const nozzle of nozzles > 1 ? Array.from({ length: nozzles }, (_, i) => i + 1) : [null]) {
        for (const slicer of slicers) {
          const key = `${slicer}: ${preset}${nozzle ? `, nozzle ${nozzle}` : ''}`;
          if (results[key] !== 'ok') tasks.push({ key, exe: options[slicer], file, preset, nozzle });
          for (const size of maker.custom ? SIZES : []) {
            const sized = `${key}, ${Object.values(size).join(' × ')} mm`;
            if (results[sized] !== 'ok') tasks.push({ key: sized, exe: options[slicer], file: withSize(file, preset, size), preset, nozzle });
          }
        }
      }
    }
  }
}

if (!options.maker || options.maker === 'bambu-lab.json') {
  for (const slicer of ['studio', 'orca']) {
    const key = `${slicer}: ${MAX_PLATES} plates`;
    if (results[key] !== 'ok') tasks.push({ key, exe: options[slicer], file: read('bambu-lab.json'), preset: 'Bambu Lab P1S 0.4 nozzle', nozzle: null, count: MAX_PLATES });
  }
}

const total = tasks.length;
const started = Date.now();
let done = 0;
let bad = 0;
console.log(`${total} to slice`);
await Promise.all(
  Array.from({ length: Number(options.jobs) }, async (_, i) => {
    const folder = join(tmpdir(), `platenest-slice-${process.pid}-${i}`);
    for (let task = tasks.shift(); task; task = tasks.shift()) {
      let fault;
      try {
        fault = await slice(task, folder);
      } catch (error) {
        fault = `${error}`;
      }
      results[task.key] = fault ?? 'ok';
      save();
      if (fault) console.log(`${task.key}: ${fault}`);
      if (fault) bad++;
      if (++done % 50 === 0) console.log(`${done} of ${total}, ${bad} bad, ${Math.round((Date.now() - started) / 1000)} s`);
    }
    rmSync(folder, { recursive: true, force: true });
  }),
);
console.log(`done: ${done - bad} good, ${bad} bad, ${Math.round((Date.now() - started) / 1000)} s`);
