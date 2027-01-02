import * as T from 'three';
type Point=[number,number,number];
export function figureParts(gold:number,steel=0x9daec7){
  function group(parent:T.Group,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  const materials=new Map<number,T.MeshStandardMaterial>();
  function part(parent:T.Group,shape:T.BufferGeometry,c:number,at:Point){
    const metal=c===gold||c===steel;
    if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({
      color:c,metalness:metal?.56:.06,roughness:metal?.31:.81
    }));
    const m=new T.Mesh(shape,materials.get(c));
    parent.add(m);m.position.set(...at);return m;
  }
  function oval(p:T.Group,c:number,at:Point,x:number,y=x,z=x){
    return part(p,new T.SphereGeometry(1,24,16).scale(x,y,z),c,at);
  }
  function band(p:T.Group,c:number,y:number,r:number,h:number,b=r){
    return part(p,new T.CylinderGeometry(r,b,h,24),c,[0,y,0]);
  }
  function edge(p:T.Group,c:number,path:Point[],r=.017){
    const curve=new T.CatmullRomCurve3(path.map(v=>new T.Vector3(...v)));
    return part(p,new T.TubeGeometry(curve,24,r,7,false),c,[0,0,0]);
  }
  return {group,part,oval,band,edge};
}

// The bottom two tiles contain the tunic and cloak.
export function drapery(map:T.Texture){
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
  return cloth;
}
