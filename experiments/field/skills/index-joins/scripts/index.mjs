// Input: an object {ID: "LINK | entity | key | value", ID: "DETAIL | key | value", ...}.
// Never accepts a target, a case or a key of expected answers.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export function indexRows(rows) {
  const all = Object.entries(rows).map(([id, line]) => {
    const [type, ...cols] = line.split(' | ');
    if (!/^[A-Z]$/.test(id) || cols.length !== { LINK: 3, DETAIL: 2 }[type] || cols.some((x) => !x))
      throw Error('Invalid row');
    return { id, type, cols };
  });
  const links = all.filter((x) => x.type === 'LINK');
  return links
    .map(({ id, cols: [entity, key, first] }) => {
      const matches = all.filter((x) => x.type === 'DETAIL' && x.cols[0] === key);
      const detail = matches.length === 1 ? matches[0] : null;
      if (links.filter((x) => x.cols[0] === entity).length !== 1) return entity + ' | ambiguous';
      return (
        entity +
        ' | ' +
        first +
        ' [' +
        id +
        '] | ' +
        (detail ? detail.cols[1] + ' [' + [id, detail.id].sort().join(',') + ']' : '? []')
      );
    })
    .join('\n');
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  console.log(indexRows(JSON.parse(readFileSync(0, 'utf8'))));
