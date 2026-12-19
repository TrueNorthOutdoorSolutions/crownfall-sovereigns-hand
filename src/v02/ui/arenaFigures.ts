import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Model assets stay on the paired host even if the game switcher points to another preview.
const base = new URL('assets/champions/', new URL(import.meta.env.VITE_ARENA_ASSETS_URL ||
  (import.meta.env.DEV ? location.protocol + '//' + location.hostname + ':3240/' : '/'), location.href));

export function loadFigure(id:string, star:number) {
  return new GLTFLoader().loadAsync(new URL(id+'/star_'+star+'/model.glb',base).href);
}

export function disposeFigure(figure:T.Object3D) {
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
