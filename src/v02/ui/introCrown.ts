import * as T from 'three';

// Each section is a solid, bevelled piece of the circlet. The same five
// sections can separate without changing the mesh during the shot.
const tau=Math.PI*2;
const ease=(x:number)=>T.MathUtils.smoothstep(x,0,1);

export function createCrown(canvas:HTMLCanvasElement){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(35,1,.1,40);
  const root=new T.Group();
  scene.add(root);
  const time={value:0};
  // Moving warm softboxes and cold horizon reflected across the facets.
  const material=new T.ShaderMaterial({
    uniforms:{time},vertexColors:true,
    vertexShader:`
      varying vec3 N,V,dye,pos;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        N=normalMatrix*normal; V=-p.xyz; pos=position; dye=color;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 N,V,dye,pos;
      uniform float time;
      float lobe(vec3 a, vec3 b,float power){return pow(max(0.,dot(a,normalize(b))),power);}
      void main(){
        vec3 n=normalize(N),v=normalize(V),r=reflect(-v,n);
        float rim=pow(1.-max(0.,dot(v,n)),3.);
        float sun=lobe(r,vec3(sin(time*1.8),.24,.75),34.);
        float key=lobe(n,vec3(-.6,.8,.35),1.);
        float y=r.y+.18*sin(r.x*4.+time);
        float stripe=(1.-smoothstep(.0,.09,abs(y-.21)))+.6*(1.-smoothstep(.0,.05,abs(y+.45)));
        float grain=fract(sin(dot(floor(pos*420.),vec3(41.3,29.1,91.7)))*2851.);
        vec3 c=dye*(.24+.62*key+.11*grain+1.28*stripe+.44*smoothstep(.15,.7,y));
        c+=vec3(1.,.8,.45)*(sun*1.3+rim*.74+stripe*.15);
        c+=vec3(.36,.75,1.)*lobe(r,vec3(.91,.35,-.12),9.);
        if(dye.b>dye.r) c+=vec3(.03,.55,.68)*(.45+.45*sin(time*3.+pos.y*8.)+.9*rim);
        gl_FragColor=vec4(c,1.);
      }`
  });
  const gold=[.96,.62,.22], amber=[.62,.28,.065],dark=[.18,.085,.038],gem=[.04,.56,.79];
  const shapes:T.BufferGeometry[]=[];
  function shape(g:T.BufferGeometry,color:number[]){
    const c=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<c.length;i+=3)c.set(color,i);
    g.setAttribute('color',new T.BufferAttribute(c,3));
    shapes.push(g);
    return g;
  }
  const angle=tau/5;
  function plate(points:number[][],r:number,b:number,color:number[]){
    const g=new T.ExtrudeGeometry(new T.Shape(points.map(([x,y])=>new T.Vector2(x,y))),
      {depth:.045,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:3});
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),radius=p.getZ(i)+r;
      p.setXYZ(i,radius*Math.sin(a),p.getY(i),radius*Math.cos(a));
    }
    g.computeVertexNormals();
    return shape(g,color);
  }
  // Subdivide straight bands so that the front faces follow the arc too.
  function band(y:number,h:number,r:number,color:number[]){
    const g=new T.BoxGeometry(angle-.018,h,.055,36,1,1).toNonIndexed();
    const p=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),radius=r+.02+p.getZ(i);
      const c=Math.cos(a),s=Math.sin(a);
      p.setXYZ(i,radius*s,p.getY(i)+y+h/2,radius*c);
      n.setXYZ(i,n.getX(i)*c+n.getZ(i)*s,n.getY(i),n.getZ(i)*c-n.getX(i)*s);
    }
    shape(g,color);
  }
  band(-.46,.38,.98,amber);
  band(-.405,.24,1.02,dark);
  for(const y of [-.49,-.42,-.175,-.105])band(y,.032,1.055,gold);
  const leaf=[[0,.86],[.14,.45],[.09,.41],[.21,.08],[.37,.22],[.44,.5],[.52,.3],[.48,.26],[.59,-.08],[0,-.2]];
  plate([...leaf,...leaf.slice(1,-1).reverse().map(([x,y])=>[-x,y])],1,.023,gold);
  for(const s of [-1,1]){
    plate([[0,.75],[.101*s,.45],[.05*s,.41],[.19*s,.04],[0,.16]],1.05,.006,amber);
    plate([[s*.44,.41],[s*.54,-.07],[s*.24,-.06],[s*.405,.19]],1.052,.008,dark);
    plate([[s*.44,.325],[s*.48,-.03],[s*.32,-.03]],1.108,.004,gold);
    for(let i=1;i<6;i++){
      const a=s*(.115+i*.088),y=-.284;
      plate([[a-.039,y],[a,y+.071],[a+.039,y],[a,y-.071]],1.048,.005,gold);
    }
  }
  for(const [r,w,h,color] of [[1.085,.19,.34,amber],[1.14,.158,.29,gold],[1.195,.122,.234,dark]] as const)
    plate([[0,h],[w,0],[0,-h],[-w,0]],r,.012,color);
  shape(new T.OctahedronGeometry(1).scale(.132,.252,.13).translate(0,0,1.25),gem);
  // One draw per shard, shared geometry and shader.
  const merged=new T.BufferGeometry();
  for(const name of ['position','normal','color']){
    const values=shapes.flatMap(g=>Array.from(g.attributes[name].array));
    merged.setAttribute(name,new T.Float32BufferAttribute(values,3));
  }
  const parts=Array.from({length:5},(_,i)=>{
    const piece=new T.Mesh(merged,material);
    root.add(piece);
    return {piece,a:angle*i};
  });
  camera.position.z=5;
  return {
    draw(t:number){
      const size=Math.min(900,Math.ceil(canvas.clientWidth*Math.min(devicePixelRatio,1.5)));
      if(size && size!==canvas.width)renderer.setSize(size,size,false);
      time.value=t;
      const gather=1-ease(t/1.7),burst=Math.max(0,t-3.27)**2*5;
      root.rotation.set(.15+.28*Math.sin(t*1.42),-1.55*(1-ease(t/3.8))+.16,-.16*Math.cos(t*1.5));
      root.position.y=-.07+.05*Math.sin(t*2);
      root.scale.setScalar(1.04+.13*gather+.09*ease((t-2.4)/.85));
      parts.forEach(({piece,a},i)=>{
        const d=gather*(1.4+i*.2)+burst;
        piece.position.set(Math.sin(a)*d,Math.cos(a*2)*d*.7,Math.cos(a)*d*.57);
        piece.rotation.set(gather*Math.cos(a)+burst*.4,a+gather*.85+burst*.35,Math.sin(a)*(gather+burst));
      });
      renderer.render(scene,camera);
    },
    dispose(){ merged.dispose(); material.dispose(); renderer.dispose(); renderer.forceContextLoss(); }
  };
}
