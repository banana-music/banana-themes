// Writes themes/<id>/preview.svg for every theme that passes the checks.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gallery } from './gallery.mjs';
import { preview } from './preview.mjs';

const root = join(import.meta.dirname, '..');
for (const theme of gallery(root, { previews: false }).themes) writeFileSync(join(root, 'themes', theme.id, 'preview.svg'), preview(theme));
