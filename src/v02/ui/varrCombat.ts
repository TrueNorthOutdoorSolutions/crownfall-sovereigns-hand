import {litChampion,hasLighting} from './varrLighting';
import {starKeeper} from './starKeeper';
import {fieldSurgeon} from './fieldSurgeon';
import {sharedModels,modelUrl,rigged} from './modelSource';
import {arenaCourt} from './arenaCombat';
import {swordKnight} from './swordKnight';
import {hasSculpt,swordsman,rankedSculpt} from './courtRoster';
import {companion} from './companions';
import type {CourtId} from './courtRoster';
import * as T from 'three';
import { varrModel } from './varrModel';
import { disposeFigure } from './arenaFigures';

export type Maneuver = 'Ready' | 'Move' | 'Attack' | 'Defend';
const smooth = T.MathUtils.smoothstep;

// One offscreen renderer shared by all rigs. Board pieces and the clash panel can
// sample different points in the action without competing for WebGL contexts.
function createCourt(renderer:T.WebGLRenderer,id:CourtId,map:T.Texture,detail:T.Texture,star:number,insignia:T.Texture) {
  const scene = new T.Scene();
  const rig=id==='varr'?varrModel(map,detail,insignia,star):undefined;
  const guest=id==='seren'?starKeeper(star,map):id==='elara'?fieldSurgeon(star,map):swordsman(id)?swordKnight(id,star,map,detail):id!=='varr'?companion(id,map,detail):undefined;
  const root=rig?.root ?? guest!.root;
  const camera = new T.OrthographicCamera(-3,3,3,-3,.1,40);
  scene.add(root,new T.HemisphereLight(0xd4e5ff,0xa17554,1.02));
  function light(color:number,intensity:number,x:number,y:number,z:number) {
    const source=new T.DirectionalLight(color,intensity);
    source.position.set(x,y,z);
    scene.add(source);
  }
  light(0xffdbb0,2.32,-4,6,4);
  light(0xffd39c,5,-3,4,-3);
  light(0x86bfff,1.49,5,1,2);
  light(0xffedce,.57,0,0,4);
  light(0xffebce,3.6,4,1,-4);

  // The trail is swept between two points on the moving blade.
  const strip=new T.BufferGeometry();
  const coords=new Float32Array(17*6);
  strip.setAttribute('position',new T.BufferAttribute(coords,3));
  const lightFalloff=[];
  for(let i=0;i<=16;i++){
    const intensity=(i/16)**1.4;
    lightFalloff.push(.55*intensity,.91*intensity,intensity,0,.008,.041);
  }
  strip.setAttribute('color',new T.Float32BufferAttribute(lightFalloff,3));
  strip.setIndex(Array.from({length:16},(_,i)=>[0,1,2,1,3,2].map(n=>i*2+n)).flat());
  const trail=new T.Mesh(strip,new T.MeshBasicMaterial({
    side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }));
  // Fade both geometry edges as well as the colour to avoid a dark
  // silhouette on the transparent gallery canvas.
  trail.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.a*=smoothstep(.02,.75,diffuseColor.b);');
  };
  trail.frustumCulled=false;
  scene.add(trail);
  // Floor contact follows the moving boots on the general's lunge.
  const contacts=rig ? rig.legs.map(()=>{
    const shadow=new T.Mesh(new T.CircleGeometry(1,28),new T.MeshBasicMaterial({
      color:0x090607,transparent:true,opacity:.49,depthWrite:false
    }));
    shadow.rotation.x=-Math.PI/2;
    root.add(shadow);
    return shadow;
  }) : [];
  const up=new T.Vector3(0,1,0), axis=new T.Vector3();
  function pose(action:Maneuver,t:number,angle:number) {
    if(!rig)return guest!.pose(action,t,angle);
    const {body,legs,shins,thighs,elbows,arm,head,mane,guard,cloak,sword,shield}=rig;
    const attack=action==='Attack', defend=action==='Defend', walk=action==='Move';
    // Measure each footfall in local space. Shift the hips after planting
    // the leading foot so the rear foot can stay put through the lunge.
    const pulse=(a:number,b:number,c:number,d:number)=>smooth(t,a,b)-smooth(t,c,d);
    const wind=attack?pulse(0,.33,.33,.58):0;
    const cut=attack?pulse(.33,.63,.79,1.48):0;
    const follow=attack?pulse(.52,.79,.79,1.35):0;
    const brace=defend?pulse(0,.33,1,1.55):0;
    const recoil=defend?pulse(.46,.565,.565,.88):0;
    const front=walk?pulse(.05,.395,1.19,1.55):attack?pulse(.21,.51,.98,1.41):0;
    const rear=walk?pulse(.42,.76,.84,1.18):0;
    const stride=front-rear;
    const travel=walk ? .86*(front+rear)/2:.32*cut-.09*wind-.105*recoil;
    const breath=.016*Math.sin(t*3.7);
    const sway=walk ? .12*(Math.sin(front*Math.PI)-Math.sin(rear*Math.PI)):0;
    root.rotation.y=angle;
    root.position.set(travel*Math.sin(angle),0,travel*Math.cos(angle));
    body.rotation.set(.22*cut+.19*brace-.12*wind-.13*recoil+.09*stride,
      .06+.61*cut-.83*wind-.38*brace+.23*stride,.07*wind-.09*cut+.045*recoil);
    body.position.set(.115*cut+sway,2.338+breath-.22*cut-.19*brace-.08*stride-.06*wind,0);
    head.rotation.set(-body.rotation.x-.149+.14*brace+.07*recoil,.392-body.rotation.y*.79,.06*wind);
    mane.rotation.set(.068*cut-.061*follow-.065*recoil,.08*wind-.1*cut+.13*follow,.053*stride);
    cloak.rotation.set(.07+breath+.18*front+.12*rear+.19*cut+.146*follow+.1*brace,
      .2*wind-.33*cut+.18*follow,.04+.13*stride-.062*brace);
    arm.rotation.set(-.12-1.53*wind-1.08*cut-.67*brace-.38*stride,.28*wind+.42*cut,
      -.1-.76*wind+.39*cut+.27*brace+.19*follow);
    elbows[0].rotation.x=-.23-.8*wind-.18*cut-.73*brace+.09*follow;
    guard.rotation.set(-.06-.66*wind+.71*cut-.93*brace+.35*stride+.15*recoil,0,.1+.64*cut-.55*brace);
    elbows[1].rotation.x=-.18-.69*brace-.35*wind;
    sword.rotation.set(.31-.36*wind+.1*cut-.1*brace+.26*follow,0,.09-.52*wind+.42*cut+1.24*brace);
    // Aim the shield in body space, independent of the elbow bend.
    const rest=1-Math.max(wind,cut,brace,Math.abs(stride));
    arm.rotation.z-=.356*rest;
    elbows[0].rotation.x-=.932*rest;
    guard.rotation.z+=.437*rest;
    elbows[1].rotation.x-=1.067*rest;
    shield.quaternion.copy(guard.quaternion).multiply(elbows[1].quaternion).invert()
      .multiply(new T.Quaternion().setFromEuler(new T.Euler(-.053+.12*recoil,.796-.539*brace+.277*cut,-.064)));
    // Keep the broad face of the blade visible above the gauntlet.
    const hilt=new T.Vector3(.706,-.398,-.652).normalize();
    const across=new T.Vector3(hilt.y,-hilt.x,0).normalize().applyAxisAngle(hilt,-.21);
    const ready=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(
      across,hilt,new T.Vector3().crossVectors(across,hilt)));
    ready.premultiply(arm.quaternion.clone().multiply(elbows[0].quaternion).invert());
    sword.quaternion.slerp(ready,rest);
    // Keep the soles level. Solve the two links from each planted ankle
    // to its moving hip with the knee pointing towards the toes.
    legs.forEach((leg,i)=>{
      const side=i*2-1;
      const step=i===1?front:rear;
      const spread=i===0 && defend?pulse(0,.24,1.11,1.48):0;
      const lift=.17*Math.sin(Math.PI*step)+.085*Math.sin(Math.PI*spread);
      leg.position.set(side*(.54+.18*spread),lift,side*.14+(walk ? .86:.65)*step-travel-.2*spread);
      const shadow=contacts[i];
      shadow.position.set(leg.position.x,.008,leg.position.z+.097);
      shadow.scale.set(.294+lift,.504+lift,1);
      shadow.material.opacity=.52-lift*2;
      const dy=body.position.y-lift-.2, dz=-leg.position.z;
      const bend=Math.acos(Math.min(1,Math.hypot(dy,dz)/2.22));
      const shin=Math.atan2(dz,dy)+bend;
      const pivot=shins[i];
      pivot.position.copy(leg.position);
      pivot.position.y+=.2;
      pivot.rotation.x=shin;
      pivot.scale.y=1.11/.88;
      const thigh=thighs[i];
      thigh.position.set(leg.position.x,pivot.position.y+1.11*Math.cos(shin),leg.position.z+1.11*Math.sin(shin));
      axis.set(side*.4+body.position.x,body.position.y,0).sub(thigh.position);
      thigh.scale.y=axis.length();
      thigh.quaternion.setFromUnitVectors(up,axis.normalize());
    });
  }

  function paint(canvas:HTMLCanvasElement,action:Maneuver,t:number,angle:number,close:boolean) {
    if(renderer.getContext().isContextLost()) throw Error('Lost battlefield renderer');
    const size=canvas.width;
    if (renderer.domElement.width!==size) renderer.setSize(size,size,false);
    const attack=action==='Attack';
    const pull=attack?(smooth(t,0,.28)-smooth(t,.82,1.48))*(id==='rowan'?1.37:1):0;
    const radius=close?(rig?1.01:.897):3.04+.51*pull;
    camera.top=camera.right=radius;
    camera.bottom=camera.left=-radius;
    const y=close?(rig?4.423:4.163):(rig?2.51:2.09)+.32*pull;
    camera.position.set(0,y+(close ? -.09 : rig ? .44 : 2.14),13);
    camera.lookAt(0,y,0);
    camera.updateProjectionMatrix();
    trail.visible=!!rig && attack && t>.36 && t<.81;
    if(trail.visible && rig){
      const {sword}=rig;
      const point=new T.Vector3();
      for(let i=0;i<=16;i++){
        pose(action,Math.max(.32,t-(16-i)*.009),angle);
        sword.updateWorldMatrix(true,false);
        for(let j=0;j<2;j++) point.set(0,-1.84+j*i*.051,0).applyMatrix4(sword.matrixWorld).toArray(coords,i*6+j*3);
      }
      strip.attributes.position.needsUpdate=true;
      trail.material.opacity=.73*(1-smooth(t,.59,.81));
    }
    pose(action,t,angle);
    renderer.render(scene,camera);
    const ctx=canvas.getContext('2d')!;
    ctx.clearRect(0,0,size,size);
    ctx.drawImage(renderer.domElement,0,0);
  }
  function dispose(){
    disposeFigure(root);
    strip.dispose();
    trail.material.dispose();
    guest?.dispose?.();
  }
  return {paint,dispose};
}

let shared:T.WebGLRenderer | undefined;
const courts=new Map<string,ReturnType<typeof createCourt>>();
const textures=new Map<string,Promise<T.Texture>>();
let users=0;
let release:number | undefined;
function texture(name:string){
  let current=textures.get(name);
  if(!current){
    current=new T.TextureLoader().loadAsync(import.meta.env.BASE_URL+'v02/summons/'+name+'.webp')
      .then(map=>{map.colorSpace=T.SRGBColorSpace;return map;})
      .catch(error=>{textures.delete(name);throw error;});
    textures.set(name,current);
  }
  return current;
}
// Share in-flight requests, but bound the number of unused Arena models on phones.
type ArenaCourt = Awaited<ReturnType<typeof arenaCourt | typeof litChampion>>;
const guests=new Map<string,{load:Promise<ArenaCourt>;refs:number}>();
function trimGuests(limit:number){
  for(const [key,entry] of guests){
    if(guests.size<=limit)break;
    if(entry.refs)continue;
    guests.delete(key);
    void entry.load.then(c=>c.dispose(),()=>{});
  }
}
export async function enlist(id:string,star:number,close=false,board=false,reduced=false){
  window.clearTimeout(release);
  const renderer=shared??=new T.WebGLRenderer({alpha:true,antialias:true});
  users++;
  let guest:ReturnType<typeof guests.get>;
  function leave(){
    if(guest)guest.refs--;
    trimGuests(4);
    if(--users===0) release=window.setTimeout(()=>{
      courts.forEach(court=>court.dispose());
      courts.clear();
      trimGuests(0);
      shared?.dispose();
      shared?.forceContextLoss();
      shared=undefined;
    },8000);
  }
  try {
    // Prefer the paired rig. A missing inspection mesh falls back to the
    // board mesh, then the local sculpt or card portrait on unpaired devices.
    if(sharedModels || rigged(id) || !hasSculpt(id)){
      const inspect=close && rigged(id);
      const sources=['board'];
      if(inspect)sources.unshift('portrait');
      if(hasLighting(id))sources.unshift('arena');
      for(const source of sources){
        const portrait=source==='portrait';
        const key=modelUrl(id,star,portrait)+(source==='arena'?(board?'#mini':'#hall'):'');
        guest=guests.get(key);
        if(!guest){
          const load=source==='arena'?litChampion(id,star,board):arenaCourt(id,star,portrait);
          guest={load,refs:0};
          guests.set(key,guest);
        }
        guest.refs++;
        try {
          const active=await guest.load;
          return {paint:(...args:Parameters<ReturnType<typeof createCourt>['paint']>)=>active.paint(renderer,...args,board,reduced),leave};
        } catch(error){
          guest.refs--;
          if(guests.get(key)===guest)guests.delete(key);
          guest=undefined;
          if(!portrait && !hasSculpt(id))throw error;
        }
      }
    }
    if(!hasSculpt(id))throw Error('Unknown figure');
    const [map,detail=map,insignia=map]=await Promise.all(id==='elara'||id==='seren' ?
      [texture(id+'-atlas')] : swordsman(id) ?
      [texture('kingdom-mail'),texture('kingdom-faces')] : id==='varr' ?
      [texture('varr/regalia'),texture('varr/mantle'),texture('varr/heraldry')] : [texture('companions'),texture('faces')]);
    const key=rankedSculpt(id)?id+star:id;
    const active=courts.get(key) ?? createCourt(renderer,id,map,detail,star,insignia);
    courts.set(key,active);
    return {paint:active.paint,leave};
  } catch(error){leave();throw error;}
}
