import { readFileSync } from 'node:fs';

const asset = (file) => readFileSync(new URL('../../assets/' + file, import.meta.url));
const read = (file) => asset('fonts/' + file);
export const mark = 'data:image/svg+xml;base64,' + asset('brand/mark.svg').toString('base64');
const notices = ['plex-sans-OFL.txt', 'plex-mono-OFL.txt', 'barlow-OFL.txt'];
const source = read('type.css').toString('utf8');
const faces = [...source.matchAll(/url\(([\w-]+\.woff2)\)/g)].map((match) => match[1]);

// The site serves these files locally. Self-contained reports embed the same bytes.
export const typeFiles = ['type.css', ...faces, ...notices];
export const licenses = notices.map((name) => read(name).toString('utf8')).join('\n');
export const typography = source.replace(
  /url\(([\w-]+\.woff2)\)/g,
  (_, file) => 'url(data:font/woff2;base64,' + read(file).toString('base64') + ')'
);
