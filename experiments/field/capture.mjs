// Recreate the public scalar snapshot only on a matching installation.
// Run from the repository root. Refuse to replace an existing file.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import assert from 'node:assert/strict';
const load = (p) => readFileSync(p, 'utf8');
const lib = resolve(process.execPath, '../../lib/node_modules/npm');
const pkg = (p) => JSON.parse(load(join(p, 'package.json')));
const npmVersion = pkg(lib).version;
const zones = '/usr/share/zoneinfo/';
const tzVersion = load(zones + '+VERSION').trim();
assert.equal(npmVersion, '11.9.0');
assert.equal(tzVersion, '2026f');
function table(file, key, value) {
  return new Map(
    load(zones + file)
      .split(/\r?\n/)
      .filter((s) => s && !s.startsWith('#'))
      .map((s) => {
        const x = s.split('\t');
        return [x[key], x[value]];
      })
  );
}
const iso = table('iso3166.tab', 0, 1),
  zone = table('zone.tab', 2, 0);
const names = [
  ['Atlantic/Canary', 'Atlantic/Bermuda', 'Pacific/Guam'],
  ['Asia/Kathmandu', 'Asia/Tokyo', 'Asia/Kolkata'],
  ['Pacific/Chatham', 'Australia/Brisbane', 'Pacific/Honolulu'],
  ['Atlantic/Madeira', 'Europe/Berlin', 'Europe/Madrid'],
  ['America/St_Johns', 'Europe/Dublin', 'Europe/London'],
  ['Indian/Mauritius', 'Africa/Nairobi', 'Africa/Cairo']
];
const edges = [
  ['which:isexe', 'nopt:abbrev', 'read:mute-stream'],
  ['node-gyp:semver', 'debug:ms', 'make-fetch-happen:cacache'],
  ['glob:path-scurry', 'npm-pick-manifest:npm-install-checks', 'tar:minizlib'],
  ['ssri:minipass', 'promzard:read', 'npm-registry-fetch:jsonparse'],
  ['hosted-git-info:lru-cache', 'is-cidr:cidr-regex', 'string-width:emoji-regex'],
  ['npm-package-arg:proc-log', '@npmcli/agent:agent-base', 'minimatch:@isaacs/brace-expansion']
];
function installed(pair) {
  const [entity, key] = pair.split(':');
  const parent = join(lib, 'node_modules', entity),
    p = pkg(parent);
  const child = [parent, ...(entity.startsWith('@') ? [resolve(parent, '..')] : []), lib]
    .map((d) => join(d, 'node_modules', key))
    .find((d) => existsSync(join(d, 'package.json')));
  const c = pkg(child);
  assert.equal(c.name, key);
  assert.ok(p.dependencies[key]);
  return { entity, parentVersion: p.version, key, first: p.dependencies[key], second: c.version };
}
const result = {
  npmVersion,
  tzVersion,
  npm: edges.map((g) => g.map(installed)),
  iana: names.map((g) =>
    g.map((entity) => {
      const key = zone.get(entity);
      assert.ok(iso.has(key));
      return { entity, key, first: key, second: iso.get(key) };
    })
  )
};
writeFileSync(process.argv[2], JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
