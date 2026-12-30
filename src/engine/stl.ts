import type { Mesh } from 'platenest';

export type StlFault = 'empty' | 'not_stl' | 'damaged' | 'too_large';

export class StlError extends Error {
  readonly code: StlFault;

  constructor(code: StlFault) {
    super(`the STL file is refused: ${code}`);
    this.name = 'StlError';
    this.code = code;
  }
}

/** About two million triangles: what a browser reads, lays out and writes. */
export const MAX_BYTES = 100 * 1024 * 1024;
const HEADER = 84;
const FACET = 50;
/** A count of triangles above it is no count but text or another format. */
const MANY = 50_000_000;

/** Reads a binary or a text STL. Corners that are equal become one vertex. */
export function readStl(bytes: Uint8Array): Mesh {
  if (bytes.length > MAX_BYTES) throw new StlError('too_large');
  if (bytes.length === 0) throw new StlError('empty');

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = bytes.length >= HEADER ? view.getUint32(80, true) : -1;
  const expected = HEADER + FACET * count;
  // a binary file may say "solid" too, so its length decides first
  if (count < 0 || bytes.length !== expected) {
    const hasMark = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
    const content = hasMark ? bytes.subarray(3) : bytes;
    const start = new TextDecoder('latin1').decode(content.subarray(0, 4096)).trimStart().toLowerCase();
    if (start.startsWith('solid')) {
      if (start.includes('facet')) return weld(textCorners(content));
      if (bytes.length < HEADER) throw new StlError('empty');
    }
    if (count < 0 || count > MANY) throw new StlError('not_stl');
    if (bytes.length < expected) throw new StlError('damaged');
  }
  const corners = new Float32Array(9 * count);
  for (let i = 0; i < count; i++) {
    const at = HEADER + FACET * i + 12;
    for (let j = 0; j < 9; j++) corners[9 * i + j] = view.getFloat32(at + 4 * j, true);
  }
  return weld(corners);
}

function textCorners(bytes: Uint8Array): Float32Array {
  const content = new TextDecoder('latin1').decode(bytes);
  const values: number[] = [];
  let facets = 0;
  let ended = false;
  // a name may be any words, so it is taken together with the "solid" before it
  const words = /\b(?:vertex\s+(\S+)\s+(\S+)\s+(\S+)|endfacet|(?:end)?solid(?:(?!\bfacet\s+(?:normal|outer))[^\r\n])*)/gi;
  for (const [word, x, y, z] of content.matchAll(words)) {
    if (/^solid/i.test(word)) continue;
    ended = /^endsolid/i.test(word);
    if (x !== undefined) values.push(Number(x), Number(y), Number(z));
    else if (!ended) facets++;
  }
  // a file that ends early may end in the middle of a number, which still reads as one
  if (!ended || values.length !== 9 * facets) throw new StlError('damaged');
  return Float32Array.from(values);
}

/** Gives equal corners one number. A Map of strings would take several times as long on a large file. */
function weld(corners: Float32Array): Mesh {
  for (let i = 0; i < corners.length; i++) {
    if (!Number.isFinite(corners[i])) throw new StlError('damaged');
    corners[i]! += 0; // minus zero has other bits
  }
  const bits = new Int32Array(corners.buffer);
  const total = corners.length / 3;
  const size = 2 ** Math.ceil(Math.log2(2 * total + 2));
  const slots = new Int32Array(size).fill(-1);
  const first = new Uint32Array(total); // the corner a vertex was met at
  const numbers = new Uint32Array(total);
  let found = 0;
  for (let corner = 0; corner < total; corner++) {
    const [a, b, c] = [bits[3 * corner]!, bits[3 * corner + 1]!, bits[3 * corner + 2]!];
    let hash = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b) ^ Math.imul(c, 0xc2b2ae35);
    hash ^= hash >>> 15;
    let slot = hash & (size - 1);
    for (;;) {
      const vertex = slots[slot]!;
      if (vertex < 0) {
        slots[slot] = found;
        first[found] = corner;
        numbers[corner] = found++;
        break;
      }
      const met = 3 * first[vertex]!;
      if (bits[met] === a && bits[met + 1] === b && bits[met + 2] === c) {
        numbers[corner] = vertex;
        break;
      }
      slot = (slot + 1) & (size - 1);
    }
  }

  const vertices = new Float32Array(3 * found);
  for (let vertex = 0; vertex < found; vertex++) vertices.set(corners.subarray(3 * first[vertex]!, 3 * first[vertex]! + 3), 3 * vertex);
  // a triangle with two equal corners has no area
  let kept = 0;
  for (let i = 0; i < total; i += 3) {
    const [a, b, c] = [numbers[i]!, numbers[i + 1]!, numbers[i + 2]!];
    if (a === b || b === c || c === a) continue;
    numbers.set([a, b, c], kept);
    kept += 3;
  }
  if (kept === 0) throw new StlError('empty');
  return { vertices, triangles: numbers.slice(0, kept) };
}
