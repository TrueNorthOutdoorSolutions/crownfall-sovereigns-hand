import * as T from 'three';
import {regalia} from './varrRegalia';
import type {Maneuver} from './varrCombat';

type Point=[number,number,number];
const up=new T.Vector3(0,1,0);
const forward=new T.Vector3(0,0,1);
const smooth=T.MathUtils.smoothstep;

// Articulated ranger and mystic. The bow, string and arrow share the hand
// positions so they stay in contact during the draw, even in side view.
export function companion(id:'rowan'|'solara',map:T.Texture,faces:T.Texture){
  const dawn=id==='solara';
  const {portrait}=regalia(faces,id);
  function group(parent:T.Group,x=0,y=0,z=0){
    const node=new T.Group();
    node.position.set(x,y,z); parent.add(node);
    return node;
  }
  const root=new T.Group(), body=group(root), head=group(body,0,1.888,.106), cloak=group(body,0,1.44,-.26);
  head.scale.set(dawn ? .79 : .795,dawn ? .768 : .804,.79);
  const hair=portrait(head);
  const gold=0xe2ad50, leather=0x48271c, ivory=0xffebc2;
  const cloth=dawn?ivory:0x173f24, skin=dawn?0xdb9475:0x98563b;
  const mats=new Map<number,T.MeshStandardMaterial>();
  function mesh(parent:T.Group,g:T.BufferGeometry,c:number,at:Point){
    if(!mats.has(c)) mats.set(c,new T.MeshStandardMaterial({
      color:c,metalness:c===gold ? .65:.05,roughness:c===gold ? .31:.72
    }));
    const part=new T.Mesh(g,mats.get(c));
    part.position.set(...at); parent.add(part); return part;
  }
  function ball(p:T.Group,c:number,at:Point,x:number,y=x,z=x){
    return mesh(p,new T.SphereGeometry(1,16,12).scale(x,y,z),c,at);
  }
  function band(p:T.Group,c:number,at:Point,r:number,h:number,bottom=r){
    return mesh(p,new T.CylinderGeometry(r,bottom,h,20),c,at);
  }
  function trim(p:T.Group,c:number,points:Point[],r:number){
    return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),16,r,6,false),c,[0,0,0]);
  }
  function ring(p:T.Group,at:Point,r:number,w:number){
    return mesh(p,new T.TorusGeometry(r,w,6,36),gold,at);
  }
  const textile=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.84});
  function fabric(p:T.Group,shape:(u:number,v:number)=>Point){
    const g=new T.PlaneGeometry(1,1,44,16);
    const {position,uv}=g.attributes;
    for(let i=0;i<position.count;i++){
      const u=uv.getX(i),v=1-uv.getY(i);
      position.setXYZ(i,...shape(2*u-1,v));
      uv.setXY(i,(dawn ? .507:.007)+.486*u,.493-.486*v);
    }
    g.computeVertexNormals();
    p.add(new T.Mesh(g,textile));
  }
  fabric(cloak,(u,v)=>[u*(.69+v*.65),-v*(3.31-.46*u*u),-.29-.5*v+.114*Math.cos(u*14)*(.6+v)]);
  const robe=group(body);
  // Sew four panels around the waist so the heraldry is upright on every side.
  for(let section=0;section<4;section++){
    fabric(robe,(u,v)=>{
      const a=(u+2*section)*Math.PI/4;
      const r=.465+v*(dawn ? .47 : .252)+.041*Math.cos(a*12)*v;
      return [r*Math.sin(a),.29-v*(dawn ? 2.246 : .826)+.115*v*Math.abs(u),r*.88*Math.cos(a)];
    });
  }
  for(const s of [-1,1]){
    const edge:Point[]=[];
    for(let j=0;j<=6;j++){
      const t=j/6;
      edge.push([s*(.343+(dawn ? .321 : .177)*t),.279-t*(dawn ? 2.132 : .71),.315+(dawn ? .277 : .147)*t]);
    }
    trim(robe,gold,edge,.018);
  }
  band(body,cloth,[0,.9,0],.647,.996,.387).scale.z=.644;
  fabric(body,(u,v)=>[u*(.612-.236*v),1.42-v*1.083,.453-.217*u*u-.099*v]);
  band(body,skin,[0,1.76,.056],.167,.46,.19);
  ball(body,skin,[0,1.872,.072],.189,.225,.176);
  band(body,cloth,[0,1.651,.035],.226,.128,.304);
  band(body,gold,[0,1.716,.035],.23,.021);
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      trim(body,gold,[[0,1.254-i*.079,.498-i*.016],[s*.32,1.309-i*.064,.432],[s*.598,1.451-i*.053,.294]],.011);
    }
    ball(body,cloth,[s*.555,1.354,.092],.272,.164,.334);
    ring(body,[s*.534,1.386,.343],.113,.018);
    ball(body,gold,[s*.534,1.386,.35],.07);
  }
  for(let j=0;j<3;j++){
    const wrap=ball(body,cloth,[0,1.435+.077*j,0],.74-j*.077,.15,.49-j*.045);
    wrap.rotation.z=.074*(j-1);
  }
  for(const s of [-1,1]) {
    trim(body,gold,[[s*.59,1.41,.292],[s*.449,.92,.234],[s*.38,.389,.187]],.019);
    trim(body,gold,[[s*.62,1.52,.176],[s*.35,1.387,.429],[0,1.31,.495]],.02);
  }
  band(body,leather,[0,.319,0],.471,.17,.473).scale.z=.874;
  ring(body,[0,.326,.413],.122,.029);
  ball(body,gold,[0,.326,.425],.062);
  ball(body,gold,[0,1.31,.49],.15,.15,.068);
  ball(body,dawn?0xffe98e:0x12966a,[0,1.31,.536],.091);
  if(dawn){
    for(const side of [-1,1]){
      ball(head,gold,[side*.36,.113,.095],.032);
      const drop=mesh(head,new T.OctahedronGeometry(.042),gold,[side*.368,.024,.108]);
      drop.scale.y=1.77;
      trim(head,gold,[[0,.627,.44],[side*.231,.641,.366],[side*.397,.666,.139]],.013);
    }
    for(let i=-6;i<=6;i++){
      const a=i*.203;
      const jewel=mesh(head,new T.OctahedronGeometry(.037),gold,[.404*Math.sin(a),.609+.041*Math.abs(a),.436*Math.cos(a)]);
      jewel.scale.y=i===0?2.28:1.16;
    }
  } else {
    const quiver=group(body,-.72,1.51,-.437);
    quiver.rotation.z=.37;
    band(quiver,leather,[0,0,0],.21,1.34,.164);
    for(const y of [-.59,.6])band(quiver,gold,[0,y,0],.217,.046);
    for(let i=-2;i<=2;i++){
      const shaft=group(quiver,i*.069,.65,.05*(i%2)); shaft.rotation.z=-.072*i;
      band(shaft,leather,[0,.214,0],.018,.64);
      ball(shaft,ivory,[0,.425,0],.036,.12,.043);
    }
    trim(body,leather,[[-.56,1.51,.24],[-.368,1.218,.404],[.01,.813,.428],[.368,.326,.262]],.065);
  }
  const limbs=[-1,1].map(s=>{
    const thigh=group(root),shin=group(root),boot=group(root);
    band(thigh,dawn?ivory:0x243044,[0,.5,0],.229,1,.161);
    band(shin,leather,[0,.5,0],.197,1,.133);
    for(const y of [.14,.84])band(shin,gold,[0,y,0],y>.5 ? .202:.165,.046);
    ball(shin,leather,[0,.973,0],.194,.2,.205);
    if(dawn) { thigh.visible=false; shin.visible=false; }
    band(boot,leather,[0,.209,0],.137,.27,.148);
    band(boot,gold,[0,.272,0],.15,.039);
    band(boot,leather,[0,.066,.077],.185,.08,.196).scale.z=1.81;
    ball(boot,leather,[0,.137,.09],.197,.149,.364);
    boot.rotation.y=s*.21;
    const upper=group(root), sleeve=group(root), fist=group(root);
    band(upper,dawn?ivory:0xdec8a1,[0,.5,0],.147,1,.186);
    ball(upper,cloth,[0,.121,0],.25,.294,.25);
    band(upper,gold,[0,.27,0],.254,.046);
    band(sleeve,dawn?ivory:leather,[0,.5,0],dawn ? .224:.137,1,.178);
    for(const y of [.12,.233,.88])band(sleeve,gold,[0,y,0],dawn ? .193+y*.046:.183-.04*y,.037);
    // Wrapped bracers and buckled cuffs.
    for(let j=0;j<4;j++){
      const y=.27+.129*j;
      const r=dawn ? .211+y*.026 : .189-.036*y;
      band(sleeve,j%2 ? gold : dawn ? 0xb48242 : 0x764028,[0,y,0],r,.048).rotation.z=.14*s;
    }
    for(let j=0;j<3;j++){
      const y=.31+.156*j;
      band(upper,dawn ? ivory : 0x79604b,[0,y,0],.186,.084,.195);
    }
    ball(fist,skin,[0,0,0],.128,.16,.125);
    for(let i=0;i<4;i++)ball(fist,skin,[0,.088-i*.061,.084],.112,.038,.061);
    return {thigh,shin,boot,upper,sleeve,fist};
  });

  const weapon=group(root),shot=group(root), ward=group(root);
  const cord=new T.BufferGeometry();
  cord.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3));
  const string=new T.Line(cord,new T.LineBasicMaterial({color:0xffda89}));
  string.frustumCulled=false;
  const glow=new T.MeshBasicMaterial({color:0xffdd78,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  function spark(p:T.Group,at:Point,r:number){
    const gem=new T.Mesh(new T.SphereGeometry(r,16,12),glow);
    gem.position.set(...at);p.add(gem);return gem;
  }
  if(dawn){
    band(weapon,leather,[0,-.211,0],.059,3.88,.048);
    for(const y of [-2.12,-.24,.24,1.26,1.51])band(weapon,gold,[0,y,0],.089,.126,.076);
    for(const r of [.246,.376])ring(weapon,[0,1.88,0],r,.027);
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6;
      const ray=mesh(weapon,new T.OctahedronGeometry(.057),gold,[.393*Math.sin(a),1.88+.393*Math.cos(a),0]);
      ray.scale.y=j%2?1.51:2.75; ray.rotation.z=-a;
    }
    spark(weapon,[0,1.88,0],.19);
    ball(weapon,0xffce49,[0,1.88,0],.155);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      const r=mesh(weapon,new T.OctahedronGeometry(.029),gold,[.18*Math.sin(a),1.88+.18*Math.cos(a),0]);
      r.scale.y=3.44; r.rotation.z=-a;
    }
    spark(shot,[0,0,0],.214);
    for(let i=0;i<12;i++)spark(shot,[Math.sin(i*1.58)*.265,Math.cos(i*1.58)*.265,(i-6)*.041],.037);
  } else {
    root.add(string);
    for(const s of [-1,1]){
      const path:Point[]=[[0,0,0],[0,s*.577,.176],[0,s*1.18,.029],[0,s*1.73,-.38],[0,s*1.937,-.33]];
      trim(weapon,leather,path,.063);
      trim(weapon,gold,path.map(([x,y,z])=>[x-.046,y,z+.023]),.023);
      for(const y of [.32,.48,.63])band(weapon,gold,[0,s*y,.164],.077,.042);
      ball(weapon,gold,[0,s*1.937,-.33],.067);
    }
    band(weapon,leather,[0,0,0],.079,.56);
    band(shot,0x936136,[0,0,1.164],.026,2.33).rotation.x=Math.PI/2;
    mesh(shot,new T.OctahedronGeometry(.087),gold,[0,0,2.32]).scale.z=2.04;
    ball(shot,ivory,[0,0,.183],.069,.032,.183);
    spark(shot,[0,0,2.378],.079);
  }
  if(dawn){
    for(const r of [.39,.78,.86])ring(ward,[0,0,0],r,.021);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      const ray=mesh(ward,new T.OctahedronGeometry(.037),gold,[.567*Math.sin(a),.567*Math.cos(a),0]);
      ray.scale.y=5.21; ray.rotation.z=-a;
    }
    for(let i=0;i<16;i++)spark(ward,[.812*Math.sin(i*Math.PI/8),.812*Math.cos(i*Math.PI/8),0],.048);
    const shield=new T.Mesh(new T.CircleGeometry(.82,40),new T.MeshBasicMaterial({
      color:0xffbf42,transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false
    }));
    ward.add(shield);
  }
  // Solve two equal-length links in the plane defined by a preferred bend.
  function link(node:T.Group,start:T.Vector3,end:T.Vector3){
    const d=end.clone().sub(start);
    node.position.copy(start);
    node.scale.y=d.length();
    node.quaternion.setFromUnitVectors(up,d.normalize());
  }
  function bend(first:T.Group,second:T.Group,a:T.Vector3,b:T.Vector3,pole:T.Vector3,length:number){
    const axis=b.clone().sub(a).normalize();
    pole.addScaledVector(axis,-axis.dot(pole)).normalize();
    const joint=a.clone().lerp(b,.5).addScaledVector(pole,Math.sqrt(Math.max(0,length**2-a.distanceToSquared(b)/4)));
    link(first,a,joint);link(second,joint,b);
  }
  function pose(action:Maneuver,t:number,angle:number){
    const pulse=(a:number,b:number,c:number,d:number)=>smooth(t,a,b)-smooth(t,c,d);
    const aim=action==='Attack'?pulse(0,.426,.79,1.46):0;
    const block=action==='Defend'?pulse(0,.35,1.02,1.54):0;
    const recoil=action==='Defend'?pulse(.42,.56,.56,.88):0;
    const walk=action==='Move';
    const lead=walk?pulse(.04,.39,1.19,1.56):0;
    const rear=walk?pulse(.406,.76,.84,1.17):0;
    const stride=lead-rear, travel=.38*(lead+rear);
    const release=action==='Attack'?smooth(t,.595,.67):0;
    const flight=action==='Attack'?smooth(t,.61,.948):0;
    const push=dawn?aim:aim*(1-release);
    const yaw=dawn ? .14*aim:-.81*aim;
    root.rotation.y=angle;
    root.position.set(travel*Math.sin(angle),0,travel*Math.cos(angle));
    body.position.set(.09*stride,2.19-.24*block-.09*stride-.068*aim,0);
    body.rotation.set(.108*stride+.103*block-.12*recoil,yaw+.12*stride,.057*block);
    head.rotation.set((dawn ? -.092 : -.028)+.067*aim-.098*stride,(dawn ? -.13 : .025)-yaw-.08*aim,0);
    hair.rotation.x=.126*stride+.113*recoil+.13*aim*release;
    cloak.rotation.set(.094+.33*stride+.14*aim,.22*aim,.14*stride);
    robe.rotation.x=dawn ? -.052*stride : -.126*stride;
    robe.scale.y=dawn ? 1-.097*block-.04*stride-.03*aim : 1;
    const grip=limbs[1].fist.position, hand=limbs[0].fist.position;
    grip.set(.958-.61*aim-.86*block,2.45+1.143*aim+.466*block-.116*recoil,.52+1.235*aim+.47*block);
    hand.set(-.82+.744*push+.423*block+.42*release*aim,2.198+1.542*aim+.833*block,.316+.206*push+.62*block);
    if(dawn){
      grip.set(.955+.17*aim,2.27+.33*aim-.032*block,.43+.38*aim);
      hand.set(-.83+.45*aim+.79*block,2.29+1.007*aim+.66*block,.38+.953*aim+.765*block-.147*recoil);
    }
    limbs.forEach(({thigh,shin,boot,upper,sleeve,fist},i)=>{
      const s=i*2-1,step=i?lead:rear;
      boot.position.set(s*(dawn ? .347:.458),.185*Math.sin(Math.PI*step),s*.138+.76*step-travel);
      const hip=new T.Vector3(.292*s,0,0).applyEuler(body.rotation).add(body.position);
      bend(thigh,shin,hip,boot.position.clone().addScaledVector(up,.19),new T.Vector3(.2*s,0,1),1.055);
      const shoulder=new T.Vector3(s*.615,1.261,0).applyEuler(body.rotation).add(body.position);
      bend(upper,sleeve,shoulder,fist.position,new T.Vector3(s*.87,-.47,-.85),.774);
    });
    weapon.position.copy(grip);
    if(dawn){
      weapon.rotation.set(.26*aim,-.22,-.094+.114*block);
      ward.position.copy(hand);ward.position.z+=.23;
      ward.visible=block>0;
      ward.scale.setScalar(block*(1+.16*recoil)); ward.rotation.z=block;
      shot.position.copy(hand);shot.position.z+=.271+flight*3.3;
      shot.scale.setScalar(aim*(1-flight)); shot.rotation.z=t*6;
    }else{
      weapon.rotation.set(-.1*(1-aim),0,-.32+.24*aim+1.44*block);
      const nock=new T.Vector3(0,0,-.33).applyEuler(weapon.rotation).add(grip);
      // Keep the shaft on the rest until release, then let the string snap back.
      nock.lerp(hand,push);
      const points=cord.attributes.position;
      for(const i of [0,2]){
        const end=new T.Vector3(0,(i-1)*1.937,-.33).applyEuler(weapon.rotation).add(grip);
        points.setXYZ(i,end.x,end.y,end.z);
      }
      points.setXYZ(1,nock.x,nock.y,nock.z);
      points.needsUpdate=true;
      // Continue along the shot line after the drawing hand releases.
      const direction=grip.clone().sub(nock).normalize();
      shot.position.copy(nock);
      if(t>=.595){
        direction.set(.424,-.147,1.233).normalize();
        shot.position.set(-.076,3.74,.522).addScaledVector(direction,flight*5);
      }
      shot.quaternion.setFromUnitVectors(forward,direction);
      shot.visible=aim>.58 && flight<1;
    }
    glow.opacity=.71+.29*Math.sin(6*t);
  }
  return {root,pose,dispose(){cord.dispose();string.material.dispose();}};
}
