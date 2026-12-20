import type {CourtId} from './courtRoster';
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// All four materials share one atlas. Keep a small inset at the tile edges.
export function regalia(map:T.Texture,id:CourtId='varr') {
  const general=id==='varr', dawn=id==='solara', queen=id==='aurelia', scout=id==='kael', medic=id==='elara', seren=id==='seren';
  const faceTile=scout || id==='rowan' ? 1 : 0;
  function hairUV(g:T.BufferGeometry,i:number,u:number,v:number){
    if(general || medic || seren) uv(g,i,1,u,v);
    else uv(g,i,faceTile+2,u,v);
  }
  const silk=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.89});
  const plate=new T.MeshStandardMaterial({map,roughness:.4,metalness:.35,side:T.DoubleSide});
  const locks=new T.MeshStandardMaterial({map,roughness:.61,side:T.DoubleSide});
  const skin=new T.MeshStandardMaterial({
    map,roughness:.84,vertexColors:true,emissiveMap:map,emissive:0xffe1cf,
    emissiveIntensity:dawn ? .29 : general ? .085 : .177
  });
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
  function portrait(head:T.Group,star=1){
    const face=new T.PlaneGeometry(1,1,88,76);
    const pos=face.attributes.position;
    const colors=new Float32Array(pos.count*3);
    // Each row is height fraction, half-width, face depth, nape depth.
    // The mystic has a rounder forehead and a short, soft chin. The ranger
    // carries more width through the mandible and a deeper brow.
    const sections=seren ? [
      [0,.161,.204,-.289],[.125,.343,.387,-.417],[.251,.378,.423,-.43],
      [.38,.382,.407,-.406],[.522,.394,.421,-.366],[.634,.368,.423,-.307],
      [.751,.311,.415,-.221],[.834,.251,.393,-.113],[.904,.171,.38,.01],
      [.956,.128,.351,.106],[1,.072,.242,.144]
    ] : medic ? [
      [0,.16,.20,-.26],[.13,.308,.375,-.38],[.258,.362,.407,-.412],
      [.38,.367,.39,-.392],[.505,.379,.404,-.366],[.627,.352,.418,-.3],
      [.737,.312,.409,-.218],[.831,.259,.394,-.119],[.894,.198,.39,.005],
      [.956,.131,.379,.099],[1,.084,.261,.134]
    ] : queen ? [
      [0,.15,.22,-.25],[.12,.32,.379,-.39],[.25,.36,.414,-.415],
      [.38,.357,.39,-.397],[.495,.371,.419,-.35],[.62,.339,.408,-.296],
      [.75,.307,.411,-.21],[.82,.267,.404,-.122],[.91,.191,.412,.018],
      [.954,.14,.389,.103],[1,.089,.25,.156]
    ] : scout ? [
      [0,.18,.21,-.24],[.145,.345,.383,-.41],[.274,.375,.413,-.4],
      [.36,.371,.39,-.391],[.48,.379,.416,-.351],[.61,.342,.395,-.321],
      [.768,.327,.419,-.22],[.824,.287,.408,-.116],[.896,.221,.42,-.048],
      [.947,.17,.389,.04],[1,.106,.258,.141]
    ] : dawn ? [
      [0,.16,.21,-.26],[.1,.304,.371,-.396],[.24,.353,.411,-.415],
      [.384,.361,.399,-.399],[.49,.369,.41,-.364],[.61,.352,.404,-.299],
      [.72,.309,.412,-.235],[.81,.264,.398,-.126],[.89,.208,.41,-.008],
      [.953,.149,.41,.09],[.98,.112,.386,.137],[1,.085,.32,.184]
    ] : !general ? [
      [0,.139,.205,-.225],[.108,.307,.363,-.384],[.235,.373,.409,-.408],
      [.36,.372,.385,-.394],[.482,.387,.409,-.36],[.625,.354,.399,-.321],
      [.745,.348,.413,-.232],[.812,.323,.402,-.134],[.89,.265,.413,-.06],
      [.925,.238,.409,.004],[.949,.212,.389,.043],[.97,.171,.344,.081],[1,.125,.247,.124]
    ] : [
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
      const sockets=dawn || seren ?
        .012*feature(.178,.297,.145,.05)-.019*feature(.178,.389,.106,.053)+.018*feature(.18,.393,.068,.027)
        : .032*feature(.164,.34,.12,.046)-.017*feature(.165,.397,.097,.049);
      const cheeks=dawn || seren ? .036*feature(.195,.535,.134,.103)
        : general ? .044*feature(.225,.49,.109,.072) : .047*feature(.224,.48,.09,.079)-.018*feature(.246,.654,.078,.101);
      const nose=seren ? .032*feature(0,.494,.042,.095)+.05*feature(0,.593,.05,.038)+.017*feature(.049,.611,.028,.02)
        : medic ?
        .053*feature(0,.49,.045,.123)+.057*feature(0,.585,.061,.043)+.024*feature(.055,.605,.034,.031)
        : queen ?
        .062*feature(0,.478,.04,.142)+.062*feature(0,.579,.055,.045)+.025*feature(.051,.608,.031,.024)
        : scout ? .077*feature(0,.487,.045,.158)+.059*feature(0,.589,.065,.044)+.033*feature(.058,.6,.031,.026)
        : dawn ?
        .042*feature(0,.516,.043,.103)+.058*feature(0,.602,.059,.049)+.024*feature(.058,.623,.032,.026)
        : !general ? .085*feature(0,.472,.059,.149)+.067*feature(0,.582,.072,.052)+.037*feature(.062,.592,.035,.03)
        : .074*feature(0,.468,.056,.133)+.056*feature(0,.545,.076,.068)
        +.055*feature(.067,.579,.034,.029);
      const lips=medic || seren ? .019*feature(.03,.719,.109,.021)+.024*feature(0,.76,.121,.029) : queen ? .026*feature(.034,.708,.089,.022)+.031*feature(0,.749,.086,.023) : dawn ?
        .024*feature(.035,.716,.092,.021)+.029*feature(0,.766,.105,.024)-.011*feature(0,.817,.118,.025)
        : .021*feature(0,.708,.127,.035)+.016*feature(0,.759,.113,.025)-.013*feature(0,.806,.126,.027);
      const z=(front+back)/2+(front-back)/2*c + Math.max(0,c)*(sockets+cheeks+nose+lips);
      const y=.754-.97*v+(general ? .094 : .043)*(1-c)*T.MathUtils.smoothstep(v,.65,1)
        +(general ? 0 : .037*T.MathUtils.smoothstep(v,.93,1));
      const beard=general ? T.MathUtils.smoothstep(v+.155*(x/.34)**2,.768,.853) : 0;
      const eye=feature(medic ? .178 : dawn ? .182 : .163,dawn ? .399 : general ? .396 : .372,.078,.032);
      const tone=(1-.46*beard)*(1+(seren ? .32 : medic ? .53 : dawn ? .63 : 1.59)*eye);
      colors.set([tone,tone,tone],3*i);
      pos.setXYZ(i,x,y,z);
      // Register pupils and nose to the painted face before wrapping at temples.
      const u=seren ? .5+1.401*x+.058*Math.sign(a)*(1-c) : medic ? .5+1.335*x+.071*Math.sign(a)*(1-c) : (queen ? .508 : scout ? .514 : dawn ? .518 : general ? .54 : .511)+(general ? .86 : .946)*x+.07*Math.sign(a)*(1-c);
      // Elara's painted pupils and lips sit at 32% and 80% of the face tile.
      const mapped=v<.38?v*.831:v<.74?.316+(v-.38)*1.353:.803+(v-.74)*1.13;
      uv(face,i,faceTile,u,seren ? Math.min(.978,mapped+.025*(1-v)) : medic ? Math.min(.972,mapped) : general ? .008+v*.975 : Math.min(.92,v*.975-.013));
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
      const segments=general ? 15 : 28, sides=general ? 6 : 8;
      const g=new T.TubeGeometry(curve,segments,1,sides,false);
      const point=new T.Vector3();
      for(let j=0;j<=segments;j++){
        const t=j/segments;
        curve.getPointAt(t,point);
        const r=width*(.73+.25*Math.sin(t*7))*(1-t**3)+.001;
        for(let n=0;n<=sides;n++){
          const a=n*2*Math.PI/sides+t*2.1;
          const p=point.clone().addScaledVector(g.normals[j],r*Math.cos(a))
            .addScaledVector(g.binormals[j],r*.68*Math.sin(a));
          const id=j*(sides+1)+n;
          g.attributes.position.setXYZ(id,p.x,p.y,p.z);
          hairUV(g,id,(index*17%71)/100+.28*n/sides,t);
        }
      }
      g.computeVertexNormals();
      hair.push(g);
    }
    if(seren){
      for(let i=-17;i<=17;i++){
        const x=i*.022,h=.883-1.23*x*x+.026*Math.sin(11*i);
        lock([[x*.6,.743,.314],[x,h,.184],[x,h-.036,-.245],[x,.394,-.504],
          [x+.071,.035,-.568],[x-.053,-.181,-.475]],.081,i+17);
        const d=.059*Math.sin(18*i);
        lock([[x*.55,.841,.142],[x,.806-x*x,.315],[x+.037,.67,.445-x*x],
          [x+.013+d,.562+d,.47-x*x],[x-.059,.493+d*.58,.45-x*x]],.048,i+17);
      }
      for(const s of [-1,1])for(let i=0;i<35;i++){
        const k=i/34,z=.305-.633*k,d=.05*Math.cos(i*17+s);
        lock([[.022,.738,z],[s*.276,.793+d,z+.032],[s*.407,.596+d,z],
          [s*.431,.414,z-.066],[s*(.397+d),.203,z-.091],
          [s*.464,.076+d,z-.163],[s*.501,-.061+d,z-.082],
          [s*.398,-.157,z-.096],[s*.455,-.269+d,z-.19]],.055+d*.296,i);
        if(star>1 && i>8)lock([[s*.253,.412,z-.23],[s*.37,.056,z-.258],
          [s*(.532+d),-.192,z-.416],[s*.417,-.455,z-.529],
          [s*(.676+d),-.702,z-.729],[s*.768,-.629+d,z-.937]],.062,i);
      }
    }else if(medic){
      for(let i=-16;i<=16;i++){
        const x=i*.023,d=.042*Math.sin(13*i);
        lock([[x*.67,.661,.334],[x,.85-1.32*x*x+d,.219],[x,.861-x*x,-.145],
          [x*.82,.586,-.425],[.08+x*.33,.415,-.57]],.067,i+16);
      }
      for(const s of [-1,1])for(let i=0;i<27;i++){
        const k=i/26,d=.047*Math.sin(17*i+s);
        lock([[.079,.673,.321-k*.389],[s*.186,.822+d-k*.27,.327-.41*k],
          [s*.36,.644+d-.211*k,.196-.368*k],[s*.395,.545-.317*k,-.13],
          [s*.24,.429+d,-.39],[.082,.483,-.512]],.063,i);
        if(i<8)lock([[s*.221,.702,.298],[s*.326,.575+d,.243],[s*.361,.396,.179],
          [s*(.389+d),.254,.197],[s*.353,.115,.201],[s*.397,.012+d,.173]],.012,i);
        if(star===3)lock([[s*.266,.48,-.28],[s*.43,.182,-.363+d],
          [s*(.513+d),-.101,-.454],[s*.408,-.325+d,-.489],
          [s*(.689+d),-.54,-.627+k*.31],[s*.814,-.46+d,-.635]],.047,i);
      }
      for(const s of [-1,1])for(let i=0;i<9;i++){
        const d=.041*Math.sin(3*i+s);
        lock([[.078,.72,.326],[s*.124,.764+d,.381],[s*.305,.634+d,.334],
          [s*.397,.482,.149],[s*.358,.353+d,.183],[s*.392,.203,.173],
          [s*.355,.092,.208]],.016,i);
      }
      for(const s of [-1,1])for(let i=0;i<12;i++){
        const k=i/11;
        lock([[s*.233,.687,.202],[s*.381,.476-.115*k,.111],
          [s*.396,.37-.257*k,-.042],[s*.349,.34-.247*k,-.284],
          [s*.178,.429-.079*k,-.536]],.043,i);
      }
      // Coil the bun around an axis facing the back of the head.
      for(let i=0;i<18;i++){
        const a=i*Math.PI/9;
        const path=Array.from({length:10},(_,j)=>{
          const t=j/9,r=.092+.169*Math.sin(t*Math.PI);
          return [.118+r*Math.cos(a+3*t),.421+r*Math.sin(a+3*t),-.354-.346*t];
        });
        lock(path,.073,i);
      }
    }else if(queen || scout){
      // Aurelia's hair sweeps back in long waves. Kael wears a short windswept fringe.
      for(let i=-16;i<=16;i++){
        const x=i*.023,b=.053*Math.cos(i*21),h=.86-1.37*x*x+b;
        lock([[x,.63,.285],[x+b,h,.19],[x-b,h+.024,-.124],[x,.52,-.45+x*x],
          [x+b,.23,-.53],[x-b,queen?-.54:-.03,-.49+b]],.077,i+16);
      }
      for(const s of [-1,1])for(let i=0;i<35;i++){
        const d=.073*Math.sin(i*29+s),k=i/34,z=.354-.71*k;
        if(queen){
          lock([[-.067,.69,z],[s*.189,.844+d-.19*k,z+.035],
            [s*.38,.634+d,z+.014],[s*(.438+d),.423,z-.145],
            [s*.393,.238+d,z-.18],[s*(.517+d),.075,z-.234],
            [s*.468,-.173+d,z-.346],[s*(.638+d),-.312,z-.431],
            [s*.55,-.519+d,z-.51],[s*(.729+d),-.661+d,z-.617]],.059+d*.21,i);
        }else{
          lock([[.092,.701,z],[s*.175,.831+d,z+.071],
            [s*.333,.697+d,z+.042],[s*(.423+d),.51+d,z-.103],
            [s*(.371+.44*d),.308+d,z-.186],[s*(.397+.57*d),.124+d,z-.303]],.063+d*.31,i);
        }
      }
      for(let i=0;i<24;i++){
        const k=i/23,d=.049*Math.cos(i*15);
        if(scout){
          const x=k*.67-.335;
          lock([[x+.052,.746,.208],[x+.105,.84+d,.326],[x,.729+d,.439],
            [x-.09,.598+d,.428],[x-.053,.542+d+.18*Math.abs(x),.428-x*x]],.033+.014*Math.sin(i),i);
        }else{
          const s=i%2?1:-1;
          lock([[-.051,.743,.349],[s*.117,.841+d,.376],[s*.282,.716+d,.346],
            [s*.345,.548+d,.29],[s*(.395+d),.366,.175],[s*.35,.185+d,.207],
            [s*.446,.049,.234],[s*(.444+d),-.129,.147]],.013+.012*k,i);
        }
      }
    }else if(general){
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
    } else {
      // Long swept waves on Solara, short uneven curls and an off-centre
      // fringe on Rowan. The silhouette is independent of the face texture.
      for(let i=-15;i<=15;i++){
        const t=i/15,x=t*.366,h=.87-.26*t*t+.036*Math.sin(i*17);
        lock([[x*.79,h-.139,.29],[x,h,.118],[x+.018,h-.04,-.21],
          [x*.98,.49,-.477+x*x],[x,.14,-.559],[x+.087,-.35,-.531]],.081,i+15);
      }
      for(const s of [-1,1]) for(let i=0;i<31;i++){
        const k=i/30,w=Math.sin(i*41+s),d=.059*w,z=.334-.658*k;
        if(dawn){
          lock([[s*.012,.76,z],[s*.177,.842-.086*k+d*.31,z+.031],
            [s*.385,.638+d,z],[s*.435,.347+d,z-.106],[s*(.418+d),.088,z-.19],
            [s*.483,-.204,z-.35],[s*(.667+d),-.548,z-.496],
            [s*.594,-.904+d,z-.57],[s*(.723+d),-1.27+d,z-.72],
            [s*.772,-1.49+.19*w,z-.896]],.071+d*.32,i);
        }else{
          lock([[.095,.709,z],[s*.157+.021,.838+d,z+.046],
            [s*(.338+d),.775+d,z+.026],[s*.433,.516+d,z-.075],
            [s*(.386+d),.316+d,z-.172],[s*.506,.096+d,z-.286],
            [s*.416,-.129+d,z-.425],[s*(.56+d),-.23+.15*w,z-.512]],.057+d*.32,i);
        }
      }
      if(dawn){
        for(const s of [-1,1]) for(let i=0;i<7;i++){
          const t=i*.012;
          lock([[0,.721,.34],[s*.196,.778+t,.379],[s*.328,.596+t,.32],
            [s*.384,.398,.238+t],[s*(.349+t),.207,.209],[s*.425,.028,.253],
            [s*.482,-.164,.142],[s*.539,-.283,.212]],.018,i);
        }
      }else{
        for(const s of [-1,1]) for(let i=0;i<9;i++){
          const d=.036*Math.sin(i*17+s), z=.292-i*.017;
          lock([[s*.289,.721,z],[s*(.369+d),.512,z],[s*.34,.311+d,z-.069],
            [s*(.394+d),.208,z-.114],[s*.351,.104+d,z-.097],
            [s*.39,.009+d,z-.147],[s*.46,-.012+d,z-.235]],.016+i*.001,i);
        }
        for(let i=0;i<13;i++){
          const t=i/12;
          lock([[.16,.7,.297],[.04,.836,.412-t*.083],[-.165,.742+t*.076,.407],
            [-.248,.534+t*.105,.351],[-.164-.19*t,.449+.091*t,.387]],.022,i);
        }
        lock([[.217,.761,.302],[.117,.789,.398],[.094,.609,.426],[.143,.512,.412]],.026,8);
      }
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
