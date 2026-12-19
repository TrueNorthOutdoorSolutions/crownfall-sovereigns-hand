import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// A hand-built tabletop miniature. Each rigid assembly becomes one draw call.
type Point = [number, number, number];
const gold = 0xe6a544, edge = 0xffdc86, iron = 0x485572, steel = 0x99acc6, navy = 0x10367a;
const blue = 0x2057ae, leather = 0x44211b, black = 0x171929, silver = 0xd1caca, hair = 0x89838a;
const skin = 0xc77d54, shade = 0x904631;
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
  const material = new T.MeshStandardMaterial({vertexColors:true, metalness:.27, roughness:.42, flatShading:true, side:T.DoubleSide});
  function add(parent:T.Group, raw:T.BufferGeometry, color:number, at:Point, rotation:Point=[0,0,0]) {
    const geo = raw.index ? raw.toNonIndexed() : raw;
    geo.deleteAttribute('uv');
    geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rotation)));
    geo.translate(...at);
    const count = geo.getAttribute('position').count;
    const colors = new Float32Array(count*3), tint = new T.Color(color);
    for (let i=0; i<count; i++) tint.toArray(colors,i*3);
    geo.setAttribute('color',new T.BufferAttribute(colors,3));
    if (!parts.has(parent)) parts.set(parent,[]);
    parts.get(parent)!.push(geo);
  }
  function oval(p:T.Group, c:number, at:Point, size:Point, rot?:Point) {
    add(p,new T.SphereGeometry(1,10,7).scale(...size),c,at,rot);
  }
  function band(p:T.Group,c:number,at:Point,top:number,bottom:number,h:number,depth=1,rot?:Point) {
    add(p,new T.CylinderGeometry(top,bottom,h,16).scale(1,1,depth),c,at,rot);
  }
  function plate(p:T.Group,c:number,at:Point,outline:number[][],thickness=.04,bevel=.012) {
    const shape = new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)));
    add(p,new T.ExtrudeGeometry(shape,{depth:thickness,bevelSegments:1,bevelSize:bevel,bevelThickness:bevel}),c,at);
  }
  function stud(p:T.Group,c:number,at:Point,r:number) {
    add(p,new T.OctahedronGeometry(r),c,at);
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
    stud(shoulder,edge,[0,.3,0],.11);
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

  // Swept silver hair, brows and forked beard.
  band(body,skin,[0,1.72,.05],.25,.26,.42);
  oval(head,skin,[0,.26,.04],[.388,.476,.379]);
  oval(head,hair,[0,.36,-.086],[.408,.46,.368]);
  for(let i=-4;i<=4;i++){
    const t=i/4;
    oval(head,i%2?hair:silver,[t*.32,.68-.175*t*t,.04],[.123,.153,.385],[.26,t*.42,-.23]);
  }
  for(const s of [-1,1]){
    oval(head,skin,[s*.366,.223,.015],[.082,.127,.083]);
    oval(head,silver,[s*.318,.399,.136],[.086,.21,.105],[-.47,0,s*.14]);
    oval(head,hair,[s*.29,.153,-.18],[.146,.34,.15],[.29,0,s*.21]);
    oval(head,shade,[s*.138,.288,.372],[.125,.06,.04],[0,s*.25,s*.21]);
    oval(head,black,[s*.136,.276,.408],[.074,.026,.019],[0,s*.23,s*.1]);
    stud(head,0x93eaff,[s*.128,.28,.428],.016);
    oval(head,hair,[s*.147,.35,.394],[.147,.04,.049],[0,s*.3,s*.26]);
    oval(head,hair,[s*.236,.024,.238],[.111,.246,.119],[-.48,0,-s*.42]);
    oval(head,silver,[s*.119,.057,.405],[.162,.067,.076],[0,s*.39,-s*.36]);
  }
  oval(head,skin,[0,.208,.43],[.068,.138,.075],[-.34,0,0]);
  oval(head,shade,[0,-.009,.397],[.13,.028,.037]);
  for(let i=-3;i<=3;i++) oval(head,i%2?hair:silver,[i*.058,-.134+.011*i*i,.324],[.084,.207-.009*i*i,.116],[.3,0,i*.14]);

  // Gilded kite shield and raised crown device.
  const shield=group(guard,-.08,-1.09,.54);
  shield.rotation.x=.21;
  const rim=[[-.726,.97],[0,1.14],[.726,.97],[.67,-.42],[.48,-.81],[0,-1.16],[-.48,-.81],[-.67,-.42]];
  for(const [i,c] of [gold,iron,edge,navy].entries()) {
    plate(shield,c,[0,0,i*.067],rim.map(([x,y])=>[x*(1-i*.065),y*(1-i*.047)]),.055);
  }
  for(const s of [-1,1]) for(let i=0;i<6;i++) stud(shield,edge,[s*(.66-.01*i),.87-i*.241,.117],.045);
  plate(shield,gold,[0,.1,.29],[[-.4,.27],[-.15,.085],[0,.41],[.15,.085],[.4,.27],[.27,-.14],[-.27,-.14]]);
  plate(shield,edge,[0,-.15,.29],[[-.27,.02],[.27,.02],[0,-.45]]);
  stud(shield,blue,[0,.13,.35],.1);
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
  return { root,body,arm,guard,head,cloak };
}
