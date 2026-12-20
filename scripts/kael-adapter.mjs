// Bundled only in the private runtime. The host supplies Three.js as T.
import {champion} from './legacy/company.js';
import {edge} from './varr/edge.js';
import {craft,gold} from './varr/form.js';
export {durations} from './legacy/motion.js';

function finish(material,atlas){
  material.uniforms.regent={value:atlas};
  // Project the metalwork in bind space so it follows the skinned plates.
  material.vertexShader='varying vec3 resting;\n'+material.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\n resting=position;');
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
      vec3 self=vec3(0.);`);
}

function collar(mesh,rank,board){
  const g=craft(board,rank,{joints:mesh.skeleton.bones});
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
  const trim=collar(mesh,rank,board);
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
