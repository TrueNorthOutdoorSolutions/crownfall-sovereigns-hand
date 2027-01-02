// Run with npx tsx scripts/sync-arena-story.ts ../arena [--check] against a trusted Arena checkout.
import { execFileSync } from 'node:child_process';
import { strict as assert } from 'node:assert';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import canon from '../prototype-v0.2/data/canon-snapshot.json';
import { ALL_LINES } from '../src/v02/content/cards';

const root = resolve(process.argv[2] || '../arena');
const load = (path: string) => import(pathToFileURL(resolve(root, path)).href);
const data = 'src/data/champions.ts', story = 'src/campaign/content/act1Approved.ts';
const approvals = 'docs/campaign-voice/data/approvals.json';
const git = (...args: string[]) => execFileSync('git', ['-C', root, ...args], {encoding:'utf8'}).trim();
assert(!git('status','--porcelain','--',data,story,approvals), 'Commit the Arena sources before syncing.');
const { CHAMPIONS } = await load(data);
const { APPROVED_SCENES } = await load(story);
const approved = JSON.parse(readFileSync(resolve(root, approvals),'utf8')).rounds.flatMap((r: { scenes:string[] }) => r.scenes);
assert.deepEqual(new Set(APPROVED_SCENES.map((s:{key:string}) => s.key)), new Set(approved));
assert.equal(canon.champions.length, 55);
assert.equal(Object.keys(CHAMPIONS).length, canon.champions.length);
for (const c of canon.champions) {
  const arena = Object.values(CHAMPIONS as Record<string, typeof c>).find(x => x.id === c.id)!;
  for (const key of ['name','title','lore'] as const) assert.equal(c[key], arena[key], c.id + ' ' + key);
  for (const set of [1,2]) {
    const line = ALL_LINES.find(l => l.canonId === c.id && (l.set ?? 1) === set)!;
    assert.equal(line.name,c.name);
    assert.deepEqual(line.origins,c.origins);
  }
}
const file = 'src/v02/campaign/arenaStory.json';
const output = JSON.stringify({
  source: 'TrueNorthOutdoorSolutions/crownfall-arena-of-ascension',
  revision: git('log','-1','--format=%H','--',data,story,approvals),
  scenes: APPROVED_SCENES,
}, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(readFileSync(file,'utf8'),output);
else writeFileSync(file,output);
console.log(canon.champions.length, 'champions verified,', APPROVED_SCENES.length, 'approved scenes');
