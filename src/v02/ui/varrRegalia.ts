import type {CourtId} from './courtRoster';
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// All four materials share one atlas. Keep a small inset at the tile edges.
export function regalia(map:T.Texture,id:CourtId='varr') {
  const general=id==='varr', dawn=id==='solara';
  const faceTile=dawn ? 1 : 0;
  function hairUV(g:T.BufferGeometry,i:number,u:number,v:number){
    if(general) uv(g,i,1,u,v);
    else uv(g,i,faceTile,.002+.132*u,.03+v*.87);
  }
  const silk=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.89});
  const plate=new T.MeshStandardMaterial({map,roughness:.4,metalness:.35,side:T.DoubleSide});
  const locks=new T.MeshStandardMaterial({map,roughness:.61,side:T.DoubleSide});
  const skin=new T.MeshStandardMaterial({map,roughness:.91,vertexColors:true});
  function uv(g:T.BufferGeometry,i:number,tile:number,u:number,v:number) {
    const inset=(t:number)=>.009+.482*T.MathUtils.clamp(t,0,1);
    g.attributes.uv.setXY(i,.5*(tile%2)+inset(u),1-.5*Math.floor(tile/2)-inset(v));
  }

  function embroider(g:T.BufferGeometry){
    const tex=g.attributes.uv;
    for(let i=0;i<tex.count;i++)uv(g,i,3,tex.getX(i),1-tex.getY(i));
    return new T.Mesh(g,silk);
  }

  // Parametric sections from scalp to chin, with independent jaw width,
  // front and back depth. The ears and hairline meet the temples at the seam.
  function portrait(head:T.Group){
    const face=new T.PlaneGeometry(1,1,88,76);
    const pos=face.attributes.position;
    const colors=new Float32Array(pos.count*3);
    const sections=[
      [0,.14,.19,-.22],[.09,.31,.344,-.38],[.23,.366,.392,-.406],
      [.38,.367,.381,-.389],[.48,.369,.39,-.361],[.61,.36,.385,-.31],
      [.72,.343,.408,-.255],[.8,.344,.413,-.19],[.9,.301,.425,-.082],
      [.956,.219,.408,.062],[1,.127,.361,.237]
    ];
    for(let i=0;i<pos.count;i++){
      const a=pos.getX(i)*Math.PI*2, v=.5-pos.getY(i);
      const k=sections.findIndex((row,j)=>j>0 && row[0]>=v);
      const lo=sections[k-1], hi=sections[k];
      const blend=(j:number)=>T.MathUtils.lerp(lo[j],hi[j],(v-lo[0])/(hi[0]-lo[0]));
      const w=blend(1), front=blend(2), back=blend(3);
      const x=w*Math.sin(a), c=Math.cos(a);
      const feature=(cx:number,cy:number,rx:number,ry:number)=>
        Math.exp(-(((Math.abs(x)-cx)/rx)**2+((v-cy)/ry)**2));
      const sockets=.032*feature(.164,.34,.12,.046)-.017*feature(.165,.397,.097,.049);
      const cheeks=.044*feature(.225,.49,.109,.072);
      const nose=.079*feature(0,.468,.056,.133)+.056*feature(0,.545,.076,.068)
        +.055*feature(.067,.579,.034,.029);
      const lips=.025*feature(0,.72,.12,.03)-.02*feature(0,.765,.126,.021)+.035*feature(0,.845,.14,.07);
      const z=(front+back)/2+(front-back)/2*c + Math.max(0,c)*(sockets+cheeks+nose+lips);
      const y=.754-.97*v+.094*(1-c)*T.MathUtils.smoothstep(v,.65,1);
      const beard=general ? T.MathUtils.smoothstep(v+.155*(x/.34)**2,.768,.853) : 0;
      const eye=feature(.163,.396,.076,.022);
      const tone=(1-.46*beard)*(1+1.59*eye);
      colors.set([tone,tone,tone],3*i);
      const jaw=T.MathUtils.smoothstep(v,.56,.96);
      pos.setXYZ(i,x*(1-jaw*(dawn ? .27 : general ? 0 : .094)),y,z-(dawn ? .045*feature(0,.54,.096,.111) : 0));
      const u=(dawn ? .504 : .54)+.86*x+.07*Math.sign(a)*(1-c);
      uv(face,i,faceTile,u,(dawn ? .022 : .008)+v*.963);
    }
    face.setAttribute('color',new T.BufferAttribute(colors,3));
    face.computeVertexNormals();
    head.add(new T.Mesh(face,skin));

    // Tapered, twisted locks along individual spline paths. An overlapping
    // hair cap keeps the crown and the nape closed at every camera angle.
    const hair:T.BufferGeometry[]=[];
    const mane=new T.Group();
    head.add(mane);
    const cap=new T.SphereGeometry(1,40,24);
    for(let i=0;i<cap.attributes.position.count;i++){
      const p=cap.attributes.position, x=p.getX(i), y=p.getY(i), z=p.getZ(i);
      p.setXYZ(i,x*.408,.35+y*.539,z*.425-.109);
      hairUV(cap,i,cap.attributes.uv.getX(i),1-cap.attributes.uv.getY(i));
    }
    cap.computeVertexNormals();
    hair.push(cap);
    function lock(path:number[][],width:number,index:number){
      const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(x,y,z)));
      const g=new T.TubeGeometry(curve,15,1,6,false);
      const point=new T.Vector3();
      for(let j=0;j<=15;j++){
        const t=j/15;
        curve.getPointAt(t,point);
        const r=width*(.73+.25*Math.sin(t*7))*(1-t**3)+.001;
        for(let n=0;n<=6;n++){
          const a=n*Math.PI/3+t*2.1;
          const p=point.clone().addScaledVector(g.normals[j],r*Math.cos(a))
            .addScaledVector(g.binormals[j],r*.68*Math.sin(a));
          const id=j*7+n;
          g.attributes.position.setXYZ(id,p.x,p.y,p.z);
          hairUV(g,id,(index*17%71)/100+.28*n/6,t);
        }
      }
      g.computeVertexNormals();
      hair.push(g);
    }
    for(const s of [-1,1]){
      for(let i=0;i<23;i++){
        const t=i/22, wave=Math.sin(11*i+s), b=.26-t*.72;
        lock([[s*.08,.737,.17-t*.49],[s*.305,.794-.159*t,b],
          [s*(.448+.054*wave),.58-.15*t,b-.04],[s*(.395+.057*wave),.35-t*.23,b-.159],
          [s*(.48+.054*wave),.168-t*.31,b-.21],[s*(.426+.076*wave),-.053-t*.3+.096*wave,b-.254],
          [s*(.514+.14*wave),-.14-t*.14+.16*wave,b-.39]],.046+.017*wave,i);
      }
      for(let i=0;i<11;i++){
        const t=i/10, d=Math.sin(i*19)*.057;
        lock([[.104,.668,.328-t*.19],[s*.141+.041,.815+d,.349-t*.29],
          [s*.302,.765+d,.334-t*.25],[s*.394,.636+d,.307-t*.29],
          [s*.345,.499+d,.233-t*.19],[s*(.408+d),.359,.178-t*.27]],.06,i+11);
      }
    }
    for(let i=-10;i<=10;i++){
      const x=i*.036;
      lock([[x,.66,-.29],[x+.051,.436,-.51+x*x],[x-.04,.233,-.56+x*x],
        [x+.047,-.045,-.498],[x-.027,-.33+.06*Math.cos(i),-.59]],.089,i+10);
    }
    lock([[.08,.721,.315],[-.109,.757,.42],[-.224,.581,.359],[-.327,.525,.267],[-.37,.379,.291]],.038,8);
    for(let i=0;i<30;i++){
      const t=i/29, x=t*.69-.345, w=Math.sin(i*7);
      lock([[x,.55,.14],[x-.03,.856-.84*x*x,.104],[x+.02,.86-.97*x*x,-.169],
        [x-.048,.653+.063*w,-.426],[x+.068,.35,-.509]],.052,i);
    }
    // Loose curls breaking the silhouette around the temples.
    for(const s of [-1,1]) for(let i=0;i<15;i++){
      const t=i/15, d=Math.sin(i*21+s)*.069;
      lock([[.064,.691,.324-t*.32],[s*.287,.795+d,.37-t*.28],
        [s*(.467+d),.588+d,.283-t*.44],[s*.41,.377+d,.174-t*.53],
        [s*(.524+d),.22,.039-t*.52],[s*(.486+d),.024+d,-.146-t*.35],
        [s*(.641+d),.007+d,-.266-t*.32]],.009+.008*t,i);
    }
    for(let i=0;i<10;i++){
      const d=Math.sin(13*i)*.054;
      lock([[.124,.698,.356],[.012,.825+d,.339],[-.12,.761+d,.391],
        [-.258+d,.593,.372],[-.379,.506+d,.304],[-.478,.476+d,.215],[-.526,.55+d,.08]],.016,i);
    }
    if(!general) for(const s of [-1,1]) for(let i=0;i<17;i++){
      const k=i/16,l=dawn ? 1.48 : .75, d=Math.sin(41*i)*.11;
      lock([[s*.2,.63,.08-k*.42],[s*.43,.26,-.03-k*.45],
        [s*(.47+d),-.14,-.26-k*.32],[s*.59,-l*.4,-.46-k*.27],
        [s*(.52+d),-l*.7,-.614-k*.31],[s*.71,-l+d,-.79-k*.35]],.077,i);
    }
    mane.add(new T.Mesh(mergeGeometries(hair),locks));
    return mane;
  }

  function cuirass(body:T.Group) {
    const chest=new T.PlaneGeometry(1,1,36,18);
    const p=chest.attributes.position;
    for(let i=0;i<p.count;i++){
      const s=p.getX(i)*2,v=.5-p.getY(i);
      const x=s*(.787-.206*v);
      const y=1.32-.97*v+.19*Math.abs(s)*v;
      const z=.636+.057*Math.sin(v*Math.PI)-.296*s*s-.112*v;
      p.setXYZ(i,x,y,z);
      uv(chest,i,2,.5+s*.493,v);
    }
    chest.computeVertexNormals();
    body.add(new T.Mesh(chest,plate));
    const sash=new T.PlaneGeometry(1,1,16,8);
    for(let i=0;i<sash.attributes.position.count;i++){
      const s=sash.attributes.position.getX(i)*2,v=.5-sash.attributes.position.getY(i);
      sash.attributes.position.setXYZ(i,s*(.277+.027*v),.09-v*(1.02-.27*Math.abs(s)),.665-.02*s*s);
    }
    sash.computeVertexNormals();
    body.add(embroider(sash));
  }
  return {portrait,cuirass,embroider};
}
