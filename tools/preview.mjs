// The small picture of a theme, the same drawing Banana shows in its gallery.
import { color } from './rules.mjs';

export function preview(theme) {
 const c = name => '#' + color(name, theme).slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
 const [bg, side, bar, card, text, text2, accent] = ['--bg', '--side-bg', '--bar-bg', '--s4', '--text', '--text2', '--accent'].map(c);
 const r = (x, y, w, h, fill, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 76" width="360" height="228">`
  + r(0, 0, 120, 76, bg) + r(0, 0, 30, 62, side)
  + r(6, 8, 18, 3, text, 1.5) + r(6, 16, 14, 3, text2, 1.5) + r(6, 24, 16, 3, text2, 1.5)
  + r(38, 8, 34, 4, text, 2) + [38, 65, 92].map(x => r(x, 18, 21, 21, card, 3)).join('')
  + [38, 65, 92].map(x => r(x, 42, 17, 2.5, text, 1.25) + r(x, 47, 12, 2.5, text2, 1.25)).join('')
  + r(0, 62, 120, 14, bar) + r(8, 66, 6, 6, card, 1) + `<circle cx="60" cy="69" r="4" fill="${accent}"/>`
  + r(72, 68, 36, 2, text2, 1) + r(72, 68, 16, 2, accent, 1) + '</svg>\n';
}
