// The last step of `npm run build`: puts the finished HTML of both languages into dist/.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const { pageOf } = await import(new URL('dist-server/entry-server.js', root));
const template = readFileSync(new URL('dist/index.html', root), 'utf8');
mkdirSync(new URL('dist/uk/', root), { recursive: true });
writeFileSync(new URL('dist/index.html', root), pageOf(template, 'en'));
writeFileSync(new URL('dist/uk/index.html', root), pageOf(template, 'uk'));
rmSync(new URL('dist-server/', root), { recursive: true });
