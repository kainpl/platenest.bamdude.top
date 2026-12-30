import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import headers from '../deploy/headers.json' with { type: 'json' };

const nginx = readFileSync('deploy/nginx.conf', 'utf8');

describe('the headers of the server', () => {
  const sent = [...nginx.matchAll(/^\s*add_header\s+(\S+)\s+"?(.*?)"?\s+always;$/gm)].map(([, name, value]) => [name, value]);

  test('are the ones the built site is checked with', () => {
    for (const [name, value] of Object.entries(headers)) expect(sent).toContainEqual([name, value]);
  });

  test('are all written in one place, because a block with one of its own drops the rest', () => {
    const lines = nginx.split('\n').map((line) => line.trim());
    expect(lines.filter((line) => line.startsWith('add_header'))).toHaveLength(sent.length);
    expect(nginx).not.toMatch(/location[^{]*\{[^}]*add_header/);
  });
});

test('Cloudflare is told to leave the pages as they are', () => {
  expect(nginx).toMatch(/default\s+"no-cache, no-transform";/);
});

const day = 24 * 60 * 60;
const linux = spawnSync('rsync', ['--version']).status === 0;

// the script runs on the server and in CI; a Windows computer has no rsync
describe.skipIf(!linux)('publish.sh', () => {
  let place = '';
  const site = (name: string) => join(place, 'site', name);

  beforeEach(() => {
    place = mkdtempSync(join(tmpdir(), 'publish-'));
    mkdirSync(site('html'), { recursive: true });
  });
  afterEach(() => rmSync(place, { recursive: true, force: true }));

  function build(files: Record<string, string>) {
    const dist = join(place, 'dist');
    rmSync(dist, { recursive: true, force: true });
    const all = { 'index.html': 'en', 'uk/index.html': 'uk', 'printers/index.json': '[]', ...files };
    for (const [name, text] of Object.entries(all)) {
      mkdirSync(dirname(join(dist, name)), { recursive: true });
      writeFileSync(join(dist, name), text);
    }
    return dist;
  }
  const publish = (dist: string) => spawnSync('bash', ['deploy/publish.sh', dist, site('')], { encoding: 'utf8' });
  const grow = (name: string, days: number) => {
    const then = Date.now() / 1000 - days * day;
    utimesSync(site(`html/${name}`), then, then);
  };

  test('puts the build in the place of the last one', () => {
    expect(publish(build({ 'assets/a.js': 'a', 'old.txt': 'x' })).status).toBe(0);
    expect(publish(build({ 'assets/b.js': 'b', 'index.html': 'new' })).status).toBe(0);
    expect(readFileSync(site('html/index.html'), 'utf8')).toBe('new');
    expect(readFileSync(site('html/uk/index.html'), 'utf8')).toBe('uk');
    expect(existsSync(site('html/old.txt'))).toBe(false);
  });

  test('keeps the files an open page still asks for, however long its release was served', () => {
    publish(build({ 'assets/a.js': 'a' }));
    grow('assets/a.js', 90);
    publish(build({ 'assets/b.js': 'b' }));
    expect(existsSync(site('html/assets/a.js'))).toBe(true);
    publish(build({ 'assets/c.js': 'c' }));
    expect(existsSync(site('html/assets/a.js'))).toBe(true);
  });

  test('removes them two weeks after their release was replaced', () => {
    publish(build({ 'assets/a.js': 'a', 'assets/same.js': 's' }));
    publish(build({ 'assets/b.js': 'b', 'assets/same.js': 's' }));
    grow('assets/a.js', 16);
    grow('assets/same.js', 90);
    publish(build({ 'assets/b.js': 'b', 'assets/same.js': 's' }));
    expect(existsSync(site('html/assets/a.js'))).toBe(false);
    expect(existsSync(site('html/assets/same.js'))).toBe(true);
    expect(existsSync(site('html/assets/b.js'))).toBe(true);
  });

  test('keeps them when an old release comes back', () => {
    publish(build({ 'assets/a.js': 'a' }));
    publish(build({ 'assets/b.js': 'b' }));
    grow('assets/a.js', 16);
    publish(build({ 'assets/a.js': 'a' }));
    expect(existsSync(site('html/assets/a.js'))).toBe(true);
  });

  test('touches nothing when the build is not whole, or the folder of the site is not there', () => {
    publish(build({ 'assets/a.js': 'a' }));
    expect(publish(build({})).status).not.toBe(0);
    const noUkrainian = build({ 'assets/b.js': 'b' });
    rmSync(join(noUkrainian, 'uk'), { recursive: true });
    expect(publish(noUkrainian).status).not.toBe(0);
    expect(existsSync(site('html/assets/a.js'))).toBe(true);
    expect(existsSync(site('html/assets/b.js'))).toBe(false);
    rmSync(site('html'), { recursive: true });
    expect(publish(build({ 'assets/a.js': 'a' })).status).not.toBe(0);
    expect(existsSync(site('html'))).toBe(false);
  });
});
