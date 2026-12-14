// Build only from the public recordings and the bundled synthetic cases.
import { readFileSync, readdirSync, copyFileSync, chmodSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { freshDir, save } from '../src/reports.mjs';
import { renderLab } from '../experiments/field/lab.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dir = freshDir(process.argv[2]);
const read = (file) => readFileSync(file, 'utf8');
const readAsset = (file) => read(join(root, file));
const lab = renderLab(join(dir, 'lab'));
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
save(
  dir,
  'index.html',
  readAsset('site/index.html')
    .replace('@SAMPLE@', () => data)
    .replaceAll('@VERSION@', version)
);
for (const file of ['demo.css', 'demo.js']) copyFileSync(join(root, 'site', file), join(dir, file));
for (const file of [
  'brand/mark.svg',
  'fonts/geist.woff2',
  'fonts/geist-mono.woff2',
  'fonts/geist-OFL.txt',
  'fonts/geist-mono-OFL.txt'
]) {
  copyFileSync(join(root, 'assets', file), join(dir, file.split('/')[1]));
}
copyFileSync(join(root, 'assets/brand/preview.png'), join(dir, 'preview.png'));
execFileSync(process.execPath, [join(root, 'caseflip.mjs'), 'demo', '--out', join(dir, 'examples')]);
save(
  dir,
  'robots.txt',
  'User-agent: *\nAllow: /\nSitemap: https://ajbermejov.github.io/caseflip/sitemap.xml\n'
);
save(
  dir,
  'sitemap.xml',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://ajbermejov.github.io/caseflip/</loc></url></urlset>\n'
);
for (const item of readdirSync(dir, { recursive: true })) {
  const path = join(dir, item);
  chmodSync(path, statSync(path).isDirectory() ? 0o755 : 0o644);
}
console.log('Caseflip Pages → ' + dir);
