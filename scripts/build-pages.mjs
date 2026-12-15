import { browserEngine } from './browser-engine.mjs';
// Build only from the public recordings and the bundled synthetic cases.
import { typeFiles } from '../src/report/type.mjs';
import { readFileSync, readdirSync, copyFileSync, chmodSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { demoCases } from '../src/examples.mjs';
import assert from 'node:assert/strict';
import { freshDir, save, writeReport, writeWorkspace } from '../src/reports.mjs';
import { renderLab } from '../experiments/field/lab.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dir = freshDir(process.argv[2]);
const read = (file) => readFileSync(file, 'utf8');
const readAsset = (file) => read(join(root, file));
const lab = renderLab(join(dir, 'lab'), undefined, 'en', 'https://ajbermejov.github.io/caseflip/lab/');
const labPage = read(join(lab, 'index.html'));
const embedded = labPage.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/);
const { archived, answers, fields, cases, models } = JSON.parse(embedded[1]);
assert.equal(archived, true);
const variants = Object.entries(cases.npm.variants);
const series = ['index-only', 'index-joins'].map((arm) =>
  variants.flatMap(([variant]) =>
    fields.npm.flatMap((field) =>
      Array.from({ length: 5 }, (_, i) => {
        const row = answers[['q', 'npm', arm, variant, i + 1].join('/')];
        assert.ok(row.valid);
        return {
          variant,
          field,
          round: i + 1,
          score: row.score[field],
          ...JSON.parse(row.raw).fields[field]
        };
      })
    )
  )
);
for (const [i, rows] of series.entries()) {
  const count = (status) => rows.filter((r) => r.score === status).length;
  assert.equal(rows.length, 60);
  assert.deepEqual(
    [count('ok') + count('part'), count('ok')],
    [
      [58, 51],
      [60, 13]
    ][i]
  );
}
const data = JSON.stringify({ series, cases: cases.npm.variants, model: models.q }).replaceAll(
  '<',
  '\\u003c'
);
const version = JSON.parse(readAsset('package.json')).version;
// Browsers can keep a tab icon long after the image in the page has refreshed.
const mark = readAsset('assets/brand/mark.svg');
const markFile = 'caseflip-' + createHash('sha256').update(mark).digest('hex').slice(0, 12) + '.svg';
save(dir, markFile, mark);
save(dir, 'mark.svg', mark); // Keep older HTML and bookmarks working.
const page = (file) => readAsset('site/' + file)
  .replaceAll('@VERSION@', version)
  .replaceAll('@MARK@', './' + markFile);
save(
  dir,
  'study.html',
  page('study.html')
    .replace('@SAMPLE@', () => data)
    .replace(/\.\/(demo\.css|demo\.js|language\.js)"/g, (_, file) => {
      const source = readAsset(file === 'language.js' ? 'src/report/language.js' : 'site/' + file);
      const hash = createHash('sha256').update(source).digest('hex').slice(0, 12);
      return './' + file + '?v=' + hash + '"';
    })
);
const home = page('index.html');
const resources = {
  'start.js':readAsset('site/start.js'),
  'start.css':readAsset('site/start.css'),
  'archive.js':readAsset('site/archive.js'),
  'engine.js':browserEngine(),
  'language.js':readAsset('src/report/language.js')
};
let output = home;
for (const [file,source] of Object.entries(resources)) {
  save(dir,file,source);
  const hash = createHash('sha256').update(source).digest('hex').slice(0,12);
  output = output.replace('./' + file + '"','./' + file + '?v=' + hash + '"');
}
save(dir,'index.html',output);
for (const file of ['demo.css', 'demo.js']) copyFileSync(join(root, 'site', file), join(dir, file));
const fonts = freshDir(join(dir, 'fonts'));
for (const file of typeFiles) copyFileSync(join(root, 'assets/fonts', file), join(fonts, file));
copyFileSync(join(root, 'assets/brand/preview.png'), join(dir, 'preview.png'));
const examples = freshDir(join(dir, 'examples'));
const runs = demoCases();
for (const { report } of runs) writeReport(examples, report);
writeWorkspace(examples, runs, 'en', true);
save(
  dir,
  'robots.txt',
  'User-agent: *\nAllow: /\nSitemap: https://ajbermejov.github.io/caseflip/sitemap.xml\n'
);
save(
  dir,
  'sitemap.xml',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://ajbermejov.github.io/caseflip/</loc></url><url><loc>https://ajbermejov.github.io/caseflip/study.html</loc></url></urlset>\n'
);
for (const item of readdirSync(dir, { recursive: true })) {
  const path = join(dir, item);
  chmodSync(path, statSync(path).isDirectory() ? 0o755 : 0o644);
}
console.log('Caseflip Pages → ' + dir);
