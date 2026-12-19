import * as T from 'three';
import {regalia} from './varrRegalia';
import {bend} from './limbPose';
import type {Maneuver} from './varrCombat';

type Point=[number,number,number];
const up=new T.Vector3(0,1,0);

export function swordKnight(id:'aurelia'|'kael',star:number,mail:T.Texture,faces:T.Texture){
  const royal=id==='aurelia';
  const gold=royal?0xe8b654:0xb3854b,steel=0x9daec7,hide=0x46251a;
  const cloth=royal?0x123977:0x343c1b,armour=royal?steel:hide;
  const root=new T.Group();
  function group(parent:T.Group,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  const torso=group(root),head=group(torso,0,1.89,.089),cape=group(torso,0,1.45,-.34);
  head.scale.setScalar(royal?.768:.794);
  const hair=regalia(faces,id).portrait(head);
  const materials=new Map<number,T.MeshStandardMaterial>();
  function part(parent:T.Group,shape:T.BufferGeometry,c:number,at:Point){
    const metal=c===gold||c===steel;
    if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({
      color:c,metalness:metal?.56:.06,roughness:metal?.31:.81
    }));
    const m=new T.Mesh(shape,materials.get(c));
    parent.add(m);m.position.set(...at);return m;
  }
  function oval(p:T.Group,c:number,at:Point,x:number,y=x,z=x){
    return part(p,new T.SphereGeometry(1,24,16).scale(x,y,z),c,at);
  }
  function band(p:T.Group,c:number,y:number,r:number,h:number,b=r){
    return part(p,new T.CylinderGeometry(r,b,h,24),c,[0,y,0]);
  }
  function edge(p:T.Group,c:number,path:Point[],r=.017){
    const curve=new T.CatmullRomCurve3(path.map(v=>new T.Vector3(...v)));
    return part(p,new T.TubeGeometry(curve,24,r,7,false),c,[0,0,0]);
  }
  function panel(p:T.Group,top:boolean,shape:(x:number,v:number)=>Point){
    const g=new T.PlaneGeometry(1,1,48,32),{uv,position}=g.attributes;
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=1-uv.getY(i);
      position.setXYZ(i,...shape(2*u-1,v));
      uv.setXY(i,(royal?.006:.506)+.488*u,(top?.994:.494)-.488*v);
    }
    g.computeVertexNormals();
    p.add(new T.Mesh(g,new T.MeshStandardMaterial({map:mail,side:T.DoubleSide,
      metalness:top&&royal?.24:0,roughness:top&&royal?.44:.86})));
  }
  panel(cape,false,(x,v)=>[x*(.721+.648*v),-v*((royal?3.39:2.92)-.432*x*x),
    -.18-.681*v+.149*Math.cos(13*x)*(.61+v)]);
  band(torso,0xb8795b,1.767,.162,.484,.195).position.z=.054;
  oval(torso,0xbb7753,[0,1.888,.078],.181,.206,.176);
  band(torso,cloth,1.577,.276,.224,.421).scale.z=.86;
  band(torso,gold,1.678,.282,.023).scale.z=.86;
  if(royal)for(const s of [-1,1]){
    edge(torso,gold,[[0,1.466,.394],[s*.147,1.59,.278],[s*.174,1.68,.192]],.014);
    oval(torso,gold,[s*.203,1.561,.229],.022);
  }
  band(torso,cloth,.955,.61,1.143,.388).scale.z=.65;
  panel(torso,true,(x,v)=>[x*(.644-.208*v),1.54-1.18*v-.092*x*x,
    .413+.115*Math.sin(Math.PI*v)-.29*x*x]);
  for(const s of [-1,1]){
    edge(torso,royal?gold:hide,[[s*.603,1.429,.176],[s*.488,.94,.329],[s*.398,.414,.221]],.026);
    oval(torso,armour,[s*.57,1.432,.034],.279,.207,.34);
    oval(torso,gold,[s*.456,1.463,.327],.092,.092,.048);
    oval(torso,cloth,[s*.456,1.463,.364],.058,.058,.029);
    if(royal){
      oval(head,gold,[s*.36,.109,.128],.024,.065,.028);
      edge(torso,gold,[[0,.618,.488],[s*.273,.812,.429],[s*.498,.935,.319]]);
    }else{
      // The mantle drapes over both shoulders and tucks into a single fold.
      panel(torso,false,(x,v)=>[s*(.4+.309*v+.171*x),1.62-.34*v-.118*x*x,
        .16+.267*(1-x*x)+.048*Math.cos(9*x)]);
    }
    if(royal){
      for(let row=0;row<2;row++)edge(torso,gold,[[s*.374,1.474-row*.113,.328],
        [s*.601,1.556-row*.113,.338],[s*.839,1.423-row*.079,.124]],.016);
    }
  }
  if(!royal){
    panel(torso,false,(x,v)=>[x*(.533+.167*v),
      1.721-.405*v+.048*x*x-.097*Math.cos(x*3),
      .497-.317*x*x+.043*Math.sin(17*v+3*x)]);
    edge(torso,gold,[[-.523,1.706,.216],[-.312,1.664,.433],[0,1.631,.51],[.317,1.67,.425],[.535,1.71,.209]],.01);
  }
  band(torso,hide,.315,.481,.19,.501).scale.z=.89;
  part(torso,new T.BoxGeometry(.223,.155,.059),gold,[0,.315,.444]);
  part(torso,new T.BoxGeometry(.157,.087,.068),hide,[0,.315,.448]);
  for(let i=0;i<4;i++){
    panel(torso,false,(x,v)=>{
      const a=(x+i*2)*Math.PI/4,r=.489+.223*v;
      return [Math.sin(a)*r,.23-v*(royal?.935:.595)+.172*v*Math.abs(x),Math.cos(a)*r*.915];
    });
  }
  if(!royal)for(const s of [-1,1]){
    const pouch=group(torso,s*.494,.167,.243);
    pouch.rotation.y=s*.56;
    part(pouch,new T.BoxGeometry(.24,.309,.164),hide,[0,0,0]);
    oval(pouch,0x74432c,[0,.063,.082],.132,.087,.032);
    oval(pouch,gold,[0,.037,.123],.029);
  }
  const limbs=[-1,1].map(s=>{
    const thigh=group(root),shin=group(root),foot=group(root);
    band(thigh,royal?steel:0x30231f,.5,.241,1,.188);
    band(shin,armour,.5,.144,1,.208);
    oval(shin,armour,[0,.059,0],.217,.222,.232);
    for(const y of [.166,.82])band(shin,gold,y,.222-.073*y,.035);
    band(foot,armour,.231,.139,.238,.16);
    band(foot,gold,.283,.155,.034);
    for(const y of [.293,.68])band(shin,royal?gold:0x72432d,y,.211-.069*y,royal?.027:.084);
    if(royal){
      edge(shin,gold,[[0,.13,.202],[0,.48,.181],[0,.856,.152]],.015);
      for(const side of [-1,1])edge(shin,gold,[[0,.144,.228],[side*.127,.092,.184],[side*.204,.033,.087]],.014);
      oval(shin,gold,[0,.039,.226],.044,.071,.019);
    }
    oval(foot,armour,[0,.144,.081],.198,.142,.364);
    oval(foot,hide,[0,.062,.076],.202,.06,.367);
    foot.rotation.y=s*.178;
    const upper=group(root),fore=group(root),fist=group(root);
    band(upper,royal?0x29202a:0xb9a178,.5,.163,1,.184);
    for(let i=0;i<3;i++){
      const y=.045+i*.156,r=.282-i*.024;
      band(upper,royal?steel:cloth,y,r,.171,r-.039);
      band(upper,royal?gold:hide,y+.073,r+.004,.028);
      if(i<star)oval(upper,gold,[s*r,y,0],.029);
    }
    oval(upper,royal?steel:0xb9a178,[0,.963,0],.17,.145,.174);
    if(!royal){
      for(let i=0;i<4;i++)band(upper,i%2?0xa88759:0xc2a884,.73+.074*i,.194,.076,.181).rotation.z=.11*s;
    }
    band(fore,armour,.5,.13,1,.195);
    for(const y of [.116,.313,.863])band(fore,gold,y,.207-.062*y,.042);
    oval(fist,armour,[0,0,0],.137,.165,.135);
    for(let i=0;i<4;i++)oval(fist,armour,[0,.091-.062*i,.089],.123,.033,.074);
    return {thigh,shin,foot,upper,fore,fist};
  });

  // The hilt is anchored to the palm. Four bevels meet at the spine.
  const sword=group(root),length=royal?2.23:1.72;
  band(sword,hide,0,.067,.634);
  oval(sword,gold,[0,-.328,0],.092);
  edge(sword,gold,[[-.38,.201,0],[-.208,.312,0],[0,.284,0],[.208,.312,0],[.38,.201,0]],.043);
  oval(sword,gold,[0,.301,0],.137,.128,.089);
  oval(sword,cloth,[0,.301,.079],.067,.065,.034);
  const blade=new T.BufferGeometry(),points:number[]=[];
  const profile=[[.121,0],[0,.036],[-.121,0],[0,-.036]];
  for(let i=0;i<4;i++){
    const [x,z]=profile[i],[u,w]=profile[(i+1)%4];
    points.push(x,.35,z,u,.35,w,x,length-.34,z,
      x,length-.34,z,u,.35,w,u,length-.34,w,x,length-.34,z,u,length-.34,w,0,length,0);
  }
  blade.setAttribute('position',new T.Float32BufferAttribute(points,3));
  blade.computeVertexNormals();
  const bladeMat=new T.MeshStandardMaterial({color:0xd4e5fa,metalness:.36,roughness:.24,side:T.DoubleSide,
    emissive:royal?0x64aaff:0xffbd63,emissiveIntensity:0});
  sword.add(new T.Mesh(blade,bladeMat));
  for(let i=1;i<star;i++){
    const gem=part(sword,new T.OctahedronGeometry(.045),gold,[0,.391+i*.177,.037]);
    gem.scale.y=1.79;
  }
  const crest=group(torso,0,1.526,.277);
  for(let i=1;i<star;i++)for(const s of [-1,1]){
    const plume=part(crest,new T.OctahedronGeometry(.073),gold,[s*(.635+.123*i),.038*i,0]);
    plume.scale.y=1.58+.52*i;
    plume.rotation.z=-s*(.726+.163*i);
    oval(crest,cloth,[s*(.635+.123*i),.038*i,.064],.033,.058,.018);
  }
  function pose(action:Maneuver,t:number,angle:number){
    const ramp=(a:number,b:number)=>T.MathUtils.smoothstep(t,a,b);
    const pulse=(a:number,b:number,c:number,d:number)=>ramp(a,b)-ramp(c,d);
    const attack=action==='Attack',walk=action==='Move';
    const wind=attack?pulse(0,.31,.32,.57):0;
    const hit=attack?pulse(.31,.592,.73,1.44):0;
    const block=action==='Defend'?pulse(.02,.36,.91,1.5):0;
    const recoil=block*pulse(.43,.545,.55,.88);
    const steps=walk?[pulse(.04,.39,1.19,1.56),pulse(.406,.76,.84,1.17)]:[0,0];
    const stride=steps[0]-steps[1],travel=.354*(steps[0]+steps[1])+.325*hit;
    root.rotation.y=angle;
    root.position.set(travel*Math.sin(angle),0,travel*Math.cos(angle));
    torso.position.set(.091*stride,2.19-.21*block-.119*hit-.095*stride,0);
    const yaw=.416*wind-.427*hit-.246*block+.145*stride;
    torso.rotation.set(.096*stride+.132*hit-.128*recoil,yaw,-.07*wind);
    head.rotation.set(-.057+.079*hit,-.097-yaw*.88,-.036*wind);
    cape.rotation.set(.14+.226*stride+.24*hit,yaw*.6,.074*stride);
    hair.rotation.x=.113*hit+.096*stride+.071*recoil;
    const hand=limbs[0].fist.position;
    hand.set(-.903-.183*wind+(royal?.52:1.13)*hit+.47*block,
      2.226+1.429*wind+(royal?1.09:.596)*hit+.524*block-.119*recoil,
      .522+.248*wind+1.14*hit+.596*block+.149*stride);
    limbs[1].fist.position.set(.834+.266*hit-.514*block,2.149+.484*hit+.552*block,.32+.621*block+.33*wind-.22*stride);
    limbs.forEach(({thigh,shin,foot,upper,fore,fist},i)=>{
      const s=i*2-1;
      foot.position.set(s*(.416+.092*block),.181*Math.sin(Math.PI*steps[i]),
        -s*(.16+.302*hit)+.708*steps[i]-travel);
      const hip=new T.Vector3(.297*s,0,0).applyEuler(torso.rotation).add(torso.position);
      bend(thigh,shin,hip,foot.position.clone().addScaledVector(up,.184),new T.Vector3(.21*s,0,1),1.053);
      const shoulder=new T.Vector3(s*.604,1.347,0).applyEuler(torso.rotation).add(torso.position);
      bend(upper,fore,shoulder,fist.position,new T.Vector3(s*.82,-.51,-.72),.777);
    });
    sword.position.copy(hand);
    const direction=new T.Vector3(.64,-.814,.545)
      .lerp(new T.Vector3(-.568,.89,.224),wind)
      .lerp(royal?new T.Vector3(.29,.296,1):new T.Vector3(.96,-.09,.453),hit)
      .lerp(new T.Vector3(.793,.689,.097),block).normalize();
    sword.quaternion.setFromUnitVectors(up,direction);
    bladeMat.emissiveIntensity=.097*(star-1)+hit*.78;
  }
  return {root,pose,dispose:undefined};
}
