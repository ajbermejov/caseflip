import { readFileSync } from 'node:fs';
import { compare } from './engine.mjs';

export const load = (path) => JSON.parse(readFileSync(path, 'utf8'));
export function examples() {
  return ['release', 'dossier', 'meeting'].map((id) => {
    const read = (file) => load(new URL(`../examples/${id}/${file}.json`, import.meta.url));
    const test = read('case');
    const diff = compare(test, read('without'), read('with'));
    return { test, report: { synthetic: true, ...diff } };
  });
}

// Keep the original three-case benchmark frozen. The walkthrough is an extra demo.
export function demoCases() {
  const read = (file) => load(new URL('../examples/timezone/' + file + '.json', import.meta.url));
  const test = read('case');
  const diff = compare(test, read('before'), read('after'));
  return [...examples(), { test, report: { synthetic: true, ...diff } }];
}
