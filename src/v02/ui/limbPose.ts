import * as T from 'three';
const up=new T.Vector3(0,1,0);
// Solve two equal-length links in the plane defined by a preferred bend.
function link(node:T.Group,start:T.Vector3,end:T.Vector3){
  const d=end.clone().sub(start);
  node.position.copy(start);
  node.scale.y=d.length();
  node.quaternion.setFromUnitVectors(up,d.normalize());
}
export function bend(first:T.Group,second:T.Group,a:T.Vector3,b:T.Vector3,pole:T.Vector3,length:number){
  const axis=b.clone().sub(a).normalize();
  pole.addScaledVector(axis,-axis.dot(pole)).normalize();
  const joint=a.clone().lerp(b,.5).addScaledVector(pole,Math.sqrt(Math.max(0,length**2-a.distanceToSquared(b)/4)));
  link(first,a,joint);link(second,joint,b);
}
