// Optional private runtime. Its revisioned URL is independent of the game switcher.
const root=import.meta.env.VITE_ARENA_ASSETS_URL?.trim();
export const sharedModels=!!root;
const base=new URL('assets/champions/',new URL(root ||
  (import.meta.env.DEV ? location.protocol+'//'+location.hostname+':3240/' : '/'),location.href));

export function modelUrl(id:string,star:number,portrait=false){
  const path=portrait && id==='varr' ? 'varr/portraits/star_'+star+'.glb' : id+'/star_'+star+'/model.glb';
  return new URL(path,base).href;
}
export const varrThumbnail=(star:number)=>new URL('miniature.png',modelUrl('varr',star)).href;
