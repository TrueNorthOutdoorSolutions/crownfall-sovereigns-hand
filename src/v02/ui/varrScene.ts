import * as T from 'three';
import { champion } from '../content/cards';
import { signature } from './signatures';
import { loadFigure, disposeFigure } from './arenaFigures';
import { varrModel } from './varrModel';

export async function summon(canvas:HTMLCanvasElement, preview:boolean, still:boolean, ready:()=>void, id:string, signal:AbortSignal) {
  const card = champion(id);
  const tint = signature(card.canonId, card.set === 2).tint;
  const rig = card.canonId === 'varr' ? undefined : await loadFigure(card.canonId, card.star);
  if (signal.aborted) {
    if (rig) disposeFigure(rig.scene);
    return;
  }
  const gl = canvas.getContext('webgl2',{alpha:true,antialias:true});
  if (!gl) { if (rig) disposeFigure(rig.scene); return; }
  const renderer = new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  const size = canvas.getBoundingClientRect().width < 490 ? 432 : 680;
  renderer.setSize(size,size,false);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32,1,.1,40);
  camera.position.set(0,3.82,10.75);
  camera.lookAt(0,2.21,0);
  const general = rig ? undefined : varrModel();
  const root = general?.root ?? new T.Group();
  let portraitHeight = 3.32;
  let animate = (_t:number) => {};
  if (rig) {
    const mixer = new T.AnimationMixer(rig.scene);
    const clip = (name:string) => {
      const track = rig.animations.find(a=>a.name===name);
      return track && mixer.clipAction(track);
    };
    const idle = clip('idle')?.play();
    mixer.update(0);
    const bounds = new T.Box3().setFromObject(rig.scene,true);
    const size = bounds.getSize(new T.Vector3());
    const center = bounds.getCenter(new T.Vector3());
    const factor = Math.min(4.52/size.y, 5.1/size.x, 5/size.z);
    const base = new T.Group();
    root.add(base);
    base.add(rig.scene);
    base.scale.setScalar(factor);
    base.position.set(-center.x*factor,-bounds.min.y*factor,-center.z*factor);
    portraitHeight = size.y*factor*.71;
    const readyPose = clip('ready');
    if (readyPose && !still) {
      readyPose.setLoop(T.LoopOnce,1).play();
      readyPose.clampWhenFinished = true;
    }
    let previous = 0;
    animate = t => {
      const time = Math.max(0,t-.65);
      if (readyPose && !still) {
        const weight = T.MathUtils.smoothstep(time,1.05,1.55);
        readyPose.setEffectiveWeight(1-weight);
        idle?.setEffectiveWeight(weight);
      }
      mixer.update(time-previous);
      previous=time;
    };
  }
  scene.add(root,new T.HemisphereLight(0xe3f3ff,0x938094,1.32));
  function light(color:number,intensity:number,x:number,y:number,z:number) {
    const l=new T.DirectionalLight(color,intensity);
    l.position.set(x,y,z);
    scene.add(l);
  }
  light(0xffdfb2,2.18,4,6,4);
  light(0x67bdff,3.5,-3,3,-2);
  light(0xffb14b,3,2,4,-4);
  const gate = new T.Group();
  gate.rotation.x=-Math.PI/2;
  gate.position.y=.02;
  scene.add(gate);
  for(const r of [1.63,1.77,1.83]){
    const ring=new T.Mesh(new T.RingGeometry(r-.02,r,96),new T.MeshBasicMaterial({color:r===1.77?0xffce70:tint,side:T.DoubleSide}));
    gate.add(ring);
  }
  const glow=new T.PointLight(tint,0,6);
  glow.position.set(0,.3,1.35);
  scene.add(glow);
  const sparks=new T.BufferGeometry();
  const points=new Float32Array(90*3);
  sparks.setAttribute('position',new T.BufferAttribute(points,3));
  scene.add(new T.Points(sparks,new T.PointsMaterial({size:.028,color:0xffde90})));
  let close=false;
  // On slow renderers leave the settled pose interactive without queuing idle frames.
  let onDemand=still, slowFrames=0;
  function redraw() {
    if (onDemand && !frame) frame=requestAnimationFrame(() => { frame=0; draw(2); });
  }
  let yaw=0, startX=0, frame=0, start=0, last=0;
  const down=(e:PointerEvent)=>{canvas.setPointerCapture(e.pointerId); startX=e.clientX;};
  const move=(e:PointerEvent)=>{
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    yaw+=(e.clientX-startX)*6/canvas.getBoundingClientRect().width;
    startX=e.clientX;
    redraw();
  };
  function focus(){
    close = !close;
    camera.position.set(0,close ? portraitHeight+.24 : 3.82,close ? 5.37 : 10.75);
    camera.lookAt(0,close ? portraitHeight : 2.21,0);
    redraw();
  }
  if(preview) {
    canvas.addEventListener('varr-focus',focus);
    canvas.addEventListener('pointerdown',down);
    canvas.addEventListener('pointermove',move);
  }
  const smooth = (t:number,a:number,b:number)=>T.MathUtils.smoothstep(t,a,b);
  function draw(t:number){
    const rise=smooth(t,.42,1.18), brace=smooth(t,1.02,1.42), settle=smooth(t,1.43,1.98);
    const breath=Math.sin(t*2.5);
    root.visible=rise>0;
    root.scale.setScalar(Math.max(.001,rise));
    root.rotation.y=yaw-.38-(1-brace)*.55+settle*.21+.045*Math.sin(t*1.8);
    if (general) {
      const {body,arm,guard,head,cloak} = general;
      body.rotation.y=.12-.2*brace+.14*settle;
      body.position.y=1.99+.026*breath-.12*(brace-settle);
      head.rotation.y=.59-.08*settle+.09*Math.sin(t*1.6);
      head.rotation.x=.34*(1-brace)-.06;
      arm.rotation.set(-.15-.47*(1-brace),0,-.19);
      guard.rotation.set(-.16-.3*brace+.24*settle,0,.13);
      cloak.rotation.x=.18*(1-settle)+.05*breath;
    } else animate(t);
    gate.scale.setScalar(smooth(t,.33,.85)*(1+.025*breath));
    glow.intensity=rise*(1.5+17*(1-brace));
    for(let i=0;i<90;i++){
      const angle=i*2.4+t*.3, r=1.68+Math.sin(i)*.24;
      points.set([Math.cos(angle)*r,((i*.37+t*.48)%1)**2*3,Math.sin(angle)*r],3*i);
    }
    sparks.attributes.position.needsUpdate=true;
    renderer.render(scene,camera);
  }
  function tick(now:number){
    frame=requestAnimationFrame(tick);
    if (now-last<30 || document.hidden) return;
    if (preview && last && now-last>125) {
      if (++slowFrames >= 2) {
        cancelAnimationFrame(frame);
        frame=0;
        onDemand=true;
        draw(2);
        return;
      }
    } else slowFrames=0;
    last=now;
    if(!start) start=now;
    draw((now-start)/1000);
  }
  // Compile the figure before the reveal so the first shield movement runs smoothly.
  renderer.compile(scene,camera);
  draw(still?2:0);
  ready();
  if (!still) frame=requestAnimationFrame(tick);
  return ()=>{
    cancelAnimationFrame(frame);
    canvas.removeEventListener('varr-focus',focus);
    canvas.removeEventListener('pointerdown',down);
    canvas.removeEventListener('pointermove',move);
    disposeFigure(root);
    scene.remove(root);
    scene.traverse(obj=>{
      if (obj instanceof T.Mesh || obj instanceof T.Points) {
        obj.geometry.dispose();
        obj.material.dispose();
      }
    });
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
