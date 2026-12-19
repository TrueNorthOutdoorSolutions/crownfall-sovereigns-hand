import * as T from 'three';
import { varrModel } from './varrModel';
import { disposeFigure } from './arenaFigures';

export type Maneuver = 'Ready' | 'Move' | 'Attack' | 'Defend';
const smooth = T.MathUtils.smoothstep;

// One shared rig and offscreen renderer. Board pieces and the clash panel can
// sample different points in the action without competing for WebGL contexts.
function createCourt() {
  const renderer = new T.WebGLRenderer({alpha:true, antialias:false});
  const scene = new T.Scene();
  const rig = varrModel();
  const { root, body, legs, shins, thighs, elbows, arm, head, guard, cloak, sword } = rig;
  const camera = new T.OrthographicCamera(-3,3,3,-3,.1,40);
  scene.add(root,new T.HemisphereLight(0xd4e5ff,0xa17554,1.02));
  function light(color:number,intensity:number,x:number,y:number,z:number) {
    const source=new T.DirectionalLight(color,intensity);
    source.position.set(x,y,z);
    scene.add(source);
  }
  light(0xffd29c,2.5,4,6,3);
  light(0xffd39c,5,-3,4,-3);
  light(0x86bfff,1.15,-5,1,2);
  light(0xffebce,2.8,4,1,-4);

  // The trail is swept between two points on the moving blade.
  const strip=new T.BufferGeometry();
  const coords=new Float32Array(17*6);
  strip.setAttribute('position',new T.BufferAttribute(coords,3));
  strip.setIndex(Array.from({length:16},(_,i)=>[0,1,2,1,3,2].map(n=>i*2+n)).flat());
  const trail=new T.Mesh(strip,new T.MeshBasicMaterial({
    side:T.DoubleSide,color:0x81dfff,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }));
  trail.frustumCulled=false;
  scene.add(trail);
  const up=new T.Vector3(0,1,0), axis=new T.Vector3();
  function pose(action:Maneuver,t:number,angle:number) {
    const attack=action==='Attack', defend=action==='Defend', walk=action==='Move';
    const wind=attack?smooth(t,0,.32)-smooth(t,.32,.58):0;
    const cut=attack?smooth(t,.32,.62)-smooth(t,.78,1.48):0;
    const brace=defend?smooth(t,0,.33)-smooth(t,1,1.55):0;
    const recoil=defend?smooth(t,.48,.59)-smooth(t,.59,.89):0;
    const step=walk?smooth(t,0,.6)-smooth(t,.83,1.56):0;
    const stride=walk?Math.sin(Math.PI*2*t/1.6)*Math.sin(Math.PI*t/1.6):0;
    const breath=.015*Math.sin(t*3.7);
    root.rotation.y=angle;
    root.position.set(0,0,.36*step+.22*cut-.08*recoil);
    body.rotation.set(.24*cut+.18*brace-.11*wind-.13*recoil,.06+.39*cut-.67*wind-.4*brace,0);
    body.position.set(.12*cut,2.21+breath-.16*cut-.18*brace-.09*Math.abs(stride),0);
    head.rotation.set(-body.rotation.x-.07+.12*brace,.22-body.rotation.y*.7,.035*wind);
    cloak.rotation.set(.1+breath+.31*step+.33*cut+.14*brace,.15*wind-.22*cut,.05+.11*stride);
    arm.rotation.set(-.12-1.46*wind-1.03*cut-.65*brace+.4*stride,.22*wind+.36*cut,-.1-.9*wind+.39*cut+.27*brace);
    elbows[0].rotation.x=-.23-.73*wind-.18*cut-.73*brace;
    guard.rotation.set(-.06-.66*wind+.68*cut-.9*brace-.36*stride,0,.1+.64*cut-.55*brace);
    elbows[1].rotation.x=-.18-.69*brace-.35*wind;
    sword.rotation.set(.31-.36*wind+.1*cut-.1*brace,0,.09-.52*wind+.42*cut+1.24*brace);
    // Keep the soles level. Solve the two links from each planted ankle
    // to its moving hip with the knee pointing towards the toes.
    legs.forEach((leg,i)=>{
      const side=i*2-1;
      const swing=side*stride;
      const lift=.18*Math.max(0,swing);
      leg.position.set(side*(.54+.095*brace),lift,side*.14-.68*swing-side*(.43*cut+.22*brace));
      const dy=body.position.y-lift-.2, dz=-leg.position.z;
      const bend=Math.acos(Math.min(1,Math.hypot(dy,dz)/2.09));
      const shin=Math.atan2(dz,dy)+bend;
      const pivot=shins[i];
      pivot.position.copy(leg.position);
      pivot.position.y+=.2;
      pivot.rotation.x=shin;
      pivot.scale.y=1.045/.88;
      const thigh=thighs[i];
      thigh.position.set(leg.position.x,pivot.position.y+1.045*Math.cos(shin),leg.position.z+1.045*Math.sin(shin));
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
    const pull=attack?smooth(t,0,.28)-smooth(t,.82,1.48):0;
    const radius=close?1.23:3.15+.35*pull;
    camera.top=camera.right=radius;
    camera.bottom=camera.left=-radius;
    const y=close?3.99:2.09+.32*pull;
    camera.position.set(0,y+(close?.35:2.6),13);
    camera.lookAt(0,y,0);
    camera.updateProjectionMatrix();
    trail.visible=attack && t>.36 && t<.81;
    if(trail.visible){
      const point=new T.Vector3();
      for(let i=0;i<=16;i++){
        pose(action,Math.max(.32,t-(16-i)*.013),angle);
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
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return {paint,dispose};
}

let court:ReturnType<typeof createCourt> | undefined;
let users=0;
let release:number | undefined;
export function enlist(){
  window.clearTimeout(release);
  const active=court??=createCourt();
  users++;
  return {paint:active.paint,leave(){
    if(--users===0) release=window.setTimeout(()=>{court?.dispose(); court=undefined;},8000);
  }};
}
