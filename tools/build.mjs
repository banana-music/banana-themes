// Writes dist/themes.json, the one file a release holds and the only one Banana downloads.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gallery, index } from './gallery.mjs';

const root = join(import.meta.dirname, '..');
const { themes, problems } = gallery(root);
if (problems.length) {
 for (const line of problems) console.error(line);
 process.exit(1);
}
mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist', 'themes.json'), index(themes));
