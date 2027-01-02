import * as T from 'three';
import {figureParts,drapery} from './figureParts';
import {regalia} from './varrRegalia';
import {bend} from './limbPose';
import type {Maneuver} from './varrCombat';

type Point=[number,number,number];

export function starKeeper(star:number,map:T.Texture){
  const gold=0xf4b748,ink=0x151138,blue=0x175bbe,ivory=0xffefdb,skin=0xf0b59e;
  const {group,part,oval,band,edge}=figureParts(gold);
  const cloth=drapery(map);
  const root=new T.Group(),body=group(root),head=group(body,0,1.83,.066);
  head.scale.setScalar(.897);
  const hair=regalia(map,'seren').portrait(head,star);
  const cape=group(body,0,1.48,-.279),skirt=group(body,0,.387);
  const glow=new T.MeshBasicMaterial({color:0xffed9c});
  function jewel(parent:T.Group,at:Point,r:number,lit=false){
    const g=group(parent,...at);
    for(let i=0;i<4;i++){
      const shape=new T.OctahedronGeometry(r*.212);
      const ray=lit?new T.Mesh(shape,glow):part(g,shape,gold,[0,0,0]);
      if(lit)g.add(ray);
      ray.scale.y=i%2?2.91:4.9;
      ray.rotation.z=i*Math.PI/4;
    }
    if(!lit)part(g,new T.OctahedronGeometry(.32*r),blue,[0,0,.199*r]);
    return g;
  }
  band(body,skin,1.734,.177,.412,.199);
  band(body,ink,1.001,.516,1.171,.383).scale.z=.729;
  cloth(body,star<3,(x,v)=>[x*(.559-.197*v),1.55-1.118*v,.416+.062*Math.sin(v*Math.PI)-.202*x*x]);
  band(body,ivory,1.595,.275,.205,.374);
  band(body,gold,1.699,.284,.021);
  cloth(cape,false,(x,v)=>[x*(.722+v*(.67+.119*star)),-v*(3.024-.39*x*x),-.206-v*.789+.126*Math.cos(x*14)]);
  for(let i=0;i<5;i++){
    cloth(skirt,true,(x,v)=>{
      const a=(x+2*i)*Math.PI/5,r=.419+v*(.444+.061*Math.cos(10*a));
      return [r*Math.sin(a),-v*(2.018-.197*x*x),r*.878*Math.cos(a)];
    });
  }
  for(const s of [-1,1]){
    cloth(body,false,(x,v)=>[s*(.308+.282*v+x*(.278+.213*v)),1.549-.719*v+.162*x*x,
      .471-.206*x-.097*x*x+.058*Math.sin(5*x)]);
    jewel(body,[s*.292,1.436,.565],.13);
    edge(body,gold,[[0,.397,.465],[s*.191,.223,.456],[s*.413,.386,.24]],.012);
    for(let j=0;j<3;j++){
      const pin=jewel(head,[s*(.337+.058*j),.743-j*.116,.399-j*.049],j===1?.119:.078);
      pin.rotation.y=s*.46;
      pin.rotation.z=.24*s;
    }
  }
  band(body,0x48251a,.413,.438,.143).scale.z=1.082;
  jewel(body,[0,.418,.495],.194);
  jewel(body,[0,1.437,.632],.226);
  const arms=[-1,1].map(s=>{
    const upper=group(root),fore=group(root),hand=group(root),boot=group(root);
    band(boot,0x402629,.352,.174,.534,.131);
    oval(boot,0x42241e,[0,.138,.111],.176,.142,.321);
    oval(boot,0x241715,[0,.066,.095],.179,.063,.334);
    jewel(boot,[0,.352,.164],.085);
    boot.rotation.y=s*.157;
    band(upper,ivory,.495,.193,1,.174);
    oval(upper,ink,[0,.099,0],.249,.264,.246);
    band(fore,skin,.497,.087,1,.138);
    cloth(fore,true,(x,v)=>{
      const a=Math.PI*x,r=.18+.136*v;
      return [r*Math.cos(a),-.166+.761*v,r*Math.sin(a)];
    });
    const trim=part(fore,new T.TorusGeometry(.312,.018,6,36),gold,[0,.59,0]);
    trim.rotation.x=Math.PI/2;
    oval(hand,skin,[0,0,0],.108,.067,.136);
    for(let i=0;i<4;i++)oval(hand,skin,[(i-1.5)*.049,.024,.123],.028,.038,.106-.009*i);
    oval(hand,skin,[-s*.089,.058,.047],.039,.05,.077);
    return {upper,fore,hand,boot};
  });
  const staff=group(root),lantern=group(staff,.212,1.581,0);
  band(staff,0x50311e,-.603,.046,3.878);
  for(const y of [-2.48,-.213,.251,.816,1.041])band(staff,gold,y,.071,.087);
  edge(staff,gold,[[0,.912,0],[-.18,1.512,0],[.024,2.091,0],[.212,2.001,0]],.032);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    jewel(lantern,[.388*Math.sin(a),.388*Math.cos(a),0],.054);
  }
  const rings=[0,1,2].map(i=>{
    const r=part(lantern,new T.TorusGeometry(.367+i*.041,.022,8,48),gold,[0,0,0]);
    r.rotation.x=i*.68;
    return r;
  });
  jewel(lantern,[0,.471,0],.105);
  const sun=jewel(lantern,[0,0,0],.286,true);
  // Soft radial halo around the lantern, with no external texture.
  const haze=new T.Mesh(new T.CircleGeometry(.482,48),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:'varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:'varying vec2 q; void main(){ gl_FragColor=vec4(1.,.58,.12,.85*pow(max(0.,1.-length(q)),1.8)); }'
  }));
  lantern.add(haze);
  const flame=new T.PointLight(0xffc56c,1.74,2.8);
  lantern.add(flame);

  // Each bird has its own body, tail and two hinged fans of feathers.
  const birds=Array.from({length:star===1?1:2},()=>{
    const bird=group(root);
    oval(bird,0xffdb75,[0,0,0],.123,.122,.203).rotation.x=-.39;
    oval(bird,0xffefae,[0,.12,.132],.101);
    part(bird,new T.ConeGeometry(.033,.127,8),gold,[0,.119,.262]).rotation.x=Math.PI/2;
    for(const s of [-1,1])oval(bird,0x3e1e0e,[s*.072,.137,.192],.017);
    for(let i=-1;i<=1;i++)oval(bird,gold,[i*.035,-.104,-.224],.035,.022,.158).rotation.x=-.292;
    const wings=[-1,1].map(s=>{
      const wing=group(bird,s*.061,.051,.03);
      for(let j=0;j<6;j++){
        const feather=oval(wing,j%2?0xffcf5b:0xffef9c,[s*(.142-.012*j),0,.031-j*.046],.209-.012*j,.026,.048);
        feather.rotation.y=s*j*.098;
      }
      return wing;
    });
    return {bird,wings};
  });
  const ward=group(root),sky=group(body,0,1.041,-.843);
  sky.visible=star===3;
  for(const r of [.642,.719])part(ward,new T.TorusGeometry(r,.016,6,56),gold,[0,0,0]);
  jewel(ward,[0,0,0],.559,true);
  for(const s of [-1,1]){
    const path:Point[]=[[s*.478,.374,0],[s*1.146,1.288,0],[s*1.948,1.163,0],
      [s*2.196,.545,0],[s*1.729,-.196,0],[s*1.941,-.731,0]];
    edge(sky,0x98c7fc,path,.01);
    path.forEach((at,i)=>jewel(sky,at,i%2?.146:.079,true));
  }
  function pose(action:Maneuver,t:number,angle:number){
    const smooth=(a:number,b:number)=>T.MathUtils.smoothstep(t,a,b);
    const pulse=(a:number,b:number,c:number,d:number)=>smooth(a,b)-smooth(c,d);
    const cast=action==='Attack'?pulse(.03,.457,.881,1.518):0;
    const guard=action==='Defend'?pulse(.01,.354,1.006,1.52):0;
    const stride=action==='Move'?Math.sin(t*2*Math.PI/1.6):0;
    const drift=action==='Move'?pulse(0,.655,.921,1.6):0;
    const lift=star>1?.191+.049*Math.sin(t*3)+.149*cast:0;
    root.rotation.y=angle;
    root.position.set(.35*drift*Math.sin(angle),lift,.35*drift*Math.cos(angle));
    body.position.set(.062*stride,2.059-.153*guard,.018*drift);
    body.rotation.set(.079*drift,.169*cast-.181*guard,.037*stride);
    head.rotation.set(-.087-.107*cast,-.17-.19*cast+.121*guard,.04*Math.sin(t*1.8));
    cape.rotation.x=.12+.319*drift+.155*cast;
    skirt.rotation.x=-.078*stride;
    hair.rotation.x=.086*drift+.057*cast;
    const palm=arms[0].hand,grip=arms[1].hand;
    grip.position.set(.989-.19*cast,2.636+.168*cast,.457+.551*cast);
    grip.rotation.x=1.44;
    palm.position.set(-1.165+.887*guard+.411*cast,2.952+.407*cast+.177*guard,.546+.58*guard+.692*cast);
    palm.rotation.x=-1.24*guard;
    arms.forEach(({boot,upper,fore,hand},i)=>{
      const s=2*i-1;
      boot.position.set(.292*s,.123*Math.max(0,s*stride),s*(.116+.391*stride));
      const shoulder=new T.Vector3(.558*s,1.294,0).applyEuler(body.rotation).add(body.position);
      bend(upper,fore,shoulder,hand.position,new T.Vector3(s*.635,-.907,-.366),.684);
    });
    staff.position.copy(grip.position);
    staff.rotation.set(.699*cast,.056,-.097+.112*guard);
    rings[1].rotation.y=.59*t;
    rings[2].rotation.z=.432*t;
    sun.rotation.z=t*.483;
    haze.scale.setScalar(1+.09*Math.sin(5*t)+cast*.57);
    flame.intensity=1.61+cast*3;
    ward.position.copy(palm.position);ward.position.z+=.219;
    ward.visible=guard>0;ward.scale.setScalar(guard);ward.rotation.z=guard;
    const fly=action==='Attack'?pulse(.328,.728,.782,1.338):0;
    birds.forEach(({bird,wings},i)=>{
      const a=t*3+i*3;
      bird.position.copy(palm.position);
      if(i)bird.position.set(-1.594+.235*cast,3.991+lift*.26,.087+cast);
      bird.position.y+=.442+.093*Math.sin(a)+guard*(i?.071:-.763);
      bird.position.x+=.118*Math.cos(a)+fly*(i?.6:-.2);
      bird.position.z+=fly*3.26+.137*Math.sin(a);
      bird.rotation.y=(i?-.974:1.161)*(1-fly);
      wings.forEach((wing,j)=>{wing.rotation.z=(2*j-1)*(.382+.907*Math.sin(16*t+i));});
    });
  }
  return {root,pose,dispose:undefined};
}
