import { existsSync, readFileSync } from 'node:fs';
import type { MakerFile, PrinterIndex } from '../src/engine/printers.ts';

const folder = new URL('../public/printers/', import.meta.url);
const read = (name: string): unknown => (existsSync(new URL(name, folder)) ? JSON.parse(readFileSync(new URL(name, folder), 'utf8')) : null);

export const index = (read('index.json') ?? { sources: {}, makers: [] }) as PrinterIndex;
export const makerFile = (name: string) => read(name) as MakerFile;
