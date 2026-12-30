// The printers of the page, from the profiles of Bambu Studio and OrcaSlicer:
//
//   node scripts/printers.mjs --studio <BambuStudio checkout> --orca <OrcaSlicer checkout>
//
// Bambu Lab's come from Bambu Studio, everybody else's from OrcaSlicer. Of a slicer's profiles only what the page needs
// is kept: every printer with a nozzle, and the process and the filament its maker starts it with. Names stay as they
// are, because the slicers find a preset by its name.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const { values: options } = parseArgs({ options: { studio: { type: 'string' }, orca: { type: 'string' } } });
if (!options.studio || !options.orca) throw new Error('usage: node scripts/printers.mjs --studio <checkout> --orca <checkout>');

const OUT = fileURLToPath(new URL('../public/printers/', import.meta.url));
/** Presets that did not slice, with the reason: scripts/slice-printers.mjs finds them. */
const broken = JSON.parse(readFileSync(new URL('./left-out.json', import.meta.url), 'utf8'));
/** About the preset, not a setting of it. `filament_id` stays: the project names the filament by it. */
const LEFT_OUT = new Set([
  'name', 'inherits', 'from', 'type', 'setting_id', 'base_id', 'instantiation', 'description', 'include',
  // a project of this site runs nothing on the person's computer; the makers name no script either, one of them an empty one
  'post_process',
  // the addresses of the makers' own printers
  'print_host', 'print_host_webui', 'printhost_apikey', 'printhost_authorization_type', 'printhost_cafile', 'printhost_password',
  'printhost_port', 'printhost_ssl_ignore_revoke', 'printhost_user',
  'compatible_printers', 'compatible_printers_condition', 'compatible_prints', 'compatible_prints_condition',
]);
const AREAS = ['printable_area', 'bed_exclude_area', 'wrapping_exclude_area'];
/** The plates by their number in BedType: some profiles still write that. */
const PLATES = ['', 'Cool Plate', 'Engineering Plate', 'High Temp Plate', 'Textured PEI Plate', 'Textured Cool Plate', 'Supertack Plate'];
/** OrcaSlicer's printers for a machine that has no preset. The page asks for the size of their bed. */
const CUSTOM = 'Custom';
/** Presets of these that name nothing to start with: what the others start with. */
const UNNAMED = { 'MyMarlin 0.4 nozzle': { process: '0.20mm Standard @MyMarlin', filament: 'Generic PLA @System' } };
/** Shared by all makers of OrcaSlicer. */
const LIBRARY = 'OrcaFilamentLibrary';

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const byName = (a, b) => collator.compare(a.name, b.name) || (a.name < b.name ? -1 : 1);
const read = (path) => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
/** A list of names; some profiles write it as one line. */
const list = (value) => (Array.isArray(value) ? value : (value ?? '').split(';').map((name) => name.trim()).filter(Boolean));
const versionOf = (checkout) => execFileSync('git', ['-C', checkout, 'describe', '--tags', '--exact-match'], { encoding: 'utf8' }).trim();

/** Every maker of a slicer: its name and its profiles by kind and name. */
function readMakers(checkout) {
  const root = join(checkout, 'resources', 'profiles');
  const makers = new Map();
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || !existsSync(join(root, `${entry.name}.json`))) continue;
    const about = read(join(root, `${entry.name}.json`));
    const kind = (key) => new Map((about[key] ?? []).map(({ name, sub_path }) => [name, join(root, entry.name, sub_path)]));
    makers.set(entry.name, {
      name: about.name,
      models: kind('machine_model_list'),
      machine: kind('machine_list'),
      process: kind('process_list'),
      filament: kind('filament_list'),
    });
  }
  return makers;
}

/** A preset with everything it inherits, or null when a link of the chain is missing. */
function flatten(makers, maker, kind, name) {
  const path = makers.get(maker)?.[kind].get(name) ?? makers.get(LIBRARY)?.[kind].get(name);
  if (!path || !existsSync(path)) return null;
  if (!flat.has(`${maker} ${path}`)) flat.set(`${maker} ${path}`, flattened(makers, maker, kind, path));
  return flat.get(`${maker} ${path}`);
}

const flat = new Map();
function flattened(makers, maker, kind, path) {
  const own = read(path);
  const whole = {};
  if (own.inherits) {
    const parent = flatten(makers, maker, kind, own.inherits);
    if (!parent) return null;
    Object.assign(whole, parent);
  }
  for (const part of list(own.include)) {
    const included = flatten(makers, maker, kind, part);
    if (!included) return null;
    Object.assign(whole, included);
  }
  return Object.assign(whole, own);
}

/** Whether a process or a filament is made for a printer. */
function fits(preset, name, machine) {
  const printers = list(preset.compatible_printers);
  if (printers.length > 0) return printers.includes(name);
  const condition = preset.compatible_printers_condition ?? '';
  return !condition || condition.split(' and ').every((term) => holds(term.trim(), machine));
}

/** One term of a condition; the profiles use these three. */
function holds(term, machine) {
  const notes = /^printer_notes([=!])~\/(.*)\/$/.exec(term);
  if (notes) return new RegExp(notes[2]).test(machine.printer_notes ?? '') === (notes[1] === '=');
  const nozzle = /^nozzle_diameter\[0\]==([\d.]+)$/.exec(term);
  if (nozzle) return Number(list(machine.nozzle_diameter)[0]) === Number(nozzle[1]);
  if (term === 'single_extruder_multi_material') return machine[term] === '1';
  throw new Error(`a condition of a new kind: ${term}`);
}

const aliasOf = (name) => name.split('@')[0].trim();

/**
 * The process or the filament a printer starts with: the one its maker names, or, when that is not made for this
 * printer, what the slicer takes instead (`PresetBundle::update_compatible`): one of the same name before the "@", else
 * the first of the same kind, else the first. When nothing is made for the printer, what its maker names stays.
 */
function startsWith(makers, folder, kind, wanted, name, machine, kindOf) {
  const named = wanted.map((one) => [one, flatten(makers, folder, kind, one)]).filter(([, preset]) => preset);
  const own = named.find(([, preset]) => fits(preset, name, machine));
  if (own || named.length === 0) return own ?? null;

  const [first, about] = named[0];
  const rank = ([other, preset]) => (aliasOf(other) === aliasOf(first) ? 0 : kindOf(preset) === kindOf(about) ? 1 : 2);
  const found = [folder, LIBRARY].flatMap((from, place) =>
    [...(makers.get(from)?.[kind].keys() ?? [])]
      .toSorted()
      .map((other) => [other, flatten(makers, from, kind, other)])
      .filter(([, preset]) => preset?.instantiation === 'true' && fits(preset, name, machine))
      .map((candidate) => ({ candidate, rank: rank(candidate), place })),
  );
  // the library is made for every printer: of it only the same name, or the plain one of the same material
  const best = found.filter(({ candidate: [other], rank, place }) => place === 0 || rank === 0 || (rank === 1 && other.startsWith('Generic '))).sort((a, b) => a.rank - b.rank || a.place - b.place)[0];
  return best?.candidate ?? named[0];
}

function settingsOf(preset) {
  const kept = {};
  for (const key of Object.keys(preset).toSorted()) if (!LEFT_OUT.has(key)) kept[key] = preset[key];
  for (const key of AREAS) {
    if (typeof kept[key] === 'string') kept[key] = kept[key].split(',').map((point) => point.trim()).filter(Boolean);
  }
  return kept;
}

const skipped = [];
function cut(makers, folder, slicer, name, alsoInOrca) {
  const maker = makers.get(folder);
  const models = new Map();
  const file = { presets: {}, machine: {}, process: {}, filament: {} };
  for (const preset of maker.machine.keys()) {
    const machine = flatten(makers, folder, 'machine', preset);
    if (machine?.instantiation !== 'true') {
      if (!machine) skipped.push([preset, 'its machine preset is not complete']);
      continue;
    }
    if (broken[preset]) {
      skipped.push([preset, broken[preset]]);
      continue;
    }
    if (machine.belt_printer === '1') {
      skipped.push([preset, 'a belt has no plates']);
      continue;
    }
    const named = UNNAMED[preset] ?? { process: machine.default_print_profile, filament: machine.default_filament_profile };
    const [processes, filaments] = [list(named.process), list(named.filament)];
    const ofProcess = startsWith(makers, folder, 'process', processes, preset, machine, ({ layer_height: height }) => Number(height));
    const ofFilament = startsWith(makers, folder, 'filament', filaments, preset, machine, ({ filament_type: type }) => String(type));
    if (!ofProcess || !ofFilament) {
      skipped.push([preset, ofProcess ? `no filament "${filaments[0]}"` : `no process "${processes[0]}"`]);
      continue;
    }
    const [[process, processPreset], [filament, filamentPreset]] = [ofProcess, ofFilament];
    const model = machine.printer_model;
    const about = maker.models.has(model) ? read(maker.models.get(model)) : {};
    const plate = machine.default_bed_type || about.default_bed_type || '';
    // the last one is what Preset::get_default_bed_type of both slicers falls back to
    const bedType = PLATES.includes(plate) && plate ? plate : PLATES[Number(plate)] || 'High Temp Plate';
    file.presets[preset] = { process, filament, bedType };
    file.machine[preset] = settingsOf(machine);
    file.process[process] ??= settingsOf(processPreset);
    file.filament[filament] ??= settingsOf(filamentPreset);
    if (!models.has(model)) models.set(model, []);
    models.get(model).push({ preset, nozzle: String(list(machine.printer_variant)[0] ?? list(machine.nozzle_diameter)[0]) });
  }
  const listed = [...models].map(([model, printers]) => {
    const twice = (nozzle) => printers.filter((printer) => printer.nozzle === nozzle).length > 1;
    const labelled = printers.map(({ preset, nozzle }) => ({ preset, label: twice(nozzle) ? preset : nozzle, nozzle }));
    labelled.sort((a, b) => parseFloat(a.nozzle) - parseFloat(b.nozzle) || collator.compare(a.label, b.label));
    const only = alsoInOrca && !printers.some(({ preset }) => alsoInOrca.has(preset));
    return { name: model, ...(only && { studioOnly: true }), printers: labelled.map(({ preset, label }) => ({ preset, label })) };
  });
  if (!listed.length) return null;
  const sorted = (group) => Object.fromEntries(Object.entries(group).toSorted(([a], [b]) => (a < b ? -1 : 1)));
  return {
    maker: { name, file: `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.json`, slicer, ...(folder === CUSTOM && { custom: true }), models: listed.sort(byName) },
    file: Object.fromEntries(Object.entries(file).map(([key, group]) => [key, sorted(group)])),
  };
}

const studio = readMakers(options.studio);
const orca = readMakers(options.orca);
const cuts = [...orca]
  .filter(([folder]) => folder !== 'BBL' && folder !== LIBRARY)
  .map(([folder, maker]) => cut(orca, folder, 'orca', maker.name))
  .filter(Boolean)
  .sort((a, b) => (b.maker.custom ?? 0) - (a.maker.custom ?? 0) || byName(a.maker, b.maker));
cuts.unshift(cut(studio, 'BBL', 'bambu', 'Bambu Lab', orca.get('BBL').machine));

const files = cuts.map(({ maker }) => maker.file);
const twice = files.filter((file, i) => files.indexOf(file) !== i || file === 'index.json');
if (twice.length) throw new Error(`two makers want the file ${twice.join(', ')}`);

mkdirSync(OUT, { recursive: true });
for (const old of readdirSync(OUT)) if (old.endsWith('.json')) rmSync(join(OUT, old));
const write = (name, value) => writeFileSync(join(OUT, name), `${JSON.stringify(value)}\n`);
for (const { maker, file } of cuts) write(maker.file, file);
const sources = { bambuStudio: versionOf(options.studio), orcaSlicer: versionOf(options.orca) };
write('index.json', { sources, makers: cuts.map(({ maker }) => maker) });
// for the text under the tool, which is there before the list is loaded
const makers = cuts.map(({ maker }) => maker).filter(({ custom }) => !custom);
const listed = { sources, models: makers.reduce((sum, { models }) => sum + models.length, 0), makers: makers.map(({ name }) => name) };
writeFileSync(new URL('../src/ui/makers.json', import.meta.url), `${JSON.stringify(listed, null, 2)}\n`);

const count = cuts.reduce((sum, { file }) => sum + Object.keys(file.presets).length, 0);
console.log(`${cuts.length} makers, ${count} presets, ${skipped.length} left out`);
for (const [preset, why] of skipped) console.log(`  ${preset}: ${why}`);
