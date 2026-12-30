import { openProject, outlineOf, type Mesh, type Placement, place, type Point } from 'platenest';
import { expect, test } from 'vitest';
import { orient } from '../src/engine/orient.ts';
import { projectBytes } from '../src/engine/project.ts';
import { projectSettings } from '../src/engine/settings.ts';
import { readStl } from '../src/engine/stl.ts';
import { makerFile } from './makers.ts';
import { binary, bracket, lid } from './shapes.ts';

const P1S = projectSettings(makerFile('bambu-lab.json'), 'Bambu Lab P1S 0.4 nozzle', null);
const mesh = (triangles: ReturnType<typeof bracket>): Mesh => orient(readStl(binary(triangles)), 'as_is');
const parts = [
  { name: 'bracket', mesh: mesh(bracket()) },
  { name: 'lid', mesh: mesh(lid()) },
];
const at = (item: number, x: number, y: number, angle = 0): Placement => ({ item, x, y, angle });

const textOf = (bytes: Uint8Array | undefined) => new TextDecoder().decode(bytes);
/** The copies of the file, with the place of each. */
const itemsOf = (project: ReturnType<typeof openProject>) =>
  [...textOf(project.files['3D/3dmodel.model']).matchAll(/<item objectid="(\d+)"[^>]* transform="([^"]*)"/g)].map(([, id, transform]) => ({
    id,
    transform: transform!.split(' ').map(Number),
  }));
const applied = (m: number[], [x, y]: Point): Point => [m[0]! * x + m[3]! * y + m[9]!, m[1]! * x + m[4]! * y + m[10]!];

test('plates, copies and places come back', () => {
  const plates = [
    [at(0, 30, 30), at(0, 200, 30, 90), at(0, 30, 100, 180), at(1, 100, 100), at(1, 100, 140, 270)],
    [at(1, 60, 70, 90)],
  ];
  const back = openProject(projectBytes(parts, P1S, plates));
  expect(back.plates.map((plate) => plate.parts.map(({ name, copies }) => ({ name, copies })))).toEqual([
    [{ name: 'bracket', copies: 3 }, { name: 'lid', copies: 2 }],
    [{ name: 'lid', copies: 1 }],
  ]);

  // plates lie side by side, 1.2 beds apart
  const expected = plates.flatMap((plate, i) => plate.map(({ item, ...placed }) => ({ item, ...placed, x: placed.x + i * 1.2 * 256 })));
  const found = itemsOf(back);
  expect(found).toHaveLength(expected.length);
  for (const placement of expected) {
    const [piece] = place(outlineOf(parts[placement.item]!.mesh), placement);
    const [own] = outlineOf(parts[placement.item]!.mesh);
    const same = found.filter(({ transform }) =>
      own!.outer.every((point, i) => applied(transform, point).every((value, axis) => Math.abs(value - piece!.outer[i]![axis]!) < 1e-3)),
    );
    expect(same, JSON.stringify(placement)).toHaveLength(1);
  }
});

test('the printer settings survive', () => {
  const { settings } = openProject(projectBytes(parts, P1S, [[at(0, 30, 30)]]));
  for (const key of ['printer_settings_id', 'print_settings_id', 'filament_settings_id', 'printable_area', 'printable_height', 'curr_bed_type']) {
    expect(settings[key], key).toEqual(P1S[key]);
  }
});

// Both slicers know a mesh by its number alone, whatever file it lies in: two parts with one number are the first twice.
test('every mesh of the file has a number of its own', () => {
  const { files } = openProject(projectBytes(parts, P1S, [[at(0, 30, 30), at(1, 100, 100)]]));
  const of = (path: string, what: RegExp) => [...textOf(files[path]).matchAll(what)].map(([, id]) => id!);
  const meshes = [0, 1].flatMap((i) => of(`3D/Objects/part_${i}.model`, /<object id="(\d+)"/g));
  const objects = of('3D/3dmodel.model', /<object id="(\d+)"/g);
  expect(new Set([...meshes, ...objects]).size).toBe(4);
  expect(of('3D/3dmodel.model', /<component [^>]*objectid="(\d+)"/g)).toEqual(meshes);
  expect(of('Metadata/model_settings.config', /<part id="(\d+)"/g)).toEqual(meshes);
});

test('names from real life', () => {
  const names = ['Кришка <v2> & "final" 🙂', 'a', 'a', 'tab\there'];
  // four different heights: openProject counts equal parts as copies of one
  const named = names.map((name, i) => ({ name, mesh: mesh(lid(5 + i)) }));
  const back = openProject(projectBytes(named, P1S, [names.map((_, i) => at(i, 30, 30 + 40 * i))]));
  expect(back.plates[0]!.parts.map((part) => part.name)).toEqual(['Кришка <v2> & "final" 🙂', 'a', 'a', 'tab here']);
});

test('a name no XML can carry does not break the file', () => {
  const back = openProject(projectBytes([{ name: 'a\u0000b\ud800c\uffff', mesh: parts[0]!.mesh }], P1S, [[at(0, 30, 30)]]));
  expect(back.plates[0]!.parts[0]!.name).toBe('abc');
});

test('more plates than the slicers take do not become a file', () => {
  const plates = (count: number) => Array.from({ length: count }, () => [at(1, 30, 30)]);
  expect(openProject(projectBytes(parts, P1S, plates(36))).plates).toHaveLength(36);
  expect(() => projectBytes(parts, P1S, plates(37))).toThrow(/36 plates at most/);
});

test('a bed counted from its centre', () => {
  const centred = { ...P1S, printable_area: ['-100x-100', '100x-100', '100x100', '-100x100'] };
  const [item] = itemsOf(openProject(projectBytes(parts, centred, [[at(0, 30, 40)]])));
  expect(item!.transform.slice(9)).toEqual([-70, -60, 0]);
});

test('a part no plate uses is not in the file', () => {
  const back = openProject(projectBytes(parts, P1S, [[at(1, 30, 30)]]));
  expect(Object.keys(back.files).filter((name) => name.startsWith('3D/Objects/'))).toHaveLength(1);
  expect(back.plates[0]!.parts.map((part) => part.name)).toEqual(['lid']);
});

test('coordinates keep a hundredth of a micron and their sign', () => {
  const odd: Mesh = { vertices: [-0.125, 0, 0, 10.000004, 0, 0, 0, 1234.56789, 0, 0, 0, 1 / 3], triangles: [0, 2, 1, 0, 1, 3, 1, 2, 3, 2, 0, 3] };
  const { files } = openProject(projectBytes([{ name: 'odd', mesh: odd }], P1S, [[at(0, 0, 0)]]));
  const model = textOf(files['3D/Objects/part_0.model']);
  expect(model).toContain('<vertex x="-0.125" y="0" z="0"/><vertex x="10" y="0" z="0"/><vertex x="0" y="1234.56789" z="0"/><vertex x="0" y="0" z="0.33333"/>');
  expect(model).toContain('<triangle v1="0" v2="2" v3="1"/>');
  expect(model).toMatch(/<\/triangles><\/mesh><\/object><\/resources><\/model>$/);
});
