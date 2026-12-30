import { existsSync, readFileSync } from 'node:fs';
import type { MakerFile, PrinterIndex } from '../src/engine/printers.ts';

const folder = 'public/printers/';
const read = (name: string): unknown => (existsSync(folder + name) ? JSON.parse(readFileSync(folder + name, 'utf8')) : null);

export const index = (read('index.json') ?? { sources: {}, makers: [] }) as PrinterIndex;
export const makerFile = (name: string) => read(name) as MakerFile;
