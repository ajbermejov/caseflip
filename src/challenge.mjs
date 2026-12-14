import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { taskInput, validateCase, documentsFor } from './schema.mjs';
import { freshDir, save, json } from './reports.mjs';

// Add one order-invariance probe to an explicitly curated set of edits. Never
// infer a missing-document answer or reuse the original key for a factual edit.
export function challenge(test) {
  validateCase(test);
  const variants = Object.entries(test.variants);
  const pairs = variants.map(([name, v]) => ({
    name,
    documents: documentsFor(test, name),
    expect: v.expect
  }));
  if (Object.keys(pairs[0].documents).length > 1) {
    pairs.push({
      ...pairs[0],
      name: null,
      documents: Object.fromEntries(Object.entries(pairs[0].documents).reverse())
    });
  }
  const key = { ...test, variants: {} };
  const prompts = {};
  const mapping = {};
  for (const [i, pair] of pairs.entries()) {
    const id = 'sample' + String(i + 1).padStart(3, '0');
    const change = Object.fromEntries(
      [...new Set([...Object.keys(key.documents), ...Object.keys(pair.documents)])]
        .filter((k) => key.documents[k] !== pair.documents[k])
        .map((k) => [k, Object.hasOwn(pair.documents, k) ? pair.documents[k] : null])
    );
    key.variants[id] = { change, expect: pair.expect };
    const source = taskInput(test, pair.name ?? pairs[0].name);
    prompts[id] = { ...source, documents: pair.documents };
    mapping[id] = { variant: pair.name ?? pairs[0].name, reverseOrder: pair.name === null };
  }
  return { key: validateCase(key), prompts, mapping };
}

export function prepareChallenge(test, path) {
  const { key, prompts, mapping } = challenge(test);
  const dir = freshDir(path);
  const out = join(dir, 'inputs');
  mkdirSync(out);
  save(dir, 'private-case.json', json(key));
  save(dir, 'private-map.json', json(mapping));
  for (const [id, input] of Object.entries(prompts)) save(out, id + '.json', json(input));
  const template = Object.fromEntries(Object.keys(prompts).map((k) => [k, null]));
  for (const arm of ['before', 'after']) save(dir, arm + '.json', json(template));
  return dir;
}
