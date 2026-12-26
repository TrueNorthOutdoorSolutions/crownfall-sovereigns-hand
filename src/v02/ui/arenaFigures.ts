import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

import {modelUrl} from './modelSource';

export function loadFigure(id:string, star:number, portrait=false) {
  return new GLTFLoader().loadAsync(modelUrl(id,star,portrait));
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
