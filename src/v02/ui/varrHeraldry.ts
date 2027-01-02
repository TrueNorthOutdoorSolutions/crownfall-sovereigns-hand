import * as T from 'three';

type Point=[number,number,number];

// The upper 547 rows contain the lion and plain steel. Below them are
// the crown tabard and full-width velvet cape. Keep UVs off the seams.
export function heraldry(map:T.Texture){
  const silk=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.89});
  const steel=new T.MeshStandardMaterial({map,roughness:.56,metalness:.29,side:T.DoubleSide});
  function velvet(g:T.BufferGeometry,crown=false){
    const tex=g.attributes.uv;
    for(let i=0;i<tex.count;i++)tex.setXY(i,(crown?.007:.507)+.486*tex.getX(i),.007+.548*tex.getY(i));
    return new T.Mesh(g,silk);
  }
  // Sample warm metal coverage once, so the raised device casts highlights
  // from either side without changing the blue steel under it.
  const side=160,canvas=document.createElement('canvas');
  canvas.width=canvas.height=side;
  const ctx=canvas.getContext('2d')!;
  ctx.drawImage(map.image,0,0,627,547,0,0,side,side);
  const data=ctx.getImageData(0,0,side,side).data;
  function lion(parent:T.Group,shape:(x:number,v:number)=>Point,depth:number,steps=80){
    const g=new T.PlaneGeometry(1,1,steps,steps);
    const {position,uv}=g.attributes;
    for(let i=0;i<position.count;i++){
      const u=uv.getX(i),v=1-uv.getY(i);
      const [x,y,z]=shape(u*2-1,v);
      const at=4*(Math.round(v*(side-1))*side+Math.round(u*(side-1)));
      const relief=T.MathUtils.smoothstep(data[at]-data[at+2],0,50);
      position.setXYZ(i,x,y,z+depth*relief*(.6+.4*data[at]/255));
      uv.setXY(i,.005+.49*u,.995-.427*v);
    }
    g.computeVertexNormals();
    parent.add(new T.Mesh(g,steel));
  }
  function cuirass(body:T.Group,trim:(node:T.Group,c:number,path:Point[],radius:number)=>void,gold:number){
    const surface=(x:number,v:number):Point=>[
      x*(.786-.209*v),
      1.631-1.032*v-.103*x*x*(1-v)+.178*Math.abs(x)*v,
      .677-.076*v-.261*x*x+.044*Math.sin(v*Math.PI)
    ];
    lion(body,surface,.031,96);
    for(const s of [-1,1]){
      const line=Array.from({length:13},(_,i)=>i/12);
      trim(body,gold,line.map(t=>surface(t*s,0)),.017);
      trim(body,gold,line.map(t=>surface(s,t)),.018);
      trim(body,gold,line.map(t=>surface(t*s,1)),.016);
    }
    const sash=new T.PlaneGeometry(1,1,24,24);
    const p=sash.attributes.position;
    for(let i=0;i<p.count;i++){
      const s=p.getX(i)*2,v=.5-p.getY(i);
      p.setXYZ(i,s*(.278+.023*v),.09-v*(1.028-.278*Math.abs(s)),.671+.024*Math.cos(s*6));
    }
    sash.computeVertexNormals();
    body.add(velvet(sash,true));
  }
  return {velvet,lion,cuirass};
}
