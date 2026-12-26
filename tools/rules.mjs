// The checks Banana makes on a theme.json, so that a theme this repository accepts is one the app accepts.
import { LAYERS, SURFACES, TEXTS, VARIABLES } from './variables.mjs';

export const MAX_THEME_BYTES = 16 * 1024;
const FIELDS = ['id', 'name', 'author', 'version', 'base', 'colors'];
const UNPRINTABLE = /[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u180e\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/;

// The app trims what Unicode calls white space, which is not quite what trim() does.
const SPACE_AROUND = /^\p{White_Space}+|\p{White_Space}+$/gu;
export const trimmed = text => text.replace(SPACE_AROUND, '');

export const isId = id => typeof id === 'string' && id.length <= 40 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id);

/* #rgb, #rgba, #rrggbb or #rrggbbaa, as [r, g, b, alpha from 0 to 1]. */
export function hex(value) {
 const digits = typeof value === 'string' && /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(value)?.[1];
 if (!digits) return null;
 const wide = digits.length < 6 ? [...digits].map(c => c + c).join('') : digits;
 const [r, g, b, a = 255] = wide.match(/../g).map(pair => parseInt(pair, 16));
 return [r, g, b, a / 255];
}
/* A built-in value: hex, rgba(...) or transparent. */
function builtIn(value) {
 if (value === 'transparent') return [0, 0, 0, 0];
 return hex(value) || /^rgba\((.*)\)$/.exec(value)[1].split(',').map(Number);
}
/* What Banana shows for a variable: the theme's color, or the base's own. */
export function color(name, theme) {
 const own = theme.colors?.[name];
 if (own !== undefined) return hex(own);
 const [, dark, light] = VARIABLES[name];
 const value = theme.base === 'light' ? light ?? dark : dark;
 const other = /^var\((.*)\)$/.exec(value);
 return other ? color(other[1], theme) : builtIn(value);
}
const over = (top, under) => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3]));
function luminance(rgb) {
 const part = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
 return 0.2126 * part(rgb[0]) + 0.7152 * part(rgb[1]) + 0.0722 * part(rgb[2]);
}
const contrast = (a, b) => {
 const [x, y] = [luminance(a), luminance(b)];
 return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/* The first text color that would be too hard to read somewhere. */
function unreadable(theme) {
 const of = name => color(name, theme);
 if (contrast(of('--on-accent'), of('--accent')) < 4.5) return ['--on-accent', '--accent'];
 for (const surface of SURFACES) {
  for (const [text, least] of TEXTS) if (contrast(of(text), of(surface)) < least) return [text, surface];
  for (const layer of LAYERS) if (contrast(of('--text'), over(of(layer), of(surface))) < 4.5) return ['--text', layer + ' over ' + surface];
 }
 return null;
}

/* What is wrong with the bytes of `themes/<folder>/theme.json`, in words, or null. */
export function problem(bytes, folder) {
 if (!isId(folder)) return 'the folder name can only have small letters, digits and single hyphens, 40 characters at most';
 if (bytes.length > MAX_THEME_BYTES) return 'theme.json is larger than 16 KB';
 let theme;
 try {
  theme = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
 } catch {
  return 'theme.json is not valid JSON (look for a missing comma or quote)';
 }
 const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
 if (!object(theme)) return 'theme.json is not a theme';
 const extra = Object.keys(theme).find(k => !FIELDS.includes(k));
 if (extra) return `"${extra}" is not a field a theme has`;
 const missing = FIELDS.slice(0, 5).find(k => typeof theme[k] !== 'string');
 if (missing) return `"${missing}" is missing or is not text`;
 if (theme.base !== 'dark' && theme.base !== 'light') return '"base" has to be "dark" or "light"';
 if (theme.colors !== undefined && !object(theme.colors)) return '"colors" has to be a list of names and colors';
 if (theme.id !== folder) return `"id" is "${theme.id}" and the folder is "${folder}"; they have to be the same`;
 for (const [name, value] of Object.entries(theme.colors || {})) {
  if (!Object.hasOwn(VARIABLES, name)) return `${name} is not a color a theme can set`;
  const parsed = hex(value);
  if (!parsed) return `${name} is not a hex color such as #1A2B3C`;
  if (VARIABLES[name][0] && parsed[3] !== 1) return `${name} has to be solid, without see-through`;
 }
 const low = unreadable(theme);
 if (low) return `text would be too hard to read: ${low[0]} on ${low[1]}`;
 for (const field of ['name', 'author']) {
  const value = trimmed(theme[field]);
  // Half a character (a lone surrogate) would make Banana refuse the whole list of themes, not only this one.
  if (!value || [...value].length > 60 || UNPRINTABLE.test(value) || !value.isWellFormed()) return `"${field}" has to be 1 to 60 characters, with no invisible or broken ones`;
 }
 if (!/^[A-Za-z0-9.+-]{1,20}$/.test(theme.version)) return '"version" has to be up to 20 letters, digits, dots, + and -';
 return null;
}
