// Copy only the approved portable models into a private sibling of the game.
import {existsSync,readFileSync,writeFileSync,mkdirSync,realpathSync} from 'node:fs';
import {dirname,join,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const [source,destination]=process.argv.slice(2);
const revision='9e4f6cfbdfa25a82765f28d7c50a197c2b5c5471';
const repo=fileURLToPath(new URL('../',import.meta.url));
const mount=realpathSync(destination);
if(!relative(repo,mount).startsWith('../'))throw Error('Private mount must be outside the game checkout');
const digest=data=>createHash('sha256').update(data).digest('hex');
const manifest=readFileSync(join(source,'manifest.json'));
if(digest(manifest)!=='69ddcc5a12d0a48edbec61869912df7d4cf28a47a0ffcaf7196c9a6bf21825bb')throw Error('Expected art revision '+revision);
const hashes=new Map(JSON.parse(manifest).files.map(f=>[f.path,f.sha256]));
function stage(path,target){
  const data=readFileSync(join(source,path));
  if(digest(data)!==hashes.get(path))throw Error('Unverified '+path);
  const file=join(mount,revision,'assets/champions',target);
  mkdirSync(dirname(file),{recursive:true});
  if(realpathSync(dirname(file))!==dirname(file))throw Error('Unexpected symlink');
  if(existsSync(file) && realpathSync(file)===file && digest(readFileSync(file))===hashes.get(path))return;
  writeFileSync(file,data,{flag:'wx'});
}
// Varr retains the independent Arena renderer staged with stage-varr.mjs.
for(const id of ['bramble','kira','grimm','pip']){
  for(const star of [1,2,3]){
    for(const name of ['model.glb','miniature.png']){
      const path=id+'/star_'+star+'/'+name;
      stage('public/assets/champions/'+path,path);
    }
    const portrait=id+'/portraits/star_'+star+'.glb';
    stage('champions/'+portrait,portrait);
  }
}
console.log('VITE_ENTRANCE_ASSETS_URL=/crownfall-models/'+revision+'/');
