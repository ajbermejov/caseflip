import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compare, PASS } from '../src/engine.mjs';
import { load } from '../src/examples.mjs';

test('the first three JSON blocks in the guide are a complete fourth case', () => {
  const guide = readFileSync(new URL('../docs/cases.md', import.meta.url), 'utf8');
  const blocks = [...guide.matchAll(/```json\n([\s\S]*?)\n```/g)].map(m => JSON.parse(m[1]));
  const files = ['case', 'before', 'after'].map(name =>
    load(new URL('../examples/timezone/' + name + '.json', import.meta.url)));
  assert.deepEqual(blocks.slice(0, 3), files);
  const r = compare(...files);
  assert.equal(r.status, PASS);
  assert.deepEqual(r.changes.map(c => c.kind), ['improvement', 'improvement']);
});

for (const [file, lang] of [['README.md', 'en'], ['docs/es.md', 'es']]) {
  test(file + ' walks through the citations for field 36 in the recorded npm trial', () => {
    const guide = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    const trial = 'https://ajbermejov.github.io/caseflip/study.html?lang=';
    const section = guide.split('\n## ').find(s => s.includes('](' + trial + lang + ')'));
    assert.ok(section, 'Link to the recorded trial, separate from the editable demo');
    const intro = section.split('\n|')[0];
    for (const locale of ['en', 'es']) {
      assert.ok(intro.includes('](' + trial + locale + ')'), 'Missing trial link for ' + locale);
    }

    const text = intro.replaceAll('**', '').replaceAll('`', '').replace(/\s+/g, ' ');
    if (lang === 'en') {
      assert.match(text, /field 36 \(ssri, installed version, round 1\).*Sources cited.*Required sources/);
      assert.match(text, /7\.1\.2\b.*Table only cites B and D\b.*\bread\b.*With instructions.*\bno citations\b/);
    } else {
      assert.match(text, /campo 36 \(ssri, versión instalada, ronda 1\).*Fuentes citadas.*Fuentes exigidas/);
      assert.match(text, /7\.1\.2\b.*Solo tabla cita B y D\b.*\bread\b.*Con instrucciones no aporta citas\b/);
    }
    assert.match(text, /\bC\b.*\bssri\b.*\bminipass\b.*\^7\.0\.3\b.*\bA\b.*7\.1\.2\b/);
  });
}

test('both quick starts link the local walkthrough to the matching live demo', () => {
  const root = new URL('../', import.meta.url);
  const { version } = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
  for (const [file, lang] of [['README.md', 'en'], ['docs/es.md', 'es']]) {
    const url = new URL(file, root);
    const intro = readFileSync(url, 'utf8').split('\n## ')[0];
    assert.ok(intro.includes(version), file + ' should show the current version');
    const clip = intro.match(/\[!\[([^\]]+)\]\(([^)]+\.gif)\)\]\(([^)]+)\)/);
    assert.ok(clip && clip[1].includes('UTC'), file + ' needs the CSV example and alt text');
    assert.equal(clip[3], 'https://ajbermejov.github.io/caseflip/?lang=' + lang);
    const asset = new URL(clip[2], url);
    assert.equal(asset.href, new URL('assets/demo/quick-' + lang + '.gif', root).href);
    assert.equal(readFileSync(asset).toString('ascii', 0, 6), 'GIF89a');
    assert.ok(intro.includes(clip[3] + '#case'));
  }
});
