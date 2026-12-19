import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { varrModel } from './varrModel';

// Render a pose once per form. A busy board should not keep eight WebGL contexts running.
const poses = new Map<string, Promise<string>>();
let renderer: T.WebGLRenderer | undefined;
const base = new URL('assets/champions/', new URL(import.meta.env.VITE_ARENA_URL ||
  (import.meta.env.DEV ? location.protocol + '//' + location.hostname + ':3240/' : '/'), location.href));

export function miniature(id:string, star:number) {
  const key = id + '/' + star;
  const cached = poses.get(key);
  if (cached) return cached;
  if (poses.size >= 24) poses.delete(poses.keys().next().value!);
  const result = makePose(id, star).catch(error => {
    poses.delete(key);
    throw error;
  });
  poses.set(key, result);
  return result;
}

async function makePose(id:string, star:number) {
  if (!renderer) {
    renderer = new T.WebGLRenderer({alpha:true, antialias:true});
    renderer.setSize(320,360,false);
  }
  const scene = new T.Scene();
  let figure: T.Object3D;
  if (id === 'varr' && star === 1) {
    const { root, arm, guard, head, cloak } = varrModel();
    arm.rotation.set(-.15,0,-.19);
    guard.rotation.set(-.22,0,.13);
    head.rotation.y=.35;
    cloak.rotation.x=.16;
    figure=root;
  } else {
    const gltf = await new GLTFLoader().loadAsync(new URL(id+'/star_'+star+'/model.glb',base).href);
    figure = gltf.scene;
    const idle = gltf.animations.find(a=>a.name==='idle');
    if (idle) {
      const mixer = new T.AnimationMixer(figure);
      mixer.clipAction(idle).play();
      mixer.update(.36);
    }
  }
  try {
    figure.rotation.y=-.24;
    scene.add(figure, new T.HemisphereLight(0xfffaff,0x928ba8,1.65));
    const key=new T.DirectionalLight(0xffe2b7,2.35), rim=new T.DirectionalLight(0x78caff,3.5);
    key.position.set(3,4,4);
    rim.position.set(-3,2,-2);
    scene.add(key,rim);
    const bounds=new T.Box3().setFromObject(figure,true);
    const center=bounds.getCenter(new T.Vector3()), size=bounds.getSize(new T.Vector3());
    const h=Math.max(size.y,size.x*9/8)*.52;
    if(!Number.isFinite(h) || h<=0 || renderer.getContext().isContextLost()) throw Error('No miniature');
    const camera=new T.OrthographicCamera(-h*8/9,h*8/9,h,-h,.01,20*h);
    camera.position.copy(center).add(new T.Vector3(0,h*.42,h*6));
    camera.lookAt(center);
    renderer.render(scene,camera);
    return renderer.domElement.toDataURL();
  } finally {
    figure.traverse(node=>{
      if (!(node instanceof T.Mesh)) return;
      node.geometry.dispose();
      if (node instanceof T.SkinnedMesh) node.skeleton.dispose();
      for(const mat of [node.material].flat()) {
        mat.map?.dispose();
        mat.dispose();
      }
    });
  }
}
