import { expect, test } from 'vitest';
import { MAX_BYTES, readStl } from '../src/engine/stl.ts';
import { ascii, binary, bracket, moved, text, type Triangle } from './shapes.ts';

const whole = readStl(binary(bracket()));

test('corners that are equal become one', () => {
  expect(whole.vertices).toHaveLength(3 * 12);
  expect(whole.triangles).toHaveLength(3 * 20);
  const corners = Array.from(whole.triangles, (v) => [0, 1, 2].map((axis) => whole.vertices[3 * v + axis]));
  expect(corners).toEqual(bracket().flat());
});

test('binary and text give the same mesh', () => {
  expect(readStl(ascii(bracket()))).toEqual(whole);
});

test('a binary file whose header says "solid" is binary', () => {
  expect(readStl(binary(bracket(), 'solid part'))).toEqual(whole);
});

test('bytes after the last triangle do no harm', () => {
  expect(readStl(new Uint8Array([...binary(bracket(), 'solid part'), 0, 0]))).toEqual(whole);
});

test('a file that starts in the middle of a buffer is read', () => {
  const padded = new Uint8Array([1, ...binary(bracket())]);
  expect(readStl(padded.subarray(1))).toEqual(whole);
});

test('CRLF, exponents, capitals and several solids in one text file are read', () => {
  const one = new TextDecoder().decode(ascii(bracket(), { newline: '\r\n', number: (value) => value.toExponential(6).toUpperCase() }));
  const two = new TextDecoder().decode(ascii(moved(bracket(), [100, 0, 0])));
  expect(readStl(text(one.replaceAll('vertex', 'VERTEX')))).toEqual(whole);
  expect(readStl(text(one + two)).triangles).toHaveLength(3 * 40);
});

test('the name of a text file may be any words, and it may start with a byte order mark', () => {
  const content = new TextDecoder().decode(ascii(bracket()));
  expect(readStl(text(content.replace(/solid \w*/, 'solid Vertex holder v2 facet').replace(/endsolid.*/, 'endsolid Vertex 1 2 3 endfacet')))).toEqual(whole);
  expect(readStl(new Uint8Array([0xef, 0xbb, 0xbf, ...text(content)]))).toEqual(whole);
  expect(readStl(text(content.replace(/endsolid.*/, 'endsolid_part')))).toEqual(whole);
  expect(readStl(text(content.replace(/solid \w*/, 'solidPart').replace(/endsolid.*/, 'endsolidPart')))).toEqual(whole);
  const line = content.replaceAll(/\s+/g, ' ');
  expect(readStl(text(line))).toEqual(whole);
  expect(readStl(text(line.replaceAll('normal 0', 'normal0')))).toEqual(whole);
  expect(readStl(text(line.replaceAll('normal 0 0 0 ', '')))).toEqual(whole);
});

test('minus zero is zero', () => {
  const [first, ...rest] = bracket();
  const negative = [first!.map((corner) => corner.map((value) => (value === 0 ? -0 : value))) as unknown as Triangle, ...rest];
  expect(readStl(binary(negative)).vertices).toHaveLength(3 * 12);
});

const point: Triangle = [[5, 5, 5], [5, 5, 5], [5, 5, 5]];
const nowhere: Triangle = [[0, 0, 0], [1, 0, 0], [0, Number.NaN, 0]];
test.each([
  ['empty', 'no bytes', new Uint8Array()],
  ['empty', 'binary without triangles', binary([])],
  ['empty', 'text without triangles', text('solid a\nendsolid a')],
  ['empty', 'only a point', binary([point])],
  ['not_stl', 'a PLY', text('ply\nformat ascii 1.0')],
  ['not_stl', 'a page', text(`<html>${' '.repeat(200)}</html>`)],
  ['damaged', 'binary that ends early', binary(bracket()).slice(0, -30)],
  ['damaged', 'text that ends between two triangles', ascii(bracket()).slice(0, 400)],
  ['damaged', 'text that ends in the middle of a number', ascii(bracket()).slice(0, 290)],
  ['damaged', 'text with a word for a number', text('solid a\nfacet\nvertex 0 0 zero\nvertex 1 0 0\nvertex 0 1 0\nendfacet\nendsolid')],
  ['damaged', 'a corner that is nowhere', binary([nowhere])],
])('%s: %s', (code, _, bytes) => {
  expect(() => readStl(bytes)).toThrow(expect.objectContaining({ code }));
});

test('a file over 100 MB is refused before it is read', () => {
  expect(MAX_BYTES).toBe(100 * 1024 * 1024);
  expect(() => readStl({ length: MAX_BYTES + 1 } as Uint8Array)).toThrow(expect.objectContaining({ code: 'too_large' }));
});

test('a million triangles are read in under 10 s', () => {
  const n = 1_000_000;
  const bytes = new Uint8Array(84 + 50 * n);
  const view = new DataView(bytes.buffer);
  view.setUint32(80, n, true);
  // a strip 500 squares wide: neighbours share their corners
  for (let i = 0; i < n; i++) {
    const [row, column] = [Math.floor(i / 1000), Math.floor((i % 1000) / 2)];
    const corners = i % 2 ? [column, row, column + 1, row + 1, column, row + 1] : [column, row, column + 1, row, column + 1, row + 1];
    for (let c = 0; c < 3; c++) {
      view.setFloat32(84 + 50 * i + 12 + 12 * c, corners[2 * c]! / 10, true);
      view.setFloat32(84 + 50 * i + 16 + 12 * c, corners[2 * c + 1]! / 10, true);
    }
  }
  const start = performance.now();
  const mesh = readStl(bytes);
  expect(performance.now() - start).toBeLessThan(10_000);
  expect(mesh.triangles).toHaveLength(3 * n);
  expect(mesh.vertices).toHaveLength(3 * 501 * 1001);
}, 30_000);
