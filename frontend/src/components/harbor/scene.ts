import { depot, objective, structures, terminal, type Mission, type Point } from "./mission";

export function paint(ctx: CanvasRenderingContext2D, s: Mission) {
  function box(x:number,y:number,w:number,h:number,c:string) { ctx.fillStyle=c; ctx.fillRect(x,y,w,h); }
  function dot(x:number,y:number,r:number,c:string) { ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill(); }
  function line(a:Point,b:Point,c:string,w:number) { ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke(); }
  function text(t:string,x:number,y:number,c:string,size=14) { ctx.font="800 "+size+"px system-ui";ctx.textAlign="center";ctx.fillStyle=c;ctx.fillText(t,x,y); }
  box(0,0,1200,800,"#30565a");
  for(let y=53;y<757;y+=47) for(let x=45;x<1150;x+=56) box(x,y,28,2,(x+y)%3?"#345c61":"#2b5057");
  box(27,52,1150,699,"#5b756f");
  box(28,52,1150,13,"#afba9c");
  box(35,325,1138,125,"#203643");
  box(840,68,124,676,"#203643");
  box(144,70,71,680,"#263d48");
  box(53,653,1100,76,"#263d48");
  for(let x=40;x<1170;x+=42) if (x<827 || x>961) line({x,y:388},{x:x+23,y:388},"#71888a",3);
  for(let y=75;y<740;y+=40) if (y<305 || y>460) line({x:901,y},{x:901,y:y+23},"#71888a",3);
  for (const x of [226,480,520,816,978,1150]) for(let y=95;y<715;y+=79){
    if(y>301&&y<454 || y>632) continue;
    dot(x+6,y+7,15,"#456650"); dot(x,y,13,"#829c70");dot(x-4,y-4,5,"#a4b778");
  }
  for(const [x,y] of [[88,297],[518,301],[810,302],[979,304],[98,482],[500,480],[987,487],[1115,482]]){
    box(x+3,y+1,4,18,"#405753");dot(x+4,y,5,"#f0d7a2");
  }
  for(const b of structures){
    box(b.x+10,b.y+8,b.w,b.h,"#45605a");
    box(b.x,b.y,b.w,b.h,"#405563");
    box(b.x,b.y-22,b.w,b.h-8,b.color);
    box(b.x+7,b.y-14,b.w-14,b.h-23,"#ffffff12");
    box(b.x+14,b.y-7,35,24,"#28414c");box(b.x+19,b.y-4,35,18,"#adc1c2");
    for(let i=12;i<b.w-8;i+=25)box(b.x+i,b.y+b.h-23,13,9,"#dbe1ba");
    text(b.label,b.x+b.w/2,b.y+b.h/2-9,"#182e38",14);
  }
  box(0,750,1200,50,"#173e54");
  for(let y=760;y<800;y+=13) for(let x=y%23;x<1200;x+=45)box(x,y,26,2,"#285870");
  box(798,744,212,15,"#9f977c");
  for(let x=802;x<1008;x+=18)box(x,745,2,12,"#777963");
  box(865,756,70,28,"#d3d9d3"); box(878,763,44,12,"#779da3");
  text("N O R T H   B A S I N",560,778,"#8cb4bc",13);
  function station(p:Point,label:string,c:string) { box(p.x-49,p.y-27,98,54,"#172e38");ctx.strokeStyle=c;ctx.lineWidth=2;ctx.strokeRect(p.x-48,p.y-26,96,52);text(label,p.x,p.y-35,c,13); }
  station(depot,"RADIO DEPOT","#78ead6");
  station(terminal,"FERRY TERMINAL","#afcaf9");
  if(s.phase!=="done"){
    const p=objective(s), pulse=26+5*Math.sin(s.seconds*5);
    ctx.beginPath();ctx.arc(p.x,p.y,pulse,0,Math.PI*2);ctx.strokeStyle="#fbd979";ctx.lineWidth=4;ctx.stroke();
    if(s.phase==="find")text("YOUR VAN",p.x,p.y-39,"#fbd979",14);
  }
  const car=s.van;
  ctx.save();ctx.translate(car.x,car.y);ctx.rotate(s.driving?s.direction:0);
  box(-20,-10,49,26,"#101b25");box(-24,-13,48,25,"#ecd197");
  box(-16,-11,25,20,"#b8e3dd");box(12,-10,3,18,"#263e4c");
  box(21,-10,4,6,"#fff3b9");box(21,3,4,6,"#fff3b9");box(-24,-10,3,5,"#ed6f66");box(-24,4,3,5,"#ed6f66");
  text("R", -4, 5, "#214659", 13);ctx.restore();
  if(!s.driving){
    const p=s.player;
    dot(p.x+3,p.y+5,10,"#192e39");dot(p.x,p.y,11,"#ef9868");dot(p.x,p.y-4,6,"#fce5b5");
    dot(p.x+Math.cos(s.direction)*9,p.y+Math.sin(s.direction)*9,3,"#252f3b");
  }
}
