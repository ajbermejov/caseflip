import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const sha = (str) => createHash('sha256').update(str).digest('base64');
const version = JSON.parse(read('../../package.json')).version;
export function html(data) {
  const css = read('field.css') + read('explorer.css'),
    js = read('explorer.js');
  const inert = JSON.stringify(data)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026');
  return read('template.html')
    .replace('@DATE@', data.archived ? '14 DIC 2026' : 'NUEVA RECOGIDA')
    .replaceAll('@VERSION@', version)
    .replace('@CSSHASH@', sha(css))
    .replace('@JSHASH@', sha(js))
    .replace('@STYLE@', () => css)
    .replace('@SCRIPT@', () => js)
    .replace('@DATA@', () => inert);
}
