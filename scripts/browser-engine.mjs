// Package only the named, static modules used by these checks. Classic scripts
// let an extracted site run directly from file:// with no local web server.
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';

export function browserEngine() {
  const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  const files = Object.fromEntries(['run.mjs','caseflip.yml.example','README.md']
    .map(name => [name,read('starter/'+name)]));
  files.LICENSE = read('LICENSE');
  const done = new Set(), pieces = [];
  function bundle(file) {
    if (done.has(file)) return;
    if (!/^(src\/(agents\/)?[a-z]+|site\/cases)\.mjs$/.test(file))
      throw Error('Unexpected browser dependency ' + file);
    let source = read(file);
    if (file.startsWith('src/')) files[file] = source;
    // The result constants share one declaration in the engine.
    const exposed = file === 'src/agents/results.mjs' ? ['FAIL','UNKNOWN'] : [];
    source = source.replace(/^import \{ ([^}]+) \} from '([^']+)';$/gm, (_, names, spec) => {
      if (spec === 'node:perf_hooks' && names === 'performance') return '';
      const dep = posix.join(posix.dirname(file), spec);
      bundle(dep);
      return 'const { ' + names + ' } = modules[' + JSON.stringify(dep) + '];';
    });
    source = source.replace(/^export \{ ([^}]+) \} from '([^']+)';$/gm, (_, names, spec) => {
      const dep = posix.join(posix.dirname(file), spec);
      bundle(dep);
      for (const name of names.split(', ')) exposed.push(name + ':modules[' + JSON.stringify(dep) + '].' + name);
      return '';
    });
    source = source.replace(/^export (function|const) (\w+)/gm, (_,kind,name) => {
      exposed.push(name);
      return kind+' '+name;
    });
    if (/^\s*(import |export )/m.test(source)) throw Error('Unsupported declaration in ' + file);
    pieces.push('modules[' + JSON.stringify(file) + '] = (()=>{\n' + source +
      '\nreturn {' + exposed.join(',') + '};\n})();');
    done.add(file);
  }
  bundle('src/engine.mjs');
  bundle('site/cases.mjs');
  return ["'use strict';", 'const Caseflip = (()=>{ const modules = {};',
    ...pieces, 'return {engine:modules["src/engine.mjs"], quick:modules["site/cases.mjs"], files:'+
    JSON.stringify(files)+'};})();'].join('\n');
}
