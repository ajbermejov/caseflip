import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { explainCheck } from './explain.mjs';
import { documentsFor } from '../schema.mjs';

const bytes = (file) => readFileSync(new URL(file, import.meta.url));
const text = (file) => bytes(file).toString('utf8');
const b64 = (file) => bytes(file).toString('base64');
const digest = (text) => createHash('sha256').update(text).digest('base64');
const script = [text('language.js'), text('download.js'), explainCheck.toString(), text('app.js')].join(
  '\n'
);
const version = JSON.parse(text('../../package.json')).version;
const fonts = ['geist', 'geist-mono'];
const styles =
  fonts
    .map(
      (name) =>
        `@font-face{font-family:${name};font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${b64('../../assets/fonts/' + name + '.woff2')}) format('woff2')}`
    )
    .join('') +
  text('app.css') +
  text('flow.css') +
  text('study.css');
const mark = 'data:image/svg+xml;base64,' + b64('../../assets/brand/mark.svg');
const licenses = fonts.map((name) => text('../../assets/fonts/' + name + '-OFL.txt')).join('\n');

// The sole executable script is fixed and hash-pinned. Input, including pasted prose,
// is transported as inert JSON. Never interpolate a case into markup or a script.
export function standalone(runs, locale = 'en', overview = false) {
  const data = JSON.stringify(
    runs.map(({ report, test, study, repeat, exports }) => ({
      exports,
      report,
      study,
      repeat,
      task: test.task,
      policy: test.actions,
      documents: Object.fromEntries(
        (report.after ?? [report]).map(({ variant }) => [variant, documentsFor(test, variant)])
      )
    }))
  )
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026');
  const lang = locale === 'es' ? 'es' : 'en';
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${digest(script)}'; style-src 'sha256-${digest(styles)}'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'; connect-src 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Caseflip · v${version}</title>
<link rel="icon" href="${mark}">
<style>${styles}</style>
</head>
<body>
<header><div class="top wrap">
  <div class="brand">${overview ? '<a href="../index.html" aria-label="Caseflip · Inicio">‹</a>' : ''}<img width="31" height="31" alt="" src="${mark}">Caseflip <small>v${version}</small></div>
  <nav id="nav"></nav>
  <div class="tools" id="tools"></div>
</div></header>
<main class="wrap">
  <div class="intro" id="intro"></div>
  <div class="bar" id="bar"></div>
  <div id="view"></div>
  <footer id="footer"></footer>
</main>
<dialog id="dialog"></dialog>
<noscript>Enable JavaScript to inspect the local report. The Markdown and JSON versions work without it.</noscript>
<script id="data" type="application/json">${data}</script>
<script>${script}</script>
<template id="font-licenses">
${licenses}
</template>
</body>
</html>
`;
}
