import {regalia} from './varrRegalia';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// A hand-built tabletop miniature. Each rigid assembly becomes one draw call.
type Point = [number, number, number];
const gold = 0xb18448, edge = 0xffdc86, iron = 0x384058, steel = 0x586274, navy = 0x152f5a;
const blue = 0x1b335d, leather = 0x44211b, black = 0x171929;
const skin = 0xc78c70;
export function varrModel(map:T.Texture,furMap:T.Texture) {
  const {portrait,cuirass,embroider}=regalia(map);
  const root = new T.Group();
  function group(parent: T.Group, x=0, y=0, z=0) {
    const node = new T.Group();
    node.position.set(x,y,z);
    parent.add(node);
    return node;
  }
  const body = group(root,0,1.99);
  const head = group(body,0,1.78,.13);
  const arm = group(body,-.91,1.31);
  const guard = group(body,.91,1.31);
  const cloak = group(body,0,1.43,-.38);
  const parts = new Map<T.Group,T.BufferGeometry[]>();
  // Separate satin, skin and hair from the polished edges and battered plate.
  const material = new T.MeshStandardMaterial({vertexColors:true, metalness:.03, roughness:.82});
  const metal = new T.MeshStandardMaterial({vertexColors:true, metalness:.48, roughness:.32});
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
      diffuseColor.rgb+=vec3(.112,.087,.065)*scuff;
      float shine=abs(normalize(vNormal).x+.12);
      vec3 reflection=reflect(-normalize(vViewPosition),normalize(vNormal));
      float strip=pow(max(0.,1.-abs(reflection.y-.42)),14.);
      float sunset=pow(max(0.,1.-abs(reflection.x+.76)),18.);
      diffuseColor.rgb*=.62+.55*smoothstep(-.2,.35,reflection.y);
      totalEmissiveRadiance+=diffuseColor.rgb*(strip*1.4+sunset*vec3(1.8,1.,.53)+.22*shine);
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
    const steps = Math.max(...size) > .3 ? 14 : 8;
    add(p,new T.SphereGeometry(1,steps,steps * .75).scale(...size),c,at,rot);
  }
  function band(p:T.Group,c:number,at:Point,top:number,bottom:number,h:number,depth=1,rot?:Point) {
    add(p,new T.CylinderGeometry(top,bottom,h,20).scale(1,1,depth),c,at,rot);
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
    add(node,new T.TubeGeometry(curve,path.length+1,radius,4,false),color,[0,0,0]);
  }
  const legs:T.Group[] = [];
  const elbows:T.Group[] = [];
  const shins:T.Group[] = [];
  const thighs:T.Group[] = [];
  // Planted, staggered greaves, articulated knees, and layered shoulder armour.
  for (const s of [-1,1]) {
    const foot = group(root,.54*s,0,s*.14);
    legs.push(foot);
    foot.rotation.y = s*.24;
    oval(foot,black,[0,.16,.12],[.26,.17,.44]);
    oval(foot,iron,[0,.22,.21],[.25,.16,.36]);
    const pivot=group(root);
    shins.push(pivot);
    const shin=group(pivot,0,-.2);
    band(shin,iron,[0,.65,0],.245,.17,.78);
    band(foot,black,[0,.072,.11],.265,.269,.109,1.67);
    band(shin,gold,[0,.36,0],.2,.21,.07);
    band(shin,gold,[0,.93,0],.26,.24,.06);
    oval(shin,steel,[0,.63,.17],[.15,.35,.09]);
    oval(shin,black,[0,1.08,0],[.24,.23,.23]);
    stud(shin,gold,[0,1.08,.2],.21);
    stud(shin,iron,[0,1.08,.27],.17);
    const thigh=group(root);
    thighs.push(thigh);
    oval(thigh,iron,[0,.5,0],[.27,.62,.29]);
    for(const y of [.29,.54]) band(thigh,gold,[0,y,0],.272,.266,.034);
    plate(thigh,steel,[0,.49,.242],[[-.204,.221],[.204,.221],[.176,-.09],[0,-.22],[-.176,-.09]]);
    trim(thigh,gold,[[-.176,.4,.31],[0,.27,.31],[.176,.4,.31]],.019);
    for(let j=0;j<4;j++){
      trim(foot,j===0?gold:steel,[[-.2,.23,.17+j*.094],[0,.39-.011*j*j,.2+j*.1],[.2,.23,.17+j*.094]],.019);
    }
    for(const a of [-1,1]) trim(shin,gold,[[a*.126,.34,.14],[a*.166,.68,.16],[a*.199,.93,.16]],.013);
    const shoulder = s===1 ? guard : arm;
    oval(shoulder,black,[0,-.36,0],[.25,.5,.25]);
    for (let j=0;j<3;j++) {
      const r = .416-.043*j;
      band(shoulder,iron,[s*j*.03,-.18*j,0],r*.78,r,.24,1,[0,0,-s*.24]);
      band(shoulder,gold,[s*j*.03,-.18*j-.12,0],r,r,.05,1,[0,0,-s*.24]);
    }
    oval(shoulder,steel,[0,.06,0],[.407,.244,.407]);
    band(shoulder,gold,[0,.21,0],.31,.38,.065);
    for(let j=-1;j<=1;j++) {
      const x=j*.24;
      trim(shoulder,gold,[[x,.01,.44-Math.abs(x)*.31],[x*.72,.235,.22],[x*.55,.304,0],[x*.72,.235,-.22],[x,.01,-.44+Math.abs(x)*.31]],.026);
    }
    const elbow=group(shoulder,0,-.65);
    elbows.push(elbow);
    const sleeve=group(elbow,0,.65);
    for(let j=0;j<3;j++) {
      const a=j*.114;
      trim(sleeve,gold,[[s*.08-.17,-.8-a,.15],[s*.08,-.94-a,.23],[s*.08+.17,-.8-a,.15]],.015);
    }
    for(let j=0;j<4;j++) band(sleeve,leather,[s*.078,-.56-.052*j,0],.232,.232,.028);
    for(let j=-2;j<=2;j++) stud(sleeve,edge,[j*.13,-.05-s*j*.032,.47-.023*j*j],.04);
    band(sleeve,leather,[s*.075,-.64,0],.24,.19,.25);
    band(sleeve,steel,[s*.08,-.95,.025],.235,.16,.55);
    for(const y of [-.73,-1.16]) band(sleeve,gold,[s*.08,y,.025],y === -.73 ? .25 : .19,y === -.73 ? .25 : .19,.075);
    oval(sleeve,black,[s*.08,-1.37,.05],[.19,.235,.2]);
    for(let j=0;j<4;j++) oval(sleeve,iron,[s*.08,-1.26-.07*j,.19],[.16,.05,.065]);
  }

  // Broad folded mantle, royal tabard, belts and fitted breastplate.
  // A single ridged cape with an embroidered hem that follows the folds.
  function drape(u:number,v:number):Point {
    return [u*(.82+.64*v),-.04-v*(3.18-.32*u*u),
      -.25-.49*v+.17*u*u+.075*Math.cos(16*u)*(1+v*.58)];
  }
  const mantle=new T.PlaneGeometry(1,1,64,6);
  const vertices=mantle.attributes.position;
  for(let i=0;i<vertices.count;i++) vertices.setXYZ(i,...drape(vertices.getX(i)*2,.5-vertices.getY(i)));
  mantle.computeVertexNormals();
  cloak.add(embroider(mantle));
  for(const u of [-1,-.954,.954,1]) trim(cloak,gold,[drape(u,0),drape(u,.5),drape(u,1)],.019);
  for(let j=0;j<16;j++) for(const v of [.956,.996]){
    const u=j/8-1;
    trim(cloak,gold,[drape(u,v),drape(u+.0625,v),drape(u+.125,v)],.016);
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
  cuirass(body);
  for(let j=0;j<3;j++) band(body,iron,[0,.3+j*.14,0],.6+j*.04,.57+j*.04,.14,.75);
  band(body,leather,[0,.19,0],.635,.64,.2,.81,[0,0,.1]);
  stud(body,edge,[0,.19,.54],.18);
  stud(body,navy,[0,.19,.61],.115);
  oval(body,navy,[0,1.46,0],[.827,.26,.524]);
  // Curved gorget, with a rolled rim following the line between the clasps.
  const gorget=new T.PlaneGeometry(1,1,32,8);
  const bib=gorget.attributes.position;
  for(let i=0;i<bib.count;i++){
    const t=2*bib.getX(i), v=.5-bib.getY(i);
    const x=t*(.466+.218*v);
    bib.setXYZ(i,x,1.672-.37*v+.074*t*t,.491+.179*v-.217*t*t);
    gorget.attributes.uv.setXY(i,.506+.482*(t*.5+.5),.481-v*.143);
  }
  gorget.computeVertexNormals();
  body.add(new T.Mesh(gorget,new T.MeshStandardMaterial({map,roughness:.61,side:T.DoubleSide})));
  for(const v of [0,.88,1]){
    const path:Point[]=[];
    for(let j=-5;j<=5;j++){
      const t=j/5;
      path.push([t*(.466+.218*v),1.672-.37*v+.074*t*t,.491+.179*v-.217*t*t]);
    }
    trim(body,v===.88?edge:gold,path,v===.88 ? .006 : .017);
  }
  // A continuous fur collar, open at the throat, with an irregular
  // silhouette. Its outer layer of guard hairs catches the rim light.
  const pelt=new T.PlaneGeometry(1,1,110,12);
  const coords=pelt.attributes.position;
  function collar(u:number,v:number):Point {
    const a=(u-.5)*(4.65+.39*v);
    const x=Math.sin(a), z=-Math.cos(a);
    const tip=v**4*(.043*Math.sin(107*u)+.039*Math.cos(201*u));
    const lift=.032*Math.sin(7*a+.7*v)+.021*Math.cos(19*a-v);
    return [x*(.416+.91*v+tip),1.909+.147*Math.sin(v*3.68)-.406*v+lift-.091*z-tip,
      z*(.425+.302*v+.15*Math.sin(v*3.14)+tip)-.104];
  }
  for(let i=0;i<coords.count;i++){
    const u=coords.getX(i)+.5,v=.5-coords.getY(i);
    coords.setXYZ(i,...collar(u,v));
    pelt.attributes.uv.setXY(i,u*2,1-v*.66);
  }
  pelt.computeVertexNormals();
  furMap.wrapS=T.RepeatWrapping;
  body.add(new T.Mesh(pelt,new T.MeshLambertMaterial({map:furMap,side:T.DoubleSide})));
  const fur:number[]=[],shades:number[]=[];
  for(let i=1;i<=3500;i++){
    const u=(i*.618034)%1,v=(i%137)/137;
    const [x,y,z]=collar(u,v);
    const [tx,ty,tz]=collar(u+.012*Math.sin(i*2),v+.06+.076*Math.sin(i*61)**2);
    fur.push(x-.006,y,z+.005,x+.006,y+.002,z-.005,tx,ty+.054*Math.cos(i*13),tz);
    const tint=new T.Color([0x998b87,0xafa198,0x655a57,0xd1c9c4,0x746763][i%5]);
    for(const gain of [.48,.74,1.18])shades.push(tint.r*gain,tint.g*gain,tint.b*gain);
  }
  const tufts=new T.BufferGeometry();
  tufts.setAttribute('position',new T.Float32BufferAttribute(fur,3));
  tufts.setAttribute('color',new T.Float32BufferAttribute(shades,3));
  tufts.computeVertexNormals();
  body.add(new T.Mesh(tufts,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
  for(const side of [-1,1]) {
    const pin=group(body,side*.646,1.392,.479);
    pin.rotation.y=side*.38;
    band(pin,navy,[0,0,-.089],.196,.229,.19,1,[Math.PI/2,0,0]);
    // Overlapping blue mantle panels tucked under the clasps.
    const panel=new T.PlaneGeometry(1,1,20,12);
    const v=panel.attributes.position;
    for(let i=0;i<v.count;i++){
      const u=v.getX(i)+.5, t=.5-v.getY(i);
      v.setXYZ(i,side*(.57+u*.865-.084*t),1.661-.228*u-.447*t-.17*u*u,
        .427-.454*u*u+.093*Math.sin(t*3.14)+.041*Math.sin(u*10));
    }
    panel.computeVertexNormals();
    body.add(embroider(panel));
    for(const [i,c] of [gold,navy,edge,iron].entries())
      band(pin,c,[0,0,.023*i],.197-i*.019,.197-i*.019,.045,1,[Math.PI/2,0,0]);
    for(let k=0;k<12;k++) stud(pin,gold,[.093*Math.cos(k*.524),.093*Math.sin(k*.524),.107],.038);
    oval(pin,gold,[0,0,.131],[.078,.092,.042]);
    stud(pin,edge,[0,-.047,.167],.037);
  }
  for(const side of [-1,1]){
    trim(body,gold,[[side*.78,1.31,.36],[side*.69,.932,.343],[side*.581,.542,.23]],.019);
    trim(body,gold,[[side*.29,.04,.671],[side*.299,-.652,.67],[0,-.957,.673]],.015);
  }
  for(const shoulder of [arm,guard]){
    for(let j=0;j<4;j++) for(let k=-3;k<=3;k++){
      const a=(k+(j%2)*.5)*.34;
      add(shoulder,new T.TorusGeometry(.041,.009,4,8),j%2?iron:steel,
        [.246*Math.sin(a),-.445-j*.056,.246*Math.cos(a)],[.35,a,0]);
    }
  }
  // Sculpted head and high collar.
  head.scale.set(.855,.81,.838);
  head.position.y=1.932;
  band(body,skin,[0,1.72,.05],.215,.238,.4);
  band(body,navy,[0,1.727,.03],.377,.417,.261);
  band(body,gold,[0,1.849,.03],.391,.391,.025);
  for(let i=0;i<28;i++){
    const a=i*Math.PI/14;
    stud(body,gold,[.387*Math.sin(a),1.718,.03+.387*Math.cos(a)],.022);
  }
  const mane=portrait(head);
  // Sword held low beside the leading boot.
  const sword=group(elbows[0],-.08,-.7,.1);
  sword.rotation.set(-.22,0,-.32);
  band(sword,leather,[0,0,0],.072,.072,.68);
  stud(sword,gold,[0,.4,0],.139);
  for(let i=-3;i<=3;i++) band(sword,gold,[0,i*.086,0],.076,.076,.016);
  for(const s of [-1,1]){
    trim(sword,edge,[[s*.113,-.441,.054],[s*.091,-1.047,.055],[s*.065,-1.6,.053],[0,-1.84,.048]],.008);
    for(let j=0;j<5;j++)stud(sword,gold,[s*.044,-.543-.11*j,.064],.016);
  }
  plate(sword,gold,[0,-.34,-.066],[[-.42,-.1],[-.36,.025],[0,.088],[.36,.025],[.42,-.1],[0,-.05]],.13);
  for(const side of [-1,1]){
    trim(sword,gold,[[0,-.298,.014],[side*.249,-.218,.014],[side*.393,-.263,.014],[side*.466,-.406,.014]],.032);
    stud(sword,edge,[side*.466,-.406,.014],.045);
    trim(sword,gold,[[side*.102,-.435,.057],[side*.074,-.608,.065],[side*.024,-.799,.061]],.012);
  }
  stud(sword,gold,[0,-.34,.071],.163);
  stud(sword,blue,[0,-.34,.15],.094);
  plate(sword,0xe6f4ff,[0,-.41,0],[[-.126,0],[.126,0],[.079,-1.19],[0,-1.47],[-.079,-1.19]]);
  plate(sword,iron,[0,-.42,.056],[[-.042,0],[.042,0],[0,-1.22]]);
  for(const [node,geos] of parts) node.add(new T.Mesh(mergeGeometries(geos),material));
  for(const [node,geos] of metals) node.add(new T.Mesh(mergeGeometries(geos),metal));
  body.scale.x=.9;
  return { root,body,arm,guard,head,mane,cloak,sword,legs,shins,thighs,elbows };
}
