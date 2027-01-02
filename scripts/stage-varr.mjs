// Stage only the approved runtime in a private mount outside the game repo.
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,realpathSync,writeFileSync} from 'node:fs';
import {join,relative,posix} from 'node:path';
import {fileURLToPath} from 'node:url';

const [source,mount,champion='varr']=process.argv.slice(2);
if(!['kael','varr'].includes(champion))throw Error('Unsupported champion');
const kael=champion==='kael';
const revision=kael?'5881ab399d95902502bbf9874f48ab59d9d2424a':'0a25d1b261bc98106a2e1d050d66b776e25a5e50';

if(!source || !mount)throw Error('Expected Shared/Crownfall and an existing private runtime directory');
const repo=fileURLToPath(new URL('../',import.meta.url));
if(!relative(repo,realpathSync(mount)).startsWith('../'))throw Error('Keep private files outside the game checkout');
const manifest=readFileSync(join(source,'manifest.json'));
const expected=kael?'582a036a05ceac805566b9e512c025a62e93ec9c5ebf85b5b5b18976a04ac41b':'e2db2682afd72998d3328c82cbe25bbbd0b98fc415faa3e51e913022cd8a2dee';
if(createHash('sha256').update(manifest).digest('hex')!==expected)throw Error('Unexpected art manifest');
const entries=JSON.parse(manifest).files;
const dir=(kael?'':'champions/varr/')+'source/Game/public/royal/';
function verified(name,base=dir){
  const file=entries.find(f=>f.path===base+name);
  const bytes=readFileSync(join(source,base,name));
  if(!file || createHash('sha256').update(bytes).digest('hex')!==file.sha256)throw Error('Unverified '+name);
  return bytes;
}
// Supply Hand's Three.js to the private module so both use one WebGL renderer.
const {outputFiles}=await build({
  entryPoints:[kael?'adapter.js':'varr/marshal.js'],bundle:true,format:'iife',globalName:'runtime',
  define:{'import.meta.url':'runtimeUrl'},minify:true,write:false,
  banner:{js:'export function create(T){const runtimeUrl=import.meta.url;'},footer:{js:'return runtime;}'},
  plugins:[{name:'approved-runtime',setup(api){
    api.onResolve({filter:/\.js$/},({path,importer})=>({path:posix.join(posix.dirname(importer),path),namespace:'royal'}));
    api.onLoad({filter:/.*/,namespace:'royal'},({path})=>({
      contents:path==='adapter.js' ? readFileSync(new URL('./kael-adapter.mjs',import.meta.url),'utf8') : verified(path).toString().replace("import * as T from '../lib/three.module.min.js'",'')
    }));
  }}]
});
const root=join(mount,revision);
function stage(path,data){
  const target=join(root,path);
  mkdirSync(join(target,'..'),{recursive:true});
  if(!relative(realpathSync(mount),realpathSync(join(target,'..'))).startsWith(revision+'/'))throw Error('Outside private mount');
  writeFileSync(target,data);
}
if(kael){
  stage('royal/legacy/regent.webp',verified('regent.webp','champions/varr/source/Game/public/royal/varr/'));
  stage('royal/gloaming/kael-face.webp',verified('gloaming/kael-face.webp'));
  for(const rank of [1,2,3]){
    const path='assets/champions/kael/star_'+rank+'/';
    for(const name of ['model.glb','miniature.png'])stage(path+name,verified(path+name,'public/'));
    const portrait='champions/kael/portraits/star_'+rank+'.glb';
    stage('assets/'+portrait,verified(portrait,''));
    for(const level of ['b','h']){
      const mesh='legacy/mesh/kael'+rank+level+'.mesh';
      stage('royal/'+mesh,readFileSync(join(source,dir,mesh)));
    }
  }
}else{
  for(const name of ['varr/lion.webp','varr/ermine.webp','varr/regent.webp','gloaming/varr-face.webp',
    ...[1,2,3].flatMap(rank=>['b','h'].map(level=>'varr/'+rank+level+'.mesh'))]){
    stage('royal/'+name,verified(name));
  }
}
stage(kael?'royal/legacy/lighting.mjs':'royal/varr/lighting.mjs',outputFiles[0].contents);
