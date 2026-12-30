import { type Mesh, type Placement, type ProjectPart, type Settings, writeProject } from 'platenest';
import { PROJECT_VERSION } from './settings.ts';

// The scheme of the file follows `write_project` of platenest's Python library: an object of the build refers to a mesh
// in a file of its own, as Bambu Studio writes it.

const XML = '<?xml version="1.0" encoding="UTF-8"?>\n';
const CORE = 'http://schemas.microsoft.com/3dmanufacturing/core/2015/02';
const PRODUCTION = 'http://schemas.microsoft.com/3dmanufacturing/production/2015/06';
const UNTURNED = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];

/** `MAX_PLATE_COUNT` of both slicers. They do not check it: a project with one more makes them crash. */
export const MAX_PLATES = 36;

const encoder = new TextEncoder();
const uuid = (n: number, rest: string) => `${n.toString(16).padStart(8, '0')}-${rest}`;
const attribute = (text: string) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** What XML has no character for: control characters, half of a pair, and two at the end of the plane. */
const isCharacter = (code: number) => code >= 32 && code !== 127 && !(code >= 0xd800 && code <= 0xdfff) && code !== 0xfffe && code !== 0xffff;

/** A name XML can carry: a tab or a line break is a space, what is no character goes. */
const clean = (name: string) =>
  Array.from(name.replace(/[\t\n\r]/g, ' '))
    .filter((character) => isCharacter(character.codePointAt(0)!))
    .join('');

/** Both slicers know a mesh by this number alone, whatever file it lies in: no two parts may have the same. */
const meshIdOf = (part: number) => 2 * part + 1;

/**
 * The project with these plates. The meshes lie as they are to be printed, from (0, 0, 0); `item` of a placement counts
 * the parts.
 */
export function projectBytes(
  parts: readonly { name: string; mesh: Mesh }[],
  settings: Settings,
  plates: readonly (readonly Placement[])[],
): Uint8Array {
  if (plates.length > MAX_PLATES) throw new RangeError(`a project takes ${MAX_PLATES} plates at most, not ${plates.length}`);
  const used = [...new Set(plates.flat().map(({ item }) => item))].sort((a, b) => a - b);
  const idOf = (part: number) => String(meshIdOf(part) + 1);
  const objects = used.map(
    (i) =>
      `<object id="${idOf(i)}" p:UUID="${uuid(i + 1, '61cb-4c03-9d28-80fed5dfa1dc')}" type="model"><components>` +
      `<component p:path="/3D/Objects/part_${i}.model" objectid="${meshIdOf(i)}" p:UUID="${uuid(i + 1, 'b206-40ff-9872-83e8017abed1')}" transform="${UNTURNED.join(' ')}"/>` +
      `</components></object>`,
  );
  const items = used.map((i) => `<item objectid="${idOf(i)}" transform="${UNTURNED.join(' ')}" printable="1"/>`);
  const configs = used.map((i) => {
    const name = `<metadata key="name" value="${attribute(clean(parts[i]!.name))}"/>`;
    return `<object id="${idOf(i)}">${name}<metadata key="extruder" value="1"/><part id="${meshIdOf(i)}" subtype="normal_part">${name}<metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/></part></object>`;
  });

  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': encoder.encode(
      `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
        `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
        `<Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>`,
    ),
    '3D/3dmodel.model': encoder.encode(
      `${XML}<model unit="millimeter" xml:lang="en-US" xmlns="${CORE}" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021" xmlns:p="${PRODUCTION}" requiredextensions="p">` +
        `<metadata name="Application">BambuStudio-${PROJECT_VERSION}</metadata><metadata name="BambuStudio:3mfVersion">1</metadata>` +
        `<resources>${objects.join('')}</resources>` +
        `<build p:UUID="2c7c17d8-22b5-4d84-8835-1976022ea369">${items.join('')}</build></model>`,
    ),
    'Metadata/model_settings.config': encoder.encode(`${XML}<config>${configs.join('')}</config>`),
  };
  for (const i of used) files[`3D/Objects/part_${i}.model`] = meshFile(parts[i]!.mesh, i);

  const all = parts.map(
    ({ name, mesh }, i): ProjectPart => ({ name, copies: 1, mesh, filaments: [1], settings: {}, object: idOf(i), transform: UNTURNED }),
  );
  const source = { name: '', number: 1, parts: all };
  return writeProject({ settings, plates: [source], files }, source, all, plates.map((placements) => ({ name: '', placements })));
}

/** Written into one buffer: a mesh of two million triangles as strings takes several times the memory of the file. */
function meshFile({ vertices, triangles }: Mesh, part: number): Uint8Array {
  const head = `${XML}<model unit="millimeter" xml:lang="en-US" xmlns="${CORE}" xmlns:p="${PRODUCTION}" requiredextensions="p"><resources><object id="${meshIdOf(part)}" p:UUID="${uuid(part + 1, '81cb-4c03-9d28-80fed5dfa1dc')}" type="model"><mesh><vertices>`;
  const tail = '</triangles></mesh></object></resources></model>';
  let largest = vertices.length / 3;
  for (let i = 0; i < vertices.length; i++) largest = Math.max(largest, Math.abs(vertices[i]!));
  // a sign, a point and five decimals; the words around three numbers take 27 letters at most
  const line = 32 + 3 * (String(Math.ceil(largest)).length + 7);
  const buffer = new Uint8Array(head.length + tail.length + 64 + ((vertices.length + triangles.length) / 3) * line);
  let end = 0;
  const words = (text: string) => {
    end += encoder.encodeInto(text, buffer.subarray(end, end + text.length)).written;
  };
  const whole = (value: number) => {
    const first = end;
    do buffer[end++] = 48 + (value % 10);
    while ((value = Math.floor(value / 10)) > 0);
    buffer.subarray(first, end).reverse();
  };
  const decimal = (value: number) => {
    const scaled = Math.round(Math.abs(value) * 1e5);
    if (value < 0 && scaled > 0) buffer[end++] = 45;
    whole(Math.floor(scaled / 1e5));
    let rest = scaled % 1e5;
    if (rest === 0) return;
    buffer[end++] = 46;
    for (let unit = 1e4; rest > 0; unit /= 10) {
      buffer[end++] = 48 + Math.floor(rest / unit);
      rest %= unit;
    }
  };
  const lines = (values: ArrayLike<number>, before: readonly string[], write: (value: number) => void) => {
    const letters = before.map((text) => encoder.encode(text));
    for (let i = 0; i < values.length; i += 3) {
      for (let j = 0; j < 3; j++) {
        for (const letter of letters[j]!) buffer[end++] = letter;
        write(values[i + j]!);
      }
      for (const letter of letters[3]!) buffer[end++] = letter;
    }
  };
  words(head);
  lines(vertices, ['<vertex x="', '" y="', '" z="', '"/>'], decimal);
  words('</vertices><triangles>');
  lines(triangles, ['<triangle v1="', '" v2="', '" v3="', '"/>'], whole);
  words(tail);
  return buffer.subarray(0, end);
}

/** Without the characters that Windows does not take in a name. */
export const fileNameOf = (part: string, copies: number) => `${part.replace(/[<>:"/\\|?*]/g, '_')} – ${copies}.3mf`;
