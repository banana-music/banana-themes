import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { gallery } from './gallery.mjs';
import { preview } from './preview.mjs';
import { problem } from './rules.mjs';

const theme = (extra = {}) => ({ id: 'sea', name: 'Sea', author: 'Someone', version: '1.0.0', base: 'dark', colors: { '--accent': '#5FD3C4' }, ...extra });
const of = (value, folder = 'sea') => problem(Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)), folder);

test('each mistake is named', () => {
 assert.equal(of(theme()), null);
 assert.match(of(theme(), 'Sea'), /folder name/);
 assert.match(of('{', 'sea'), /not valid JSON/);
 assert.match(of(theme({ script: 'x' })), /"script" is not a field/);
 assert.match(of(theme({ author: 3 })), /"author"/);
 assert.match(of(theme({ id: 'other' })), /have to be the same/);
 assert.match(of(theme({ colors: { '--nope': '#000000' } })), /--nope is not a color/);
 assert.match(of(theme({ colors: { '--bg': 'red' } })), /--bg is not a hex/);
 assert.match(of(theme({ colors: { '--bg': '#00000080' } })), /--bg has to be solid/);
 assert.match(of(theme({ colors: { '--text': '#0E0D0B' } })), /too hard to read: --text on --bg/);
 assert.match(of(theme({ name: 'a\u202eb' })), /"name"/);
 assert.match(of(theme({ name: 'a\ud800' })), /"name"/);
 assert.match(of(theme({ author: '\udc00b' })), /"author"/);
 assert.equal(of(theme({ name: 'a\ud83c\udf4c' })), null);
 assert.match(of(' '.repeat(17000)), /larger than 16 KB/);
});

test('a theme folder holds a theme and its picture, and nothing else', t => {
 const root = mkdtempSync(join(tmpdir(), 'themes-'));
 t.after(() => rmSync(root, { recursive: true, force: true }));
 mkdirSync(join(root, 'themes', 'sea'), { recursive: true });
 writeFileSync(join(root, 'themes', 'sea', 'theme.json'), JSON.stringify(theme()));
 assert.match(gallery(root).problems[0], /preview\.svg is missing/);
 writeFileSync(join(root, 'themes', 'sea', 'preview.svg'), preview(theme()));
 assert.deepEqual(gallery(root).problems, []);
 writeFileSync(join(root, 'themes', 'sea', 'run.js'), '');
 assert.match(gallery(root).problems[0], /does not belong here/);
});

test('a theme may not take the name of a built-in one', t => {
 const root = mkdtempSync(join(tmpdir(), 'themes-'));
 t.after(() => rmSync(root, { recursive: true, force: true }));
 mkdirSync(join(root, 'themes', 'sea'), { recursive: true });
 for (const name of ['Banana', ' blackOUT ', 'Christmas', 'banana\u0085']) {
  writeFileSync(join(root, 'themes', 'sea', 'theme.json'), JSON.stringify(theme({ name })));
  writeFileSync(join(root, 'themes', 'sea', 'preview.svg'), preview(theme({ name })));
  assert.match(gallery(root).problems.join(), /belongs to Banana/, JSON.stringify(name));
 }
});

test('the themes in this repository pass', () => {
 assert.deepEqual(gallery(join(import.meta.dirname, '..')).problems, []);
});
