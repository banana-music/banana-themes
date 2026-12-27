// Reads the themes folder and checks what the gallery asks on top of the app's own checks.
import { execFileSync } from 'node:child_process';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { preview } from './preview.mjs';
import { MAX_THEME_BYTES, problem, trimmed } from './rules.mjs';

const MAX_THEMES = 100;
const MAX_INDEX_BYTES = 512 * 1024;
const FILES = ['theme.json', 'preview.svg'];

const newer = (a, b) => {
 const [x, y] = [a, b].map(v => v.split('.').map(Number));
 for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
 return false;
};

/* The theme.json of `id` as it is on `ref`, or null when it is not there. */
function before(root, ref, id) {
 try {
  return JSON.parse(execFileSync('git', ['show', `${ref}:themes/${id}/theme.json`], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }));
 } catch {
  return null;
 }
}

/* Every theme and every complaint. `against` is the git ref a changed theme needs a higher version than. */
export function gallery(root, { against = '', previews = true } = {}) {
 const dir = join(root, 'themes'), themes = [], problems = [], names = new Map();
 if (against) {
  // A ref that is not there would let every version check pass.
  execFileSync('git', ['rev-parse', '--verify', '--quiet', against + '^{commit}'], { cwd: root });
 }
 for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) {
  const id = entry.name, say = text => problems.push(`themes/${id}: ${text}`);
  if (!entry.isDirectory()) { say('only theme folders go here'); continue; }
  const inside = readdirSync(join(dir, id), { withFileTypes: true });
  const odd = inside.find(f => !f.isFile() || !FILES.includes(f.name));
  if (odd) { say(`"${odd.name}" does not belong here; a theme folder holds theme.json and preview.svg`); continue; }
  if (!inside.some(f => f.name === 'theme.json')) { say('it has no theme.json'); continue; }
  const path = join(dir, id, 'theme.json');
  if (lstatSync(path).size > MAX_THEME_BYTES) { say('theme.json is larger than 16 KB'); continue; }
  const wrong = problem(readFileSync(path), id);
  if (wrong) { say(wrong); continue; }
  const theme = JSON.parse(readFileSync(path, 'utf8'));
  if (!/^\d{1,6}(\.\d{1,6}){0,3}$/.test(theme.version)) say('"version" has to be numbers with dots, such as 1.0.0, so that Banana can tell which is newer');
  // Banana writes the file out again from the list, a little longer than a tight one.
  if (Buffer.byteLength(JSON.stringify(theme, null, 2)) + 1 > MAX_THEME_BYTES) say('theme.json is too large once written out');
  const name = trimmed(theme.name).toLowerCase();
  if (name === 'banana' || name === 'blackout' || name === 'christmas') say(`the name "${theme.name}" belongs to Banana itself`);
  if (names.has(name)) say(`the name "${theme.name}" is already used by themes/${names.get(name)}`);
  names.set(name, id);
  if (previews) {
   const svg = inside.some(f => f.name === 'preview.svg') && readFileSync(join(dir, id, 'preview.svg'), 'utf8').replaceAll('\r\n', '\n');
   if (svg !== preview(theme)) say('preview.svg is missing or does not match theme.json; run "node tools/previews.mjs"');
  }
  const old = against && before(root, against, id);
  if (old && JSON.stringify(old) !== JSON.stringify(theme) && !newer(theme.version, String(old.version))) say(`theme.json changed, so "version" has to be higher than ${old.version}`);
  themes.push(theme);
 }
 if (themes.length > MAX_THEMES) problems.push(`there are ${themes.length} themes and the app lists ${MAX_THEMES}`);
 if (Buffer.byteLength(index(themes)) > MAX_INDEX_BYTES) problems.push('the list of all themes is larger than 512 KB');
 return { themes, problems };
}

export const index = themes => JSON.stringify({ schema: 1, themes }) + '\n';
