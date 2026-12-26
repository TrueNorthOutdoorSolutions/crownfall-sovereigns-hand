// Optional private runtime. Its revisioned URL is independent of the game switcher.
const root=import.meta.env.VITE_ARENA_ASSETS_URL?.trim();
const kaelRoot=import.meta.env.VITE_KAEL_ASSETS_URL?.trim();
const arrivals=import.meta.env.VITE_ENTRANCE_ASSETS_URL?.trim();
const newCast=(id:string)=>!!arrivals && ['bramble','kira','grimm','pip'].includes(id);
export const hasEntrance=(id:string)=>newCast(id) || (id==='varr' && !!root);
export const hasKael=!!kaelRoot;
export const rigged=(id:string)=>hasEntrance(id) || (id==='kael' && hasKael);
export const actorRoot=(id:string)=>id==='kael'?kaelRoot:root;
export const sharedModels=!!root;
const base=new URL('assets/champions/',new URL(root ||
  (import.meta.env.DEV ? location.protocol+'//'+location.hostname+':3240/' : '/'),location.href));

export function modelUrl(id:string,star:number,portrait=false){
  const path=portrait && rigged(id) ? id+'/portraits/star_'+star+'.glb' : id+'/star_'+star+'/model.glb';
  const override=newCast(id)?arrivals:id==='kael'?kaelRoot:undefined;
  const folder=override ? new URL('assets/champions/',new URL(override,location.href)) : base;
  return new URL(path,folder).href;
}
export const modelThumbnail=(id:string,star:number)=>new URL('miniature.png',modelUrl(id,star)).href;
