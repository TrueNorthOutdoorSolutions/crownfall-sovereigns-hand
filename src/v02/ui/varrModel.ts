import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// A hand-built tabletop miniature. Each rigid assembly becomes one draw call.
type Point = [number, number, number];
const gold = 0xdba753, edge = 0xffdc86, iron = 0x485572, steel = 0x99acc6, navy = 0x152f5a;
const blue = 0x214f91, leather = 0x44211b, black = 0x171929, hairLight = 0x50332a, hair = 0x24191a;
const skin = 0xc78c70, shade = 0x904631;
export function varrModel() {
  const root = new T.Group();
  function group(parent: T.Group, x=0, y=0, z=0) {
    const node = new T.Group();
    node.position.set(x,y,z);
    parent.add(node);
    return node;
  }
  const body = group(root,0,1.99);
  const head = group(body,0,1.78,.04);
  const arm = group(body,-.91,1.31);
  const guard = group(body,.91,1.31);
  const cloak = group(body,0,1.43,-.38);
  const parts = new Map<T.Group,T.BufferGeometry[]>();
  // Separate satin, skin and hair from the polished edges and battered plate.
  const material = new T.MeshStandardMaterial({vertexColors:true, metalness:.03, roughness:.82, side:T.DoubleSide});
  const metal = new T.MeshStandardMaterial({vertexColors:true, metalness:.48, roughness:.32, side:T.DoubleSide});
  const metals = new Map<T.Group,T.BufferGeometry[]>();
  // Local coordinates keep the patina fixed to the rotating armour.
  metal.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 forged;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nforged=position;');
    shader.fragmentShader = `varying vec3 forged;
      float grain(vec2 p){ vec3 q=fract(p.xyx*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float patina(vec2 p){
        vec2 i=floor(p), f=smoothstep(0.,1.,fract(p));
        return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),mix(grain(i+vec2(0,1)),grain(i+vec2(1,1)),f.x),f.y);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 uvForge=forged.xy+forged.z*vec2(.7,.36);
      float wear=patina(uvForge*8.)*.45+patina(uvForge*49.)*.3+patina(uvForge*94.)*.25;
      float scuff=smoothstep(.73,.91,patina(vec2(uvForge.x*11.,(uvForge.y+.48*uvForge.x)*126.)));
      diffuseColor.rgb*=.46+wear;
      diffuseColor.rgb+=vec3(.28,.21,.14)*scuff;
      float shine=abs(normalize(vNormal).x+.12);
      diffuseColor.rgb+=vec3(.14,.17,.22)*smoothstep(.81,1.,shine);
    `);
  };
  function add(parent:T.Group, raw:T.BufferGeometry, color:number, at:Point, rotation:Point=[0,0,0]) {
    const geo = raw.index ? raw.toNonIndexed() : raw;
    geo.deleteAttribute('uv');
    geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rotation)));
    geo.translate(...at);
    const count = geo.getAttribute('position').count;
    const colors = new Float32Array(count*3), tint = new T.Color(color);
    for (let i=0; i<count; i++) tint.toArray(colors,i*3);
    geo.setAttribute('color',new T.BufferAttribute(colors,3));
    const batch = [iron,steel,gold,edge,0xe6f4ff].includes(color) ? metals : parts;
    if (!batch.has(parent)) batch.set(parent,[]);
    batch.get(parent)!.push(geo);
  }
  function oval(p:T.Group, c:number, at:Point, size:Point, rot?:Point) {
    const steps = Math.max(...size) > .3 ? 20 : 12;
    add(p,new T.SphereGeometry(1,steps,steps * .75).scale(...size),c,at,rot);
  }
  function band(p:T.Group,c:number,at:Point,top:number,bottom:number,h:number,depth=1,rot?:Point) {
    add(p,new T.CylinderGeometry(top,bottom,h,32).scale(1,1,depth),c,at,rot);
  }
  function plate(p:T.Group,c:number,at:Point,outline:number[][],thickness=.04,bevel=.012) {
    const shape = new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)));
    add(p,new T.ExtrudeGeometry(shape,{depth:thickness,bevelSegments:1,bevelSize:bevel,bevelThickness:bevel}),c,at);
  }
  function stud(p:T.Group,c:number,at:Point,r:number) {
    add(p,new T.OctahedronGeometry(r),c,at);
  }
  function trim(node:T.Group,color:number,path:Point[],radius:number) {
    const curve = new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
    add(node,new T.TubeGeometry(curve,9,radius,5,false),color,[0,0,0]);
  }
  // Planted, staggered greaves, articulated knees, and layered shoulder armour.
  for (const s of [-1,1]) {
    const foot = group(root,.54*s,0,s*.14);
    foot.rotation.y = s*.24;
    oval(foot,black,[0,.16,.12],[.26,.17,.44]);
    oval(foot,iron,[0,.22,.21],[.25,.16,.36]);
    band(foot,iron,[0,.65,0],.245,.17,.78);
    band(foot,gold,[0,.36,0],.2,.21,.07);
    band(foot,gold,[0,.93,0],.26,.24,.06);
    oval(foot,steel,[0,.63,.17],[.15,.35,.09]);
    oval(foot,black,[0,1.08,0],[.24,.23,.23]);
    stud(foot,gold,[0,1.08,.2],.21);
    stud(foot,iron,[0,1.08,.27],.17);
    oval(foot,iron,[-s*.09,1.55,0],[.27,.54,.29],[0,0,.2*s]);
    const shoulder = s===1 ? guard : arm;
    oval(shoulder,black,[0,-.36,0],[.25,.5,.25]);
    for (let j=0;j<3;j++) {
      const r = .47-.043*j;
      band(shoulder,iron,[s*j*.03,-.18*j,0],r*.78,r,.24,1,[0,0,-s*.24]);
      band(shoulder,gold,[s*j*.03,-.18*j-.12,0],r,r,.05,1,[0,0,-s*.24]);
    }
    oval(shoulder,steel,[0,.06,0],[.45,.29,.45]);
    band(shoulder,gold,[0,.21,0],.31,.38,.065);
    for(let j=-1;j<=1;j++) {
      const x=j*.24;
      trim(shoulder,gold,[[x,.01,.44-Math.abs(x)*.31],[x*.72,.235,.22],[x*.55,.304,0],[x*.72,.235,-.22],[x,.01,-.44+Math.abs(x)*.31]],.026);
    }
    for(let j=0;j<3;j++) {
      const a=j*.114;
      trim(shoulder,gold,[[s*.08-.17,-.8-a,.15],[s*.08,-.94-a,.23],[s*.08+.17,-.8-a,.15]],.015);
    }
    for(let j=0;j<4;j++) band(shoulder,leather,[s*.078,-.56-.052*j,0],.232,.232,.028);
    for(let j=-2;j<=2;j++) stud(shoulder,edge,[j*.13,-.05-s*j*.032,.47-.023*j*j],.04);
    band(shoulder,leather,[s*.075,-.64,0],.24,.19,.25);
    band(shoulder,steel,[s*.08,-.95,.025],.235,.16,.55);
    for(const y of [-.73,-1.16]) band(shoulder,gold,[s*.08,y,.025],y === -.73 ? .25 : .19,y === -.73 ? .25 : .19,.075);
    oval(shoulder,black,[s*.08,-1.37,.05],[.19,.235,.2]);
    for(let j=0;j<4;j++) oval(shoulder,iron,[s*.08,-1.26-.07*j,.19],[.16,.05,.065]);
  }

  // Broad folded mantle, royal tabard, belts and fitted breastplate.
  for(let i=-6;i<=6;i++) {
    const t=i/6;
    const fold = group(cloak);
    fold.rotation.set(.18+.08*(i%2),0,t*.21);
    plate(fold,Math.abs(i)===6?gold:i%2?navy:blue,[t*.72,0,Math.abs(t)*.13],
      [[-.13,0],[.13,0],[.19,-3.16+.24*t*t],[-.19,-3.21+.24*t*t]]);
  }
  band(body,black,[0,-.16,0],.59,.77,.74,.72);
  for(let j=0;j<3;j++){
    band(body,iron,[0,.03-.19*j,0],.58+j*.06,.65+j*.06,.2,.75);
    band(body,gold,[0,-.065-.19*j,0],.65+j*.06,.65+j*.06,.035,.75);
  }
  const cloth = [[-.32,0],[.32,0],[.34,-.78],[0,-1.08],[-.34,-.78]];
  plate(body,gold,[0,.09,.54],cloth);
  plate(body,navy,[0,.1,.59],cloth.map(([x,y])=>[x*.87,y*.94]));
  band(body,steel,[0,.76,0],.87,.5,1.3,.7);
  for(const s of [-1,1]) {
    oval(body,steel,[.33*s,1.03,.31],[.45,.36,.24],[0,0,s*.27]);
    oval(body,gold,[.33*s,.9,.49],[.39,.047,.045],[0,0,s*.42]);
    for(let j=0;j<3;j++) stud(body,gold,[s*(.16+.125*j),.93+.06*j,.57],.047);
  }
  for(let j=0;j<3;j++) band(body,iron,[0,.3+j*.14,0],.6+j*.04,.57+j*.04,.14,.75);
  band(body,leather,[0,.19,0],.635,.64,.2,.81,[0,0,.1]);
  stud(body,edge,[0,.19,.54],.18);
  stud(body,navy,[0,.19,.61],.115);
  for(let j=0;j<3;j++) oval(body,j===1?blue:navy,[0,1.36+j*.1,0],[.84-j*.1,.22,.58-j*.04],[0,0,.11]);
  for(let i=0;i<14;i++) {
    const a=i*Math.PI/13;
    oval(body,i%2?0x654b42:0x967760,[.94*Math.cos(a),1.55,-.39*Math.sin(a)],[.16,.26,.19],[0,0,Math.cos(a)*-.74]);
  }
  stud(body,edge,[-.44,1.31,.52],.21);
  stud(body,blue,[-.44,1.31,.62],.135);

  // Cloak piping, crossed leather straps and gilt stitching.
  for(let j=0;j<5;j++){
    const a=j*.15;
    trim(body,j===4?gold:blue, [[-.42,1.31,.59],[.07,1.18+a*.46,.575],[.6,1.36+a*.39,.32]],j===4?.018:.05);
  }
  for(const side of [-1,1]){
    for(let j=0;j<9;j++) {
      const x=side*(.34+.08*j);
      oval(body,j%2?0x584339:0x887056,[x,1.58,-.16+.08*(j%3)],[.096,.234,.116],[.43,0,-side*(.46+j*.054)]);
    }
    for(let j=0;j<4;j++) stud(body,edge,[side*.245,-.13-j*.167,.65],.022);
    trim(body,gold,[[side*.26,.04,.64],[side*.24,-.56,.64],[0,-.87,.64]],.014);
  }
  trim(body,leather,[[-.56,-.15,.44],[-.13,.065,.59],[.44,.37,.47],[.61,.58,.22]],.081);
  for(let i=0;i<6;i++) stud(body,gold,[-.44+i*.145,-.09+i*.074,.666-Math.abs(i-2)*.032],.027);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    stud(body,gold,[-.44+.145*Math.sin(a),1.31+.145*Math.cos(a),.604],.033);
  }
  // Brass-edged tabard and mail under the vambraces.
  plate(body,gold,[0,-.35,.65],[[-.14,.08],[-.06,.03],[0,.138],[.06,.03],[.14,.08],[.10,-.04],[-.10,-.04]],.014,.004);
  trim(body,edge,[[-.095,-.44,.67],[0,-.56,.67],[.095,-.44,.67]],.013);
  for(const shoulder of [arm,guard]){
    for(let j=0;j<4;j++) for(let k=-3;k<=3;k++){
      const a=(k+(j%2)*.5)*.34;
      add(shoulder,new T.TorusGeometry(.041,.009,4,8),j%2?iron:steel,
        [.246*Math.sin(a),-.445-j*.056,.246*Math.cos(a)],[.35,a,0]);
    }
  }
  // Swept dark hair, brows and forked beard.
  head.scale.set(.84,.91,.88);
  head.position.y=1.845;
  band(body,skin,[0,1.72,.05],.25,.26,.42);
  // Recess the sockets under a continuous brow and taper at the jaw.
  const skull=new T.SphereGeometry(1,48,36);
  const face=skull.getAttribute('position');
  for(let i=0;i<face.count;i++){
    const x=face.getX(i),y=face.getY(i),z=face.getZ(i);
    const ridge=(a:number,b:number,w:number,h:number)=>Math.exp(-(((Math.abs(x)-a)/w)**2+((y-b)/h)**2));
    const relief=.061*ridge(.34,.235,.38,.118)-.066*ridge(.355,.035,.203,.1)+.053*ridge(.45,-.17,.235,.15);
    face.setXYZ(i,x*(.36+.035*y),.26+.476*y,.04+z*.379+Math.max(z,0)*relief);
  }
  skull.computeVertexNormals();
  add(head,skull,skin,[0,0,0]);
  oval(head,hair,[0,.36,-.086],[.408,.46,.368]);
  for(let i=-9;i<=9;i++){
    const t=i/9, y=.67-.22*t*t+.022*Math.sin(i*1.7);
    trim(head,i%3===0?hairLight:hair,[[t*.33,y-.097+.041*Math.sin(4*t),.282-.082*t*t],[t*.355-.054,y+.092,.12],[t*.37,y+.064,-.21],[t*.32,y-.14,-.41],[t*.26,y-.53,-.46]],.055);
  }
  for(const s of [-1,1]){
    oval(head,skin,[s*.366,.223,.015],[.082,.127,.083]);
    oval(head,hairLight,[s*.318,.399,.136],[.086,.21,.105],[-.47,0,s*.14]);
    oval(head,hair,[s*.29,.153,-.18],[.146,.34,.15],[.29,0,s*.21]);
    for(let j=0;j<6;j++){
      const y=.53-j*.074;
      trim(head,j%2?hair:hairLight,[[s*.324,y,.15],[s*.415,y+.08,-.022],[s*.39,y-.022,-.28],[s*.355,y-.22,-.36],[s*.446,y-.29,-.415]],.043);
    }
    for(let j=0;j<3;j++){
      const t=j*.039;
      trim(head,0xab6753,[[s*.025,.427+t,.403-t*.42],[s*.099,.451+t,.373-t*.45],[s*.21,.472+t,.29-t*.43]],.004);
    }
    for(let j=0;j<4;j++){
      const t=j*.018;
      trim(head,j%2?hairLight:hair,[[s*.03,.328+t,.449],[s*.147,.378+t*.6,.412],[s*.26,.38+t*.4,.308]],.013);
      trim(head,j%2?hairLight:hair,[[s*.028,.068+t,.461],[s*.164,.051+t*.51,.429],[s*.259,-.066+t,.319]],.021);
    }
    oval(head,shade,[s*.138,.288,.364],[.112,.047,.042],[0,s*.25,s*.21]);
    oval(head,black,[s*.136,.276,.397],[.075,.019,.018],[0,s*.23,s*.1]);
    oval(head,0xe4d4c5,[s*.136,.275,.414],[.059,.012,.009],[0,s*.23,s*.1]);
    stud(head,black,[s*.132,.276,.421],.016);
    trim(head,shade,[[s*.079,.244,.416],[s*.164,.231,.392],[s*.236,.254,.343]],.006);
    trim(head,skin,[[s*.084,.226,.425],[s*.16,.217,.398],[s*.248,.241,.341]],.012);
    trim(head,shade,[[s*.08,.41,.399],[s*.16,.437,.36],[s*.23,.431,.313]],.006);
    trim(head,shade,[[s*.09,.17,.411],[s*.154,.104,.384],[s*.18,.062,.36]],.009);

    oval(head,hair,[s*.236,.024,.238],[.111,.246,.119],[-.48,0,-s*.42]);

  }
  oval(head,skin,[0,.226,.444],[.063,.152,.069],[-.36,0,0]);
  for(const s of [-1,1]) {
    oval(head,skin,[s*.049,.132,.441],[.042,.032,.044]);
    oval(head,shade,[s*.04,.115,.464],[.022,.013,.023]);
  }
  oval(head,shade,[0,-.009,.397],[.13,.028,.037]);
  for(let i=-3;i<=3;i++) oval(head,i%2?hair:hairLight,[i*.058,-.134+.011*i*i,.324],[.084,.207-.009*i*i,.116],[.3,0,i*.14]);

  for(let i=-8;i<=8;i++){
    const t=i/8;
    trim(head,i%3===0?hair:hairLight,[[t*.257,.014,.38-.101*t*t],[t*.223,-.113,.426-.073*t*t],[t*.16,-.249+.084*t*t,.435],[t*.125,-.337+.107*t*t,.39]],.022);
  }
  for(let j=-11;j<=11;j++) {
    const t=j/11, bend=.025*Math.sin(j*1.65);
    trim(head,j%3?hairLight:hair,[[t*.229,.013,.399-.052*t*t],[t*.209,-.084,.452-.077*t*t],[t*.161+bend,-.186,.473-.062*t*t],[t*.138,-.359+.128*t*t+bend,.397]],.012);
  }
  // Gilded kite shield and raised crown device.
  const shield=group(guard,-.08,-1.09,.54);
  shield.rotation.set(.22,.25,.125);
  const rim=[[-.726,.97],[0,1.14],[.726,.97],[.67,-.42],[.48,-.81],[0,-1.16],[-.48,-.81],[-.67,-.42]];
  for(const [i,c] of [gold,iron,edge,navy].entries()) {
    plate(shield,c,[0,0,i*.067],rim.map(([x,y])=>[x*(1-i*.065),y*(1-i*.047)]),.055);
  }
  for(const s of [-1,1]) for(let i=0;i<6;i++) stud(shield,edge,[s*(.66-.01*i),.87-i*.241,.117],.045);
  // Mantled crown, chevron, and engraved constellation on blue enamel.
  const enamel = [[-.57,.75],[0,.89],[.57,.75],[.52,-.34],[.36,-.65],[0,-.94],[-.36,-.65],[-.52,-.34]];
  plate(shield,iron,[0,0,.255],enamel,.016);
  plate(shield,navy,[0,0,.278],enamel.map(([x,y])=>[x*.946,y*.96]),.02);
  for(const s of [-1,1]){
    trim(shield,gold,[[s*.44,.287,.33],[s*.39,-.13,.33],[0,-.53,.33]],.039);
    for(let i=0;i<5;i++){
      const y=.62-i*.2;
      stud(shield,edge,[s*.476,y,.327],.019);
      trim(shield,gold,[[s*.58,y+.148,.254],[s*.607,y+.066,.254],[s*.57,y,.254]],.009);
    }
    for(let j=0;j<3;j++){
      const x=s*(.06+.14*j), y=.69-j*.106;
      stud(shield,edge,[x,y,.342],.034);
      trim(shield,edge,[[x,y-.07,.34],[x,y+.07,.34]],.008);
    }
    for(let j=0;j<6;j++){
      const x=s*(.046+.117*j);
      stud(shield,edge,[x,.98-.24*Math.abs(x),.157],.029);
    }
  }
  plate(shield,gold,[0,.14,.327],[[-.326,.192],[-.15,.045],[0,.296],[.15,.045],[.326,.192],[.234,-.117],[-.234,-.117]]);
  for (const x of [-.31,0,.31]) stud(shield,edge,[x,x===0?.447:.343,.363],.045);
  plate(shield,edge,[0,-.033,.327],[[-.235,.02],[.235,.02],[.211,-.041],[-.211,-.041]]);
  stud(shield,blue,[0,.123,.391],.061);
  stud(shield,gold,[0,-.681,.337],.07);
  for (const geos of [parts.get(shield)!, metals.get(shield)!]) {
    for (const geo of geos) {
      const v=geo.getAttribute('position');
      for(let i=0;i<v.count;i++) v.setZ(i,v.getZ(i)-.32*v.getX(i)**2);
      geo.computeVertexNormals();
    }
  }
  // Sword held low beside the leading boot.
  const sword=group(arm,-.08,-1.35,.1);
  sword.rotation.set(-.22,0,-.32);
  band(sword,leather,[0,0,0],.072,.072,.68);
  stud(sword,gold,[0,.4,0],.139);
  plate(sword,gold,[0,-.34,-.066],[[-.42,-.1],[-.36,.025],[0,.088],[.36,.025],[.42,-.1],[0,-.05]],.13);
  stud(sword,blue,[0,-.34,.085],.089);
  plate(sword,0xe6f4ff,[0,-.41,0],[[-.126,0],[.126,0],[.079,-1.19],[0,-1.47],[-.079,-1.19]]);
  plate(sword,iron,[0,-.42,.056],[[-.042,0],[.042,0],[0,-1.22]]);
  for(const [node,geos] of parts) node.add(new T.Mesh(mergeGeometries(geos),material));
  for(const [node,geos] of metals) node.add(new T.Mesh(mergeGeometries(geos),metal));
  return { root,body,arm,guard,head,cloak };
}
