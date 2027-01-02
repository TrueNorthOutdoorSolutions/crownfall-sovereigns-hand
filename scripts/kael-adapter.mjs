// Bundled only in the private runtime. The host supplies Three.js as T.
import {champion} from './legacy/company.js';
import {edge} from './varr/edge.js';
import {craft,gold} from './varr/form.js';
export {durations} from './legacy/motion.js';

function finish(material,atlas){
  material.uniforms.regent={value:atlas};
  // Project the metalwork in bind space so it follows the skinned plates.
  material.vertexShader='varying vec3 resting;\n'+material.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\n resting=position;\n if(surface==8. && position.y>1.72){transformed.x*=.92;transformed.z-=.023;}');
  material.fragmentShader='varying vec3 resting; uniform sampler2D regent;\n'+material.fragmentShader.replace(
    'vec3 self=vec3(0.);',`
      vec2 plate=fract(vec2(abs(resting.x)+.42*resting.z, -resting.y+.19*resting.z)*2.9);
      if(k==1||k==12){
        vec3 steel=texture2D(regent,vec2(.007,.507)+plate*.486).rgb;
        c*=vec3(.68,.62,.53)+steel*1.52;
      }else if(k==2){
        vec3 trim=texture2D(regent,vec2(.507)+plate*.486).rgb;
        c*=.68+trim*.88;
      }else if(k==11){
        vec3 thread=texture2D(regent,vec2(.507,.007)+.486*p).rgb;
        float hem=smoothstep(.45,.8,p.y)*step(.5,-resting.z*2.);
        c=c*(vec3(.51,.52,.58)+thread*.77)+thread*.57*hem;
      }
      vec3 self=vec3(0.);`)
    // Kael's portrait has a lower eye line and shorter eye-to-mouth distance.
    .replace('vec2 e=(p-vec2(.51,.31))*512.;',`
      p.y+=.062*exp(-pow(abs(p.y-.34)*5.2,2.));
      vec2 e=(p-vec2(.508,.402))*512.;`)
    .replace('e.x=abs(e.x)-106.;','e.x=abs(e.x)-81.;')
    .replace('c+=vec3(.11,.08,.04)*bell(e/vec2(27.,12.));',`
      float openEye=1.-voice.x;
      c*=vec3(1.04,1.09,1.13);
      self+=openEye*(vec3(.08,.055,.031)*bell(e/vec2(18.,8.))
        +vec3(.5,.62,.72)*bell((e-vec2(-2.,-2.))/vec2(2.6,2.1)));
      A=mix(A,.55,.39);`)
    .replace('self=base*(.47+glory*.71);',`
      float facet=pow(max(0.,dot(N,normalize(vec3(-.5,.68,.62)))),16.);
      c*=.52+.48*p.y;
      self=base*(.16+glory*.71+.28*p.y)+vec3(.58,.86,1.)*facet;`);
}

// Swept locks under the hood. Keep the fringe on the skull so it clears the eyes.
function fringe(g){
  const curls=[
    [[16,1901,76],[2,1894,99],[-30,1867,108],[-63,1857,94],[-82,1831,69],[-73,1801,61]],
    [[9,1893,83],[-10,1870,112],[-38,1856,111],[-49,1836,98],[-40,1825,96]],
    [[20,1898,83],[41,1883,110],[51,1862,106],[72,1842,91],[78,1810,68],[66,1790,68]],
    [[16,1899,85],[31,1875,116],[53,1855,108],[63,1834,92],[53,1819,88]],
    ...[-1,1].map(s=>[[64*s,1868,68],[84*s,1841,73],[84*s,1803,60],[73*s,1772,65],[84*s,1749,52]])
  ];
  for(const path of curls){
    const layers=g.low?1:9;
    for(let i=0;i<layers;i++){
      const offset=i===0?0:(i-4.5)*2.9;
      const points=path.map(([x,y,z],j)=>[x+offset,y+offset*.54+Math.sin(j+i)*2-35*Math.min(1,(y-1800)/44),z+21+(i?12-.052*offset**2:0)]);
      const dye=i===0?0x40251e:i%3?0x603425:0x935733;
      g.tube('Head',[8,dye],points,t=>(i===0?15:i%3?2.4:1.1)*(.65+.38*Math.sin(t*4))*(1-t**4)+.08,8,20);
    }
  }
}

function moonPlate(g,side,rank){
  const joint=side<0?'PlateR':'PlateL';
  const y=1504+(rank-1)*45+(rank>1?14:0),z=130*(.84+.13*(rank-1))*.99;
  // Raised crescent chased into a domed, riveted pauldron.
  const x=side*251;
  g.egg(joint,[1,0x162e51],x,y,z-7,57,55,15,0,28,14);
  for(const r of [49,56]){
    g.rim(joint,gold,t=>[x+r*Math.cos(t*6.283),y+r*.96*Math.sin(t*6.283),z-1],r===49?1.5:3,40);
  }
  g.patch(joint,gold,28,8,(u,v)=>{
    const a=(u-.5)*Math.PI*1.32;
    return [x+side*(5-35*Math.cos(a)+v*19*Math.sin(u*Math.PI)),y+35*Math.sin(a),
      z+9+5*Math.sin(v*Math.PI),.8+.2*v];
  });
  g.egg(joint,[10,0x458bd7],x+side*12,y,z+10,8,14,5,0,5,4);
  if(!g.low)for(let j=0;j<16;j++){
    const a=j*Math.PI/8;
    g.egg(joint,gold,x+52*Math.cos(a),y+50*Math.sin(a),z+1,2.1,2.1,2.4);
  }
}

function regalia(mesh,rank,board){
  const g=craft(board,rank,{joints:mesh.skeleton.bones});
  fringe(g);
  // Fold the fabric under the jaw and close the opening behind the hood.
  for(let i=0;i<3;i++){
    const r=150-14*i;
    const band=g.band('Chest',[11,i===1?0x122343:0x203966],0,1552+i*34,0,r,r,0,49,r-12,r-12,27);
    g.rim('Chest',gold,t=>band(t,1),i===2?3.5:1.7,44);
  }
  for(let i=-5;i<=5;i++){
    const a=i*.219;
    g.egg('Chest',gold,121*Math.sin(a),1650-26*Math.cos(a)**5,121*Math.cos(a),2.1,3,2);
  }
  for(const side of [-1,1]){
    moonPlate(g,side,rank);
    for(let i=0;i<3;i++){
      const y=1503-23*i;
      g.tube('Plate'+(side<0?'R':'L'),gold,[[side*199,y+23,83],[side*258,y,109],[side*322,y-4,80],[side*351,y+7,28]],3.3);
    }
  }
  const trim=new T.SkinnedMesh(g.done(),mesh.material);
  trim.bind(mesh.skeleton,mesh.bindMatrix);
  trim.frustumCulled=false;
  return trim;
}

export async function marshal(rank,speak,board){
  const atlas=await new T.TextureLoader().loadAsync(new URL('regent.webp',import.meta.url).href);
  atlas.flipY=false;
  atlas.anisotropy=4;
  const actor=await champion('kael',rank,speak,board).catch(error=>{atlas.dispose();throw error;});
  const mesh=actor.root.getObjectByName('kael');
  finish(mesh.material,atlas);
  const trim=regalia(mesh,rank,board);
  const path=new T.Group();
  actor.root.add(path,trim);
  // Both blade wielders use the same stroke. Follow Kael's rank scale.
  path.scale.copy(actor.root.getObjectByName('Hips').scale);
  const trail=edge(path);
  return {...actor,pose(...args){
    actor.pose(...args);
    trail.update(args[0]==='attack'&&!args[6]?args[1]:0,args[5]);
  },dispose(){trim.geometry.dispose();atlas.dispose();trail.dispose();actor.dispose();}};
}
