import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { demoCases } from '../src/examples.mjs';
import { markdown } from '../src/reports.mjs';
import { explainCheck } from '../src/report/explain.mjs';

const script = readFileSync(new URL('../src/report/language.js', import.meta.url), 'utf8');

function page(url, language, lang = 'en') {
  const document = { documentElement: { lang } };
  const location = new URL(url);
  const history = {
    state: null,
    replaceState(_, title, next) {
      location.href = next.href;
    }
  };
  const api = runInNewContext(script + '\ncaseflipLanguage', {
    URL,
    URLSearchParams,
    document,
    location,
    history,
    navigator: { language }
  });
  return { api, document, location };
}

test('Browser language is a fallback and a shared URL overrides it', () => {
  const base = 'https://example.test/lab/';
  assert.equal(page(base, 'es-MX').api.initial(), 'es');
  assert.equal(page(base, 'fr-FR').api.initial(), 'en');
  assert.equal(page(base + '?lang=es', 'en-US').api.initial(), 'es');
  assert.equal(page(base + '?lang=no', 'es-ES').api.initial(), 'es');
  const { api, document, location } = page(base + '?lang=en&round=2#sources', 'es-ES');
  assert.equal(api.initial(), 'en');
  api.select('es');
  assert.equal(document.documentElement.lang, 'es');
  assert.equal(location.href, base + '?lang=es&round=2#sources');
});

test('Case and trial counts use local wording without zero padding', () => {
  const { api } = page('https://example.test/', 'en');
  assert.equal(api.count(1, 2, 'es'), '1 de 2');
  assert.equal(api.count(36, 60, 'en'), '36 of 60');
  assert.equal(api.count(0, 60, 'es'), '0 de 60');
});
test('Standalone reports respect the CLI language and explicit local links', () => {
  const url = 'file:///lab/index.html';
  const { api, location } = page(url, 'en-US', 'es');
  assert.equal(api.initial(), 'es');
  api.select('en');
  assert.equal(location.href, url);
  assert.equal(page(url + '?lang=es', 'en-US').api.initial(), 'es');
});

test('Translated text keeps case IDs, raw evidence and verdicts intact', () => {
  const runs = demoCases();
  const saved = JSON.stringify(runs);
  for (const { report } of runs) {
    assert.match(markdown(report, 'es'), /Ejemplos sintéticos/);
    assert.match(markdown(report), /Synthetic examples/);
    for (const item of [...report.before, ...report.after]) {
      for (const check of item.checks) {
        assert.equal(explainCheck(check, 'en'), check.reason);
        if (check.reason.startsWith('[')) assert.equal(explainCheck(check, 'es'), check.reason);
        else assert.notEqual(explainCheck(check, 'es'), check.reason);
      }
    }
  }
  assert.match(markdown(runs[0].report, 'es'), /Falta un registro independiente/);
  assert.match(markdown(runs[1].report, 'es'), /Se esperaba una abstención/);
  assert.equal(JSON.stringify(runs), saved);
});

test('Spanish value explanations keep ", got " inside quoted answers', () => {
  const expected = JSON.stringify('Asked for "A", got B');
  const actual = JSON.stringify('Requested C, got "D"');
  const check = { id: 'summary.value', reason: `Expected ${expected}, got ${actual}.` };
  assert.equal(explainCheck(check, 'en'), check.reason);
  assert.equal(explainCheck(check, 'es'), `Se esperaba ${expected} y se obtuvo ${actual}.`);
  const missing = { ...check, reason: `Expected abstain, got ${actual}.` };
  assert.equal(explainCheck(missing, 'es'), `Se esperaba una abstención y se obtuvo ${actual}.`);
});
