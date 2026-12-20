// Stage only the approved runtime in a private mount outside the game repo.
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,realpathSync,writeFileSync} from 'node:fs';
import {join,relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const revision='0a25d1b261bc98106a2e1d050d66b776e25a5e50';
const [source,mount]=process.argv.slice(2);
if(!source || !mount)throw Error('Expected Shared/Crownfall and an existing private runtime directory');
const repo=fileURLToPath(new URL('../',import.meta.url));
if(!relative(repo,realpathSync(mount)).startsWith('../'))throw Error('Keep private files outside the game checkout');
const manifest=readFileSync(join(source,'manifest.json'));
if(createHash('sha256').update(manifest).digest('hex')!=='e2db2682afd72998d3328c82cbe25bbbd0b98fc415faa3e51e913022cd8a2dee')throw Error('Unexpected art manifest');
const entries=JSON.parse(manifest).files;
const dir='champions/varr/source/Game/public/royal/';
function verified(name){
  const file=entries.find(f=>f.path===dir+name);
  const bytes=readFileSync(join(source,dir,name));
  if(!file || createHash('sha256').update(bytes).digest('hex')!==file.sha256)throw Error('Unverified '+name);
  return bytes;
}
// Supply Hand's Three.js to the private module so both use one WebGL renderer.
const {outputFiles}=await build({
  entryPoints:['varr/marshal.js'],bundle:true,format:'iife',globalName:'runtime',
  define:{'import.meta.url':'runtimeUrl'},minify:true,write:false,
  banner:{js:'export function create(T){const runtimeUrl=import.meta.url;'},footer:{js:'return runtime;}'},
  plugins:[{name:'approved-runtime',setup(api){
    api.onResolve({filter:/\.js$/},({path})=>({path:'varr/'+path.split('/').pop(),namespace:'royal'}));
    api.onLoad({filter:/.*/,namespace:'royal'},({path})=>({
      contents:verified(path).toString().replace("import * as T from '../lib/three.module.min.js'",'')
    }));
  }}]
});
const out=join(mount,revision,'royal');
for(const name of ['varr/lion.webp','varr/ermine.webp','varr/regent.webp','gloaming/varr-face.webp',
  ...[1,2,3].flatMap(rank=>['b','h'].map(level=>'varr/'+rank+level+'.mesh'))]){
  const target=join(out,name);
  mkdirSync(join(target,'..'),{recursive:true});
  writeFileSync(target,verified(name));
}
writeFileSync(join(out,'varr/lighting.mjs'),outputFiles[0].contents);
