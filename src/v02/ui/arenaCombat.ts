import {sharedModels} from './modelSource';
import * as T from 'three';
import {loadFigure,disposeFigure} from './arenaFigures';
import {signature} from './signatures';
import type {Maneuver} from './varrCombat';

// Keep the Arena skeleton and authored clips. Pose by absolute time so two
// instances of the same champion can attack and defend on the same frame.
export async function arenaCourt(id:string,star:number,portrait=false){
  const varr=sharedModels && id==='varr';
  const {scene:model,animations}=await loadFigure(id,star,portrait);
  const scene=new T.Scene(), pivot=new T.Group();
  const mixer=new T.AnimationMixer(model);
  const camera=new T.OrthographicCamera(-3,3,3,-3,.01,50);
  const clips=new Map(animations.map(c=>[c.name,c]));
  const {tint,rays,angle:tilt}=signature(id);
  function light(color:string,power:number,x:number,y:number,z:number){
    const l=new T.DirectionalLight(color,power);
    l.position.set(x,y,z);
    scene.add(l);
  }
  scene.add(pivot,new T.HemisphereLight(0xfff5ed,0x7986af,1.38));
  light('#ffdeb5',2.4,4,5,4);
  light('#98ccff',1.15,-5,1,2);
  light(tint,3.8,-2,3,-4);
  if(varr){
    light('#ffe7d3',1.65,-3,2,4);
    light('#ffe0b3',3.2,3,4,-3);
  }
  pivot.add(model);
  const idle=clips.get('idle')!;
  mixer.clipAction(idle).play();
  mixer.update(.36);
  const box=new T.Box3().setFromObject(model,true);
  const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
  const scale=Math.min(4.58/size.y,5/size.x,5/size.z);
  if(!Number.isFinite(scale)||scale<=0){disposeFigure(model);throw Error('Invalid figure');}
  const base=new T.Group();
  pivot.add(base);
  base.add(model);
  base.scale.setScalar(scale);
  base.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);
  const head=model.getObjectByName('Head');
  const shield=varr && model.getObjectByName('BladeL');
  const focus=new T.Vector3();
  const guard=new T.Mesh(new T.RingGeometry(1.25,1.29,48),
    new T.MeshBasicMaterial({color:tint,transparent:true,side:T.DoubleSide,depthWrite:false}));
  guard.position.set(0,1.85,1.35);
  pivot.add(guard);
  const ward=new T.Mesh(new T.CircleGeometry(1.25,Math.max(6,rays)),
    new T.MeshBasicMaterial({color:tint,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));
  guard.add(ward);
  const slash=new T.Mesh(new T.RingGeometry(1.84,2,60,1,0,2.23),
    new T.MeshBasicMaterial({color:tint,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));
  slash.position.set(0,2,1.1);
  slash.rotation.x=1.18;
  slash.rotation.y=tilt*.007;
  pivot.add(slash);
  // Restoring the bind offsets keeps repeated guards deterministic even on
  // figures whose ready clip has no tracks for one of the arms.
  const arms=['ArmR','ArmL','ElbowR','ElbowL'].map(name=>{
    const bone=model.getObjectByName(name);
    return bone && {bone,rest:bone.quaternion.clone()};
  });
  function paint(renderer:T.WebGLRenderer,canvas:HTMLCanvasElement,action:Maneuver,t:number,angle:number,close:boolean,board:boolean){
    const phase=Math.min(1,t/1.6);
    const pulse=Math.sin(Math.PI*phase)**2;
    const defend=action==='Defend', attack=action==='Attack', walk=action==='Move';
    const clip=clips.get(attack?'attack':walk?'walk':defend?'ready':'idle') ?? idle;
    mixer.stopAllAction();
    for(const arm of arms)if(arm)arm.bone.quaternion.copy(arm.rest);
    if(varr && clips.has('ready')){
      // Sample absolutely, including both fades, so concurrent draws of the
      // same rig never inherit another piece's attack time or blend weight.
      const ready=clips.get('ready')!;
      const rest=action==='Ready' && board ? idle : ready;
      const elapsed=t-.12;
      const weight=attack ? T.MathUtils.smoothstep(t,0,.12)*(1-T.MathUtils.smoothstep(elapsed,clip.duration-.14,clip.duration))
        : walk ? 1-T.MathUtils.smoothstep(phase,.8,1) : 0;
      mixer.clipAction(rest).play().setEffectiveWeight(1-weight).time=.36;
      if(weight>0){
        const active=mixer.clipAction(clip).setLoop(T.LoopOnce,1);
        active.clampWhenFinished=true;
        active.play().setEffectiveWeight(weight).time=walk ? t%clip.duration : Math.max(0,elapsed);
      }
    }else{
      const active=mixer.clipAction(clip).setLoop(T.LoopOnce,1);
      active.clampWhenFinished=true;
      active.play();
      active.time=clip.duration*(attack?Math.min(.999,phase*1.36):walk?phase*2%1:defend?phase:.12);
      const weight=clip===idle?1:1-T.MathUtils.smoothstep(phase,.75,1);
      active.setEffectiveWeight(weight);
      if(weight<1)mixer.clipAction(idle).play().setEffectiveWeight(1-weight).time=.12*idle.duration;
    }
    mixer.update(0);
    if(defend && !varr)arms.forEach((arm,i)=>{
      if(!arm)return;
      arm.bone.rotateX((i<2?-.42:-.45)*pulse);
      arm.bone.rotateY((i%2===0?1:-1)*(i<2 ? .21:.42)*pulse);
    });
    slash.visible=attack && phase>.16 && phase<.66;
    slash.rotation.z=phase*6.2-1.86;
    slash.material.opacity=.84*Math.sin(Math.PI*T.MathUtils.clamp((phase-.16)*2,0,1));
    ward.rotation.z=tilt*.017+.45*pulse;
    ward.material.opacity=.18*pulse;
    pivot.rotation.y=angle+(defend?-.43:attack ? .17:0)*pulse;
    pivot.rotation.x=(defend?-.12:attack ? .085:0)*pulse;
    pivot.position.z=(attack ? .61:walk ? .35:defend?-.38:0)*pulse;
    guard.visible=defend && pulse>.01;
    if(shield && guard.visible){
      shield.getWorldPosition(guard.position);
      pivot.worldToLocal(guard.position);
      guard.position.z+=.52;
    }
    guard.material.opacity=(varr ? .46 : .86)*pulse;
    guard.scale.setScalar(.66+.41*pulse);
    const side=varr ? Math.abs(Math.sin(pivot.rotation.y)) : 0;
    const radius=close?(varr?1.03:1.39):3.07+side*.31+(attack ? .33*pulse:0);
    camera.top=camera.right=radius;
    camera.bottom=camera.left=-radius;
    focus.set(varr && !attack ? .36*Math.sin(pivot.rotation.y) : 0,varr?2.31:2.09,0);
    if(close){
      focus.y=size.y*scale*.72;
      if(head){
        head.getWorldPosition(focus);
        focus.y+=.2;
      }
    }
    camera.position.copy(focus).add(new T.Vector3(0,close ? .12:varr ? .62 : 2.05,13));
    camera.lookAt(focus);
    camera.updateProjectionMatrix();
    if(renderer.domElement.width!==canvas.width)renderer.setSize(canvas.width,canvas.width,false);
    renderer.render(scene,camera);
    const ctx=canvas.getContext('2d')!;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(renderer.domElement,0,0);
  }
  return {paint,dispose(){mixer.stopAllAction();mixer.uncacheRoot(model);disposeFigure(pivot);}};
}
