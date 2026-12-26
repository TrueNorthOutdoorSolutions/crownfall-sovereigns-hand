import {actorRoot,rigged} from './modelSource';
import * as T from 'three';
import type {Maneuver} from './varrCombat';

interface Actor {
  root:T.Group;
  pose(clip:string,time:number,clock:number,offset:number,stage:{ceremony:boolean;portrait:boolean},board:boolean,reduced:boolean):void;
  dispose():void;
}
interface Runtime {
  marshal(rank:number,speech:()=>number[],boardFirst:boolean):Promise<Actor>;
  durations:Record<string,number>;
}

export const hasLighting=(id:string)=>rigged(id) && (id==='kael'||id==='varr' && import.meta.env.VITE_VARR_LIGHTING==='true');
const runtimes=new Map<string,Promise<Runtime>>();
export async function litChampion(id:string,star:number,compact:boolean){
  if(!hasLighting(id))throw Error('Private lighting disabled');
  const kael=id==='kael';
  const url=new URL(kael?'royal/legacy/lighting.mjs':'royal/varr/lighting.mjs',new URL(actorRoot(id),location.href));
  // Never import executable code from the game switcher or a third-party CDN.
  if(url.origin!==location.origin || !url.pathname.startsWith('/crownfall-models/'))throw Error('Expected private model route');
  const runtime=runtimes.get(url.href)??import(/* @vite-ignore */ url.href).then(module=>module.create(T) as Runtime);
  runtimes.set(url.href,runtime);
  const {marshal,durations}=await runtime;
  const hero=await marshal(star,()=>[0,0,0,0,0],compact);
  const size=kael ? .897+.052*(star-1) : 1;
  const scene=new T.Scene();
  scene.add(hero.root);
  const camera=new T.PerspectiveCamera(30,1,.03,16);

  function paint(renderer:T.WebGLRenderer,canvas:HTMLCanvasElement,action:Maneuver,t:number,angle:number,close:boolean,board:boolean,reduced:boolean){
    const idle=board && action==='Ready';
    const swing=t-.12;
    const attack=action==='Attack' && swing>=0 && swing<durations.attack;
    const defend=action==='Defend' && t<1.6;
    const clip=idle?'idle':attack?'attack':defend?'cast':action==='Move' && t<1.6?'walk':'ready';
    const age=attack ? swing : defend ? t*durations.cast/1.6 : idle ? .36 : t%durations[clip];
    hero.pose(clip,age,idle ? .36 : t,0,{ceremony:false,portrait:close},board,reduced);
    hero.root.rotation.y=angle;

    // Leave room for the extended blade while keeping the feet planted.
    const sweep=action==='Attack' ? T.MathUtils.smoothstep(t,0,.32)*(1-T.MathUtils.smoothstep(t,.88,1.32)) : 0;
    const side=Math.sin(angle);
    // Match the cast's rise and recovery, including both flanking guards.
    const lift=defend ? T.MathUtils.smoothstep(age,0,.34)*(1-T.MathUtils.smoothstep(age,1.06,durations.cast)) : 0;
    const rest=board ? 2.38 : 2.78;
    const span=close ? .86 : T.MathUtils.lerp(rest,3.45,lift)+Math.abs(side)*.26+sweep*.97;
    const mid=close ? 1.65 : 1.01+.29*lift;
    const x=close?0:.18*side;
    const distance=4.8+2.4*sweep;
    camera.position.set(x,mid*size+(close?-.18:.055+.22*sweep),distance);
    camera.lookAt(x,mid*size,0);
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(span*size/(2*distance)));
    camera.updateProjectionMatrix();
    if(renderer.domElement.width!==canvas.width)renderer.setSize(canvas.width,canvas.width,false);
    renderer.render(scene,camera);
    const ctx=canvas.getContext('2d')!;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(renderer.domElement,0,0);
  }
  return {paint,dispose:()=>hero.dispose()};
}
