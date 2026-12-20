import * as T from 'three';
import {figureParts} from './figureParts';
import {regalia} from './varrRegalia';
import {bend} from './limbPose';
import type {Maneuver} from './varrCombat';

type Point=[number,number,number];
const up=new T.Vector3(0,1,0);

export function fieldSurgeon(star:number,map:T.Texture){
  const gold=0xe7ac48,white=0xeee0c9,blue=0x153477,hide=0x512b1a,skin=0xc58969;
  const {group,part,oval,band,edge}=figureParts(gold);
  const root=new T.Group(),torso=group(root),head=group(torso,0,1.886,.097);
  head.scale.setScalar(.779);
  const hair=regalia(map,'elara').portrait(head,star);
  const cape=group(torso,0,1.46,-.289),skirt=group(torso,0,.25);
  const silk=new T.MeshStandardMaterial({map,roughness:.77,side:T.DoubleSide});
  function cloth(parent:T.Group,front:boolean,shape:(x:number,v:number)=>Point){
    const g=new T.PlaneGeometry(1,1,42,27),{uv,position}=g.attributes;
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=1-uv.getY(i);
      position.setXYZ(i,...shape(2*u-1,v));
      uv.setXY(i,(front?.007:.507)+u*.486,.493-.486*v);
    }
    g.computeVertexNormals();
    parent.add(new T.Mesh(g,silk));
  }
  cloth(cape,false,(x,v)=>[x*(.724+.68*v),-v*(3.204-.38*x*x),-.23-.681*v+.117*Math.cos(x*16)]);
  band(torso,skin,1.767,.155,.464,.19).position.z=.056;
  oval(torso,skin,[0,1.869,.07],.181,.2,.17);
  band(torso,blue,.959,.537,1.09,.39).scale.z=.72;
  cloth(torso,true,(x,v)=>[x*(.592-.188*v),1.511-1.126*v-.113*x*x,
    .403+.123*Math.sin(Math.PI*v)-.261*x*x]);
  band(torso,blue,1.61,.244,.191,.371);
  band(torso,gold,1.695,.251,.021);
  for(let j=0;j<3;j++){
    oval(torso,white,[0,1.537+.053*j,.139],.434-j*.042,.097,.389-j*.044).rotation.z=.089*(j-1);
  }
  for(let i=0;i<5;i++){
    cloth(skirt,false,(x,v)=>{
      const a=(x+2*i)*Math.PI/5,r=.459+v*(.317+.039*Math.cos(13*a));
      return [r*Math.sin(a),-v*(1.312+.324*Math.abs(Math.sin(a))-.18*x*x),r*.918*Math.cos(a)];
    });
  }
  band(torso,hide,.344,.451,.171,.476).scale.z=.946;
  part(torso,new T.BoxGeometry(.225,.134,.043),gold,[0,.354,.433]);
  part(torso,new T.BoxGeometry(.161,.081,.058),hide,[0,.354,.439]);
  const satchel=group(torso,-.51,.117,.33);
  satchel.rotation.y=-.493;
  part(satchel,new T.BoxGeometry(.496,.462,.176),hide,[0,0,0]);
  for(let i=-1;i<=1;i++){
    const vial=group(satchel,.142*i,0,.125);
    const tint=[0xc67628,0x759944,0x41b1a6][i+1];
    band(vial,tint,-.008,.049,.244);
    oval(vial,tint,[0,.113,0],.049);
    band(vial,0x937159,.17,.03,.08);
    band(vial,gold,.151,.041,.032);
    band(vial,hide,.004,.061,.055);
  }
  const arms=[-1,1].map(s=>{
    oval(head,gold,[s*.35,.136,.131],.026,.056,.025);
    part(head,new T.OctahedronGeometry(.037),gold,[s*.35,.043,.131]).scale.y=1.63;
    oval(torso,blue,[s*.491,1.465,-.02],.329,.203,.386);
    oval(torso,gold,[s*.419,1.49,.347],.102,.105,.048);
    oval(torso,blue,[s*.419,1.49,.385],.058,.061,.028);
    const upper=group(root),fore=group(root),hand=group(root),boot=group(root);
    band(upper,white,.5,.143,1,.196);
    band(upper,white,.206,.275,.453,.24);
    band(upper,gold,.413,.281,.032);
    for(let i=0;i<3;i++)band(upper,i===1?0xcfb999:white,.817+.086*i,.188,.107,.203).rotation.z=.084*s;
    band(fore,skin,.485,.104,1,.151);
    band(fore,hide,.842,.115,.327,.134);
    for(const y of [.698,.945])band(fore,gold,y,.139-.015*y,.035);
    oval(hand,hide,[0,0,0],.125,.073,.169);
    for(let i=0;i<4;i++){
      oval(hand,hide,[.059*i-.089,.027,.162],.033,.047,.117-.015*Math.abs(i-1));
    }
    oval(hand,hide,[-s*.106,.059,.062],.039,.06,.093);
    band(boot,0x362523,1.019,.186,.617,.153);
    band(boot,hide,.498,.191,.764,.131);
    band(boot,0x653220,.792,.198,.136,.201);
    band(boot,0x381b12,.294,.147,.091);
    for(let i=0;i<5;i++){
      const y=.373+i*.073;
      edge(boot,0x936033,[[-.078,y,.137],[0,y+.028,.169],[.077,y+.054,.137]],.012);
    }
    band(boot,gold,.782,.181,.026);
    oval(boot,hide,[0,.145,.081],.184,.146,.331);
    oval(boot,0x301d17,[0,.063,.078],.193,.061,.346);
    boot.rotation.y=s*.191;
    boot.scale.z=1.094;
    return {upper,fore,hand,boot};
  });
  const tome=group(root),spell=group(root),ward=group(root),wings=group(torso,0,1.355,-.467);
  tome.visible=star>=2;
  wings.visible=star===3;
  const light=new T.MeshBasicMaterial({color:0xffed91,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  function glint(parent:T.Group,at:Point,r:number){
    const m=new T.Mesh(new T.OctahedronGeometry(r),light);
    m.position.set(...at);parent.add(m);return m;
  }
  for(const s of [-1,1]){
    const page=group(tome);
    page.rotation.y=-s*.536;
    part(page,new T.BoxGeometry(.46,.629,.063),white,[s*.231,0,-.047]);
    part(page,new T.BoxGeometry(.481,.651,.031),gold,[s*.234,0,0]);
    part(page,new T.BoxGeometry(.442,.608,.043),blue,[s*.234,0,0]);
    edge(page,gold,[[s*.113,.096,.027],[s*.167,-.031,.027],[s*.235,.113,.027],
      [s*.307,-.031,.027],[s*.361,.096,.027]],.016);
    edge(page,gold,[[s*.157,-.082,.027],[s*.309,-.082,.027]],.018);
    if(star===3)for(let i=0;i<11;i++){
      const feather=glint(wings,[s*(1.271+.273*Math.sin(i*.309)),.744-i*.119,-.16],.115);
      feather.scale.y=8.36-.331*i;
      feather.rotation.z=-s*(.829+i*.098);
    }
  }
  // Shorter inner feathers overlap the primary fan.
  if(star===3)for(const s of [-1,1])for(let i=0;i<8;i++){
    const quill=glint(wings,[s*(1.081+.157*Math.sin(i*.37)),.431-i*.114,-.017],.097);
    quill.rotation.z=-s*(.86+i*.165);
    quill.scale.y=5.11-.191*i;
  }
  const core=glint(spell,[0,0,0],.105);
  for(let i=0;i<22;i++){
    const a=i*2.4,r=.131+i*.006;
    glint(spell,[Math.cos(a)*r,.029*i-.205,Math.sin(a)*r],.023).scale.y=2;
  }
  for(const r of [.61,.681]){
    const ring=new T.Mesh(new T.TorusGeometry(r,.012,6,56),light);
    ward.add(ring);
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const ray=glint(ward,[.373*Math.sin(a),.373*Math.cos(a),0],.045);
    ray.scale.y=i%2?2.7:5.44;ray.rotation.z=-a;
  }
  function pose(action:Maneuver,t:number,angle:number){
    const ramp=(a:number,b:number)=>T.MathUtils.smoothstep(t,a,b);
    const pulse=(a:number,b:number,c:number,d:number)=>ramp(a,b)-ramp(c,d);
    const attack=action==='Attack',cast=attack?pulse(0,.555,.82,1.54):0;
    const block=action==='Defend'?pulse(.01,.36,.92,1.5):0;
    const step=action==='Move'?[pulse(0,.38,1.17,1.55),pulse(.41,.77,.84,1.18)]:[0,0];
    const stride=step[0]-step[1],travel=.37*(step[0]+step[1]);
    root.rotation.y=angle;
    root.position.set(travel*Math.sin(angle),0,travel*Math.cos(angle));
    torso.position.set(.088*stride,2.19-.171*block-.071*stride,0);
    torso.rotation.set(.093*stride+.081*block,.241*cast-.206*block,.04*stride);
    head.rotation.set(-.041-.077*cast-.091*stride,-.129-.24*cast+.166*block,.033*stride);
    hair.rotation.x=.082*stride+.05*cast;
    cape.rotation.x=.136+.216*stride+.258*cast;
    skirt.rotation.x=-.11*stride;
    satchel.rotation.z=.146*stride;
    const palm=arms[0].hand,grip=arms[1].hand;
    palm.position.set(-1.26+.54*cast+.961*block,3.015+.47*cast+.16*block,.657+.661*cast+.375*block);
    palm.rotation.x=-1.305*block-.58*cast;
    grip.position.set(.693-.144*block,2.36+(star>=2?.469:.032)+.169*cast,.664+.21*block);
    arms.forEach(({upper,fore,hand,boot},i)=>{
      const s=i*2-1;
      boot.position.set(s*.346,.165*Math.sin(Math.PI*step[i]),s*.088+.733*step[i]-travel);
      const shoulder=new T.Vector3(s*.562,1.371,0).applyEuler(torso.rotation).add(torso.position);
      bend(upper,fore,shoulder,hand.position,new T.Vector3(s*.68,-.89,-.65),.745);
    });
    tome.position.copy(grip.position).add(new T.Vector3(-.098,.29,.011));
    tome.rotation.set(-.471+.191*block,-.341,.082*stride);
    const flight=attack?ramp(.593,.987):0;
    spell.position.copy(palm.position).add(new T.Vector3(.281*flight,.26+.213*cast,.114+3.476*flight));
    spell.rotation.y=t*5;
    spell.scale.setScalar((.717+.579*cast)*(1-block)*(1-flight+ramp(1.12,1.57)));
    core.rotation.z=t*3;
    ward.position.copy(palm.position);ward.position.z+=.171;
    ward.rotation.z=block*.811;ward.scale.setScalar(block);ward.visible=block>0;
    wings.rotation.x=.093*stride-.184*cast;
    light.opacity=.74+.21*cast;
  }
  return {root,pose,dispose:undefined};
}
