import * as T from "three";
import { depot, objective, structures, terminal, type Mission } from "./mission";

const color = (value: string) => new T.MeshStandardMaterial({ color: value, roughness: .88 });
const glow = (value: string) => new T.MeshBasicMaterial({ color: value });

export function createHarborScene(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.4;
  const scene = new T.Scene();
  scene.background = new T.Color("#a98f9d");
  scene.fog = new T.FogExp2("#a98f9d", .010);
  const camera = new T.PerspectiveCamera(54, 1, .1, 260);
  scene.add(new T.HemisphereLight("#e3e3ff", "#91756d", 2.25));
  const sun = new T.DirectionalLight("#ffd6aa", 2.6);
  sun.position.set(-38, 36, 24); scene.add(sun);
  const cool = new T.DirectionalLight("#7dd1ea", .8);
  cool.position.set(45, 10, -20); scene.add(cool);

  const palette = {
    land: color("#6a8380"), curb: color("#b9b9a2"), asphalt: color("#344859"), lane: color("#e8bf79"),
    deep: color("#285a79"), wave: glow("#6290a3"), roof: color("#243747"), window: color("#668da8"),
    warm: glow("#f8ce81"), metal: color("#476374"), steel: color("#8095a3"), pier: color("#a58565"),
    leaf: color("#658661"), trunk: color("#604f43"), shadow: new T.MeshBasicMaterial({ color: "#182b35", transparent: true, opacity: .21, depthWrite: false }),
    gold: glow("#ffd56b"), orange: color("#e6804e"), skin: color("#c88e6b"), trousers: color("#21364f"),
    tyre: color("#222936"), glass: color("#608899"), van: color("#edca81"), white: color("#e1e9dd"),
  };
  const boxGeo = new T.BoxGeometry(1,1,1), sphere = new T.IcosahedronGeometry(1,1), round = new T.CylinderGeometry(1,1,1,12), flat = new T.CircleGeometry(1,24);
  function mesh(g:T.BufferGeometry,m:T.Material,parent:T.Object3D,x:number,y:number,z:number,sx:number,sy:number,sz:number) {
    const o=new T.Mesh(g,m); o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o;
  }
  const box=(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>mesh(boxGeo,m,p,x,y,z,w,h,d);
  function shade(x:number,z:number,rx:number,rz:number,parent:T.Object3D = scene) {
    const s=mesh(flat,palette.shadow,parent,x,.05,z,rx,rz,1);s.rotation.x=-Math.PI/2;return s;
  }
  box(scene,palette.deep,60,-.94,40,330,.7,270);
  for(let i=0;i<78;i++) {
    const x=(i*17.27)%190-33,z=i%2 ? 80+((i*3.1)%36) : -4-((i*2.7)%28);
    box(scene,palette.wave,x,-.56,z,1.3+(i%6)*.52,.012,.08);
  }
  box(scene,palette.curb,60,-.31,40,115, .62,70);
  box(scene,palette.land,60,-.04,40,113,.12,68);
  for(const [x,z,w,d] of [[60,39,113,12.4],[90.2,40,12.5,67],[18.2,40,7,67],[60,69,111,7.6]]) box(scene,palette.asphalt,x,.036,z,w,.036,d);
  for(let x=5;x<116;x+=4.2) if(x<82||x>99) box(scene,palette.lane,x,.066,39,2.4,.02,.15);
  for(let z=8;z<72;z+=4.2) if(z<31||z>47) box(scene,palette.lane,90,.067,z,.15,.02,2.4);
  for(let z=43;z<45;z+=.51) for(let j=0;j<7;j++) box(scene,palette.white,83.5+j*.58,.07,z,.27,.012,.26);
  for(const [x,z] of [[12,29],[27,30],[48,30],[54,48],[80,31],[81,49],[98,49],[115,31],[11,61],[51,62],[76,63],[107,65]]) {
    shade(x+.3,z+.15,.9,.65);
    mesh(round,palette.metal,scene,x,1.5,z,.09,3,.09);
    box(scene,palette.metal,x,.13,z,.44,.26,.44);
    box(scene,palette.warm,x+.22,3.04,z,.59,.19,.33);
    box(scene,palette.roof,x+.22,3.2,z,.65,.14,.4);
  }
  const solids:T.Box3[]=[];
  structures.forEach((b,i)=>{
    const x=(b.x+b.w/2)/10,z=(b.y+b.h/2)/10,w=b.w/10,d=b.h/10,h=[5.7,7.3,9.5,6.2,5.2,7.9][i];
    solids.push(new T.Box3(new T.Vector3(x-w/2-.6,0,z-d/2-.6),new T.Vector3(x+w/2+.6,h+1.25,z+d/2+.6)));
    box(scene,palette.curb,x,.09,z,w+1.3,.14,d+1.3);
    box(scene,color(b.color),x,h/2,z,w,h,d);
    box(scene,palette.roof,x,h+.08,z,w+.45,.45,d+.45);
    box(scene,palette.steel,x-w*.24,h+.44,z-d*.18,w*.22,.38,d*.28);
    for(let n=0;n<Math.floor(w/2.5);n++){
      const wx=x-w/2+1.4+n*2.5;
      for(let y=1.5;y<h-.55;y+=2) {
        box(scene,(i+n)%3===0?palette.warm:palette.window,wx,y,z+d/2+.025,1.2,.92,.07);
        box(scene,palette.window,wx,y,z-d/2-.025,1.2,.92,.07);
      }
    }
    for(let n=0;n<Math.floor(d/2.5);n++){
      const wz=z-d/2+1.4+n*2.5;
      for(let y=1.5;y<h-.55;y+=2) {
        box(scene,palette.window,x+w/2+.025,y,wz,.07,.92,1.14);
        box(scene,(i+n)%3===1?palette.warm:palette.window,x-w/2-.025,y,wz,.07,.92,1.14);
      }
    }
  });
  for (const [x,z] of [[8,18],[21.5,18],[22,25],[49.5,19],[52,22],[55,30],[81,24],[98,24],[11,53],[51,57],[81,56],[98,59],[117,49]]) {
    shade(x,z,1.18,.85);
    mesh(round,palette.trunk,scene,x,1.1,z,.17,2.2,.17);
    mesh(sphere,palette.leaf,scene,x,2.6,z,1.3,1.5,1.12);
  }
  box(scene,palette.pier,90,.02,76.4,22,.48,6.5);
  for(let i=0;i<14;i++) box(scene,palette.metal,80+i*1.52,.28,77,.55,.09,3.4);
  box(scene,palette.white,91,.56,81,12.1,1.2,4.2);
  box(scene,palette.metal,91,1.69,81,10.3,1.08,3.6);
  box(scene,palette.white,91.6,2.38,81,7.8,.33,3.76);
  for(let i=0;i<7;i++) box(scene,palette.warm,87+i*1.26,1.71,79.18,.6,.42,.06);
  box(scene,palette.orange,94,2.8,81,.57,.72,.55);

  function station(x:number,z:number,m:T.Material) {
    box(scene,m,x,.091,z,7,.068,4.8);
    for(const i of [-1,1]) for(const j of [-1,1]) box(scene,palette.steel,x+i*4,.42,z+j*2.6,.24,.84,.24);
  }
  station(depot.x/10,depot.y/10,color("#3c867d"));
  station(terminal.x/10,terminal.y/10,color("#637da5"));

  const person=new T.Group();scene.add(person);
  shade(0,0,.65,.48,person);
  box(person,palette.orange,0,1.37,0,.52,.78,.62);
  box(person,palette.trousers,-.13,1.36,0,.24,.54,.48);
  mesh(sphere,palette.skin,person,.04,1.99,0,.29,.33,.28);
  box(person,palette.gold,.05,2.24,0,.53,.14,.58);
  const limbs=[-.24,.24].map(z=>{
    const leg=new T.Group();leg.position.set(0,.96,z);person.add(leg);
    box(leg,palette.trousers,0,-.32,0,.24,.69,.21);
    box(leg,palette.tyre,.08,-.73,0,.39,.17,.24);
    const arm=new T.Group();arm.position.set(0,1.65,z*1.54);person.add(arm);
    box(arm,palette.orange,0,-.23,0,.21,.49,.19);
    box(arm,palette.skin,0,-.47,0,.17,.17,.17);
    return {leg,arm};
  });
  const van=new T.Group();scene.add(van);
  shade(0,0,2.7,1.6,van);
  box(van,palette.van,-.16,.94,0,4.35,1.26,2.16);
  box(van,palette.van,-.46,1.98,0,3.71,1.15,2.01);
  box(van,palette.glass,1.42,1.96,0,.08,.72,1.77);
  for(const z of [-1.09,1.09]) {
    const side = Math.sign(z);
    box(van,palette.roof,.18,1.22,z,.047,.89,.035);
    box(van,palette.roof,.63,1.5,z,.34,.075,.05);
    box(van,palette.steel,-.88,.84,z,1.96,.102,.041);
    box(van,palette.glass,.78,1.99,side*1.025,1.07,.68,.055);
  }
  for(const z of [-1.025,1.025]) {
    box(van,palette.white,-.9,1.83,z,1.05,.35,.08);
  }
  const wheels:T.Group[]=[];
  for(const x of [-1.47,1.38]) for (const z of [-1.04,1.04]) {
    const pivot=new T.Group();pivot.position.set(x,.49,z);van.add(pivot);wheels.push(pivot);
    const wheel=mesh(round,palette.tyre,pivot,0,0,0,.55,.35,.55);wheel.rotation.x=Math.PI/2;
    const hub=mesh(round,palette.steel,pivot,0,0,Math.sign(z)*.195,.25,.07,.25);hub.rotation.x=Math.PI/2;
    for(let i=0;i<5;i++){
      const r=i*Math.PI*2/5;
      box(pivot,palette.white,Math.cos(r)*.16,Math.sin(r)*.16,Math.sign(z)*.242,.064,.064,.034);
    }
  }
  for(const z of [-.7,.7]) {
    box(van,palette.warm,2.04,.98,z,.08,.28,.46);
    box(van,palette.orange,-2.36,.98,z,.07,.33,.3);
  }

  const beacon=new T.Group();scene.add(beacon);
  const ring=mesh(new T.RingGeometry(2.4,2.68,40),palette.gold,beacon,0,.12,0,1,1,1);ring.rotation.x=-Math.PI/2;
  const diamond=mesh(new T.OctahedronGeometry(.56),palette.gold,beacon,0,5.7,0,1,1.45,1);
  const beamMat=new T.MeshBasicMaterial({color:"#ffd56b",transparent:true,opacity:.19,depthWrite:false});
  mesh(round,beamMat,beacon,0,2.9,0,.17,5.7,.17);
  let cursorX=14,cursorZ=39,lastX=14,lastZ=39,lastTime=0,walk=0,roll=0,gait=0;
  let previous: Mission | null = null;
  let width=0,height=0;
  const aim=new T.Vector3(),desired=new T.Vector3(),delta=new T.Vector3(),impact=new T.Vector3(), ray=new T.Ray();
  function draw(s:Mission,t:number) {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(w>0 && h>0 && (w!==width||h!==height)) {
      width=w;height=h;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
    }
    const fresh=!previous||s.seconds<previous.seconds,dt=fresh?.016:Math.min(.06,(t-lastTime)/1000);
    const x=s.player.x/10,z=s.player.y/10;
    const steps=fresh?0:Math.hypot(x-lastX,z-lastZ);
    if(fresh){cursorX=x;cursorZ=z;roll=0;walk=0;gait=0;}
    cursorX+=(x-cursorX)*(1-Math.exp(-dt*12));cursorZ+=(z-cursorZ)*(1-Math.exp(-dt*12));
    if(s.driving && previous?.driving) roll -= Math.hypot(s.van.x-previous.van.x,s.van.y-previous.van.y)/5.5;
    wheels.forEach(w=>{w.rotation.z=roll;});
    lastTime=t;lastX=x;lastZ=z;
    person.visible=!s.driving;person.position.set(x,0,z);person.rotation.y=-s.direction;
    const walking=!s.driving && !previous?.driving && steps>.008 && s.speed>0;
    if(walking) walk+=steps*5.5;
    gait+=((walking?1:0)-gait)*(1-Math.exp(-dt*17));
    person.position.y=(1-Math.cos(walk*2))*.034*gait;
    const swing=Math.sin(walk)*.66*gait;
    limbs.forEach(({leg,arm},i)=>{leg.rotation.z=swing*(i?-1:1);arm.rotation.z=-leg.rotation.z*.85;});
    van.position.set(s.van.x/10,0,s.van.y/10);van.rotation.y=-s.vanHeading;
    previous=s;
    const target=objective(s);
    beacon.visible=s.phase!=="done";beacon.position.set(target.x/10,0,target.y/10);
    diamond.position.y=5.7+Math.sin(t/350)*.35;diamond.rotation.y=t/650;
    ring.scale.setScalar(1+Math.sin(t/420)*.08);
    aim.set(cursorX,1.9,cursorZ-3.1);
    desired.set(cursorX,s.driving?11.2:8.3,cursorZ+(s.driving?15.6:11.2));
    delta.copy(desired).sub(aim);ray.set(aim,delta.clone().normalize());
    let reach=delta.length();
    for(const solid of solids) if(!solid.containsPoint(aim)&&ray.intersectBox(solid,impact)) reach=Math.min(reach,Math.max(3,aim.distanceTo(impact)-.42));
    camera.position.copy(aim).addScaledVector(ray.direction,reach);
    camera.lookAt(aim);
    renderer.render(scene,camera);
  }
  function dispose() {
    renderer.dispose();
    for(const g of [boxGeo,sphere,round,flat]) g.dispose();
    scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.dispose());}});
  }
  return {draw,dispose};
}
