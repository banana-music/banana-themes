import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { gallery } from './gallery.mjs';
import { preview } from './preview.mjs';
import { distance, problem } from './rules.mjs';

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

test('a theme may not hide the keyboard outline, a switch or the focused menu item', () => {
 const hides = colors => of(theme({ colors })) ?? 'accepted';
 assert.equal(hides({ '--ring': '#24211A' }), 'too hard to see: --ring on --bg');
 assert.equal(hides({ '--bar-bg': '#000000', '--ring': '#4A4640' }), 'too hard to see: --ring on --bg');
 assert.equal(hides({ '--knob-on': '#FFD23F' }), 'too hard to see: --knob-on on --accent');
 assert.equal(hides({ '--knob-on': '#1A181300' }), 'too hard to see: --knob-on on --accent');
 assert.match(hides({ '--knob-off': '#2C2820' }), /--knob-off on --track-off/);
 assert.match(hides({ '--knob-off': '#D8D2C400' }), /--knob-off on --track-off/);
 assert.equal(hides({ '--hover2': '#F5F1E600' }), 'too hard to see: --hover2 on --bg');
 assert.match(hides({ '--accent': '#24211A', '--on-accent': '#F5F1E6', '--ring': '#FFD23F', '--knob-on': '#F5F1E6' }), /too hard to see: --accent on/);
 assert.equal(hides({ '--knob-off': '#FFFFFF80' }), 'accepted');
});

test('colors that differ in hue are far apart', () => {
 assert.ok(Math.abs(distance([0, 0, 0], [255, 255, 255]) - 1) < 0.001);
 assert.ok(distance([227, 219, 203], [232, 224, 207]) < 0.02);
 assert.ok(Math.abs(distance([255, 210, 63], [217, 208, 190]) - 0.137) < 0.001);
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
