// Stage the verified private player outside both Git worktrees. Never modify the source.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const revision = '9aa0d489eb2a028689853133e34c11ecfbe47e55';
const [source, destination] = process.argv.slice(2).map(p => realpathSync(p));
if (!source || !destination) throw Error('Expected the private checkout and an existing private server root');
for (const root of [source, realpathSync(fileURLToPath(new URL('../', import.meta.url)))]) {
  const path = relative(root, destination);
  if (!isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep)) throw Error('Use a separate private server root');
}
const target = join(destination, 'vesper');
if (existsSync(target)) throw Error('Use a fresh staging directory');
const git = (...args) => execFileSync('git', args, {cwd: source, encoding: 'utf8'}).trim();
if (git('rev-parse', 'HEAD') !== revision || git('status', '--porcelain')) throw Error('Expected a clean pinned checkout');
execFileSync('python3', ['verify.py'], {cwd: source, stdio: 'inherit'});
const runtime = join(source, 'vesper');
const html = readFileSync(join(runtime, 'index.html'), 'utf8');
if (!html.includes('</body>')) throw Error('Unexpected player entry');
cpSync(runtime, target, {recursive: true, errorOnExist: true, force: false});
cpSync(new URL('./vesper-return.js', import.meta.url), join(target, 'vesper-return.js'));
writeFileSync(join(target, 'index.html'), html.replace('</body>', '<script type="module" src="./vesper-return.js"></script></body>'));
