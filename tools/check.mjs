// node tools/check.mjs [--against <git ref>]
import { join } from 'node:path';
import { gallery } from './gallery.mjs';

const at = process.argv.indexOf('--against');
const { themes, problems } = gallery(join(import.meta.dirname, '..'), { against: at > 0 ? process.argv[at + 1] : '' });
for (const line of problems) console.log(line);
console.log(problems.length ? `${problems.length} problem(s)` : `${themes.length} theme(s), all fine`);
process.exitCode = problems.length ? 1 : 0;
