import { typography, licenses, mark } from '../../src/report/type.mjs';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const sha = (str) => createHash('sha256').update(str).digest('base64');
const version = JSON.parse(read('../../package.json')).version;
export function html(data, locale = 'en', overview = false) {
  const css = typography + read('field.css') + read('explorer.css'),
    js = [
      read('../../src/report/language.js'),
      read('../../src/report/download.js'),
      read('explorer.js')
    ].join('\n');
  const inert = JSON.stringify(data)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026');
  return read('template.html')
    .replaceAll('@MARK@', mark)
    .replace('@HOME@', overview ? 'href="../index.html"' : '')
    .replace('@LANG@', locale === 'es' ? 'es' : 'en')
    .replaceAll('@VERSION@', version)
    .replace('@CSSHASH@', sha(css))
    .replace('@JSHASH@', sha(js))
    .replace('@LICENSES@', () => licenses)
    .replace('@STYLE@', () => css)
    .replace('@SCRIPT@', () => js)
    .replace('@DATA@', () => inert);
}
