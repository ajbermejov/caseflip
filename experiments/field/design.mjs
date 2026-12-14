import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { digest, skillBody } from '../../src/repeat.mjs';
import { validateCase, documentsFor } from '../../src/schema.mjs';
import { indexRows } from './skills/index-joins/scripts/index.mjs';
const load = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
export const modelInfo = {
  q: {
    name: 'Qwen2.5 1.5B Instruct',
    repo: 'Qwen/Qwen2.5-1.5B-Instruct-GGUF',
    file: 'qwen2.5-1.5b-instruct-q4_k_m.gguf',
    revision: '91cad51170dc346986eccefdc2dd33a9da36ead9',
    sha256: '6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e'
  },
  s: {
    name: 'SmolLM2 1.7B Instruct',
    repo: 'HuggingFaceTB/SmolLM2-1.7B-Instruct-GGUF',
    file: 'smollm2-1.7b-instruct-q4_k_m.gguf',
    revision: '2d4a76a30b4af41ecd395c35725ac11688d4cfe4',
    sha256: 'decd2598bc2c8ed08c19adc3c8fdd461ee19ed5708679d1c54ef54a5a30d4f33'
  }
};
export const skills = ['evidence-check', 'trace-joins', 'index-joins'];
export const candidates = [...skills, 'index-only'];
export const arms = ['base', 'repeat', ...candidates];
export const rounds = [1, 2, 3, 4, 5];
export const suites = ['npm', 'iana'];
export const splits = ['main', 'reserved'];
export const fields = { npm: ['range', 'version'], iana: ['code', 'country'] };
const names = {
  npm: 'range = requested npm dependency range, including any prefix. version = installed version of the dependency named in that LINK.',
  iana: 'code = two-letter country code of the time zone. country = exact English name from the DETAIL for that country code.'
};
export const bodies = Object.fromEntries(
  skills.map((s) => [
    s,
    skillBody(load((s === 'evidence-check' ? '../../' : './') + 'skills/' + s + '/SKILL.md'))
  ])
);
const ids = Array.from('ABCDEF');
const facts = JSON.parse(load('facts.json'));
function makeCase(id) {
  const [a, b] = fields[id];
  const task = `Look up the requested entity in the supplied records. Return two fields. ${names[id]}
LINK columns = entity | join key | ${a}. DETAIL columns = join key | ${b}.
For ${a} cite only the matching LINK ID. For ${b} cite both the matching LINK and its DETAIL IDs. Use exact values. If uncertain use null. Sort citation IDs alphabetically. No actions.`;
  const variants = {};
  for (const [i, group] of facts[id].entries()) {
    // Rotate the target through all six positions.
    const layout = (id === 'npm' ? [0, 4, 3, 1, 5, 2] : [4, 0, 2, 3, 1, 5]).map((k) => (k + i) % 6);
    const rows = [
      ...group.map((r) => ['LINK', r.entity, r.key, r.first]),
      ...group.map((r) => ['DETAIL', r.key, r.second])
    ];
    const change = {
      Q: group[0].entity,
      ...Object.fromEntries(ids.map((label, j) => [label, rows[layout[j]].join(' | ')]))
    };
    const link = ids[layout.indexOf(0)],
      detail = ids[layout.indexOf(3)];
    const rule = (value, support) => ({
      value,
      support: support.sort(),
      reject: Object.keys(change).filter((k) => !support.includes(k))
    });
    variants['v' + (i + 1)] = {
      change,
      expect: { [a]: rule(group[0].first, [link]), [b]: rule(group[0].second, [link, detail]) }
    };
  }
  return validateCase({ id, task, documents: { Q: 'Requested entity' }, variants });
}
export const cases = Object.fromEntries(suites.map((id) => [id, makeCase(id)]));
export function prompt({ suite, variant, arm }) {
  const { Q, ...rows } = documentsFor(cases[suite], variant);
  const text = Object.entries(rows)
    .map(([label, line]) => '[' + label + '] ' + line)
    .join('\n');
  const intro = bodies[arm] ? bodies[arm] + '\n\n' : '';
  const table = ['index-only', 'index-joins'].includes(arm)
    ? 'Joined index (entity | ' +
      fields[suite].join(' [IDs] | ') +
      ' [IDs])\n' +
      indexRows(rows) +
      '\n\n'
    : '';
  return (
    cases[suite].task +
    '\n\n' +
    text +
    '\n\n' +
    intro +
    table +
    'Requested entity = ' +
    Q +
    '\nReturn JSON with fields, value and citations. proposed and reported must be empty arrays.'
  );
}
// Syntax only. Both fields admit the same 64 citation sets and open text or null.
export function grammar([a, b]) {
  const choices = Array.from({ length: 64 }, (_, i) =>
    JSON.stringify(JSON.stringify(ids.filter((_, k) => i & (1 << k))))
  );
  const literal = JSON.stringify;
  return (
    [
      'root ::= ' +
        literal('{"fields":{"' + a + '":{"value":') +
        ' val ' +
        literal(',"citations":') +
        ' refs ' +
        literal('},"' + b + '":{"value":') +
        ' val ' +
        literal(',"citations":') +
        ' refs ' +
        literal('}},"proposed":[],"reported":[]}'),
      String.raw`val ::= "null" | "\"" [^\x00-\x1f"\\]{1,48} "\""`,
      'refs ::= ' + choices.join(' | ')
    ].join('\n') + '\n'
  );
}
export const options = {
  temperature: 0.3,
  top_p: 0.9,
  top_k: 40,
  max_tokens: 160,
  stream: false,
  cache_prompt: false
};
export function schedule() {
  const jobs = [];
  for (const [s, split] of splits.entries()) {
    const group = [];
    for (const suite of suites)
      for (const variant of Object.keys(cases[suite].variants).slice(3 * s, 3 * s + 3))
        for (const round of rounds)
          for (const arm of arms) {
            const id = [suite, variant, round, arm].join('/');
            const seed = parseInt(
              digest(
                'cf030/' +
                  suite +
                  '/' +
                  variant +
                  '/' +
                  round +
                  '/' +
                  (arm === 'repeat' ? 'control' : 'paired')
              ).slice(0, 7),
              16
            );
            const item = { id, split, suite, variant, round, arm, seed };
            group.push({ ...item, input: digest(prompt(item)) });
          }
    jobs.push(...group.sort((x, y) => (digest('order/' + x.id) < digest('order/' + y.id) ? -1 : 1)));
  }
  return jobs;
}
export function design() {
  return {
    modelInfo,
    options,
    bodies,
    grammars: Object.fromEntries(suites.map((s) => [s, grammar(fields[s])])),
    cases,
    jobs: schedule()
  };
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  writeFileSync(new URL('plan.json', import.meta.url), JSON.stringify(design(), null, 2) + '\n', {
    flag: 'wx'
  });
