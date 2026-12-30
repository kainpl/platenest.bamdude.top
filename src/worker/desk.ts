import { heightOf, type Mesh, type Outline, outlineOf, type Placement, type Settings } from 'platenest';
import { type Orientation, orient } from '../engine/orient.ts';
import { projectBytes } from '../engine/project.ts';
import { MAX_BYTES, readStl, StlError, type StlFault } from '../engine/stl.ts';

/** What the page knows about a part. The mesh itself stays in the worker. */
export interface ReadPart {
  size: [x: number, y: number, z: number];
  outline: Outline;
  height: number;
}

export type Request =
  | { number: number; kind: 'read'; id: string; file: File; orientation: Orientation }
  | { number: number; kind: 'turn'; id: string; orientation: Orientation }
  | { number: number; kind: 'drop'; id: string }
  | { number: number; kind: 'save'; parts: { id: string; name: string }[]; settings: Settings; plates: Placement[][] };

/** `crashed` stands for everything that is not the fault of the file, most of all a lack of memory. */
export type Answer = { number: number; value: ReadPart | Uint8Array | null } | { number: number; fault: StlFault | 'crashed' };

function describe(mesh: Mesh): ReadPart {
  const size: ReadPart['size'] = [0, 0, 0]; // the part starts at zero
  for (let i = 0; i < mesh.vertices.length; i++) size[i % 3] = Math.max(size[i % 3]!, mesh.vertices[i]!);
  return { size, outline: outlineOf(mesh), height: heightOf(mesh) };
}

/** Keeps the meshes as they were drawn and answers one request after another. */
export function createDesk(answer: (answer: Answer, transfer: Transferable[]) => void): (request: Request) => void {
  const meshes = new Map<string, { drawn: Mesh; orientation: Orientation }>();
  const lying = (id: string) => {
    const { drawn, orientation } = meshes.get(id)!;
    return orient(drawn, orientation);
  };

  async function handle(request: Request): Promise<ReadPart | Uint8Array | null> {
    if (request.kind === 'drop') {
      meshes.delete(request.id);
      return null;
    }
    if (request.kind === 'save') {
      return projectBytes(request.parts.map(({ id, name }) => ({ name, mesh: lying(id) })), request.settings, request.plates);
    }
    if (request.kind === 'read') {
      if (request.file.size > MAX_BYTES) throw new StlError('too_large');
      meshes.set(request.id, { drawn: readStl(new Uint8Array(await request.file.arrayBuffer())), orientation: request.orientation });
    } else {
      meshes.get(request.id)!.orientation = request.orientation;
    }
    return describe(lying(request.id));
  }

  let queue = Promise.resolve();
  return (request) => {
    queue = queue.then(async () => {
      try {
        const value = await handle(request);
        answer({ number: request.number, value }, value instanceof Uint8Array ? [value.buffer] : []);
      } catch (error) {
        answer({ number: request.number, fault: error instanceof StlError ? error.code : 'crashed' }, []);
      }
    });
  };
}
