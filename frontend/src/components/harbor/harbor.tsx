"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { initial, interact, nearAction, objective, tick, type Phase } from "./mission";
import { createHarborScene } from "./scene";
import styles from "./harbor.module.css";

const directions: Record<string,string> = { ArrowUp:"up", w:"up", ArrowDown:"down", s:"down", ArrowLeft:"left", a:"left", ArrowRight:"right", d:"right" };
const labels: Record<Phase,string> = {
  find: "Walk to your van and get in.",
  collect: "Drive to the radio depot and load the rescue radio.",
  deliver: "Drive to the ferry terminal, exit the van, and hand over the radio on foot.",
  done: "Radio delivered. The night ferry can depart.",
};
type View = {phase: Phase; driving: boolean; action: string | null; seconds: number; bearing?: string};
export default function Harbor() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef(initial());
  const keys = useRef(new Set<string>());
  const [renderFailed, setRenderFailed] = useState(false);
  const [started, setStarted] = useState(false);
  const [view, setView] = useState<View>({ phase:"find", driving:false, action:null, seconds:0 });
  function begin() { world.current=initial(); keys.current.clear(); setView({phase:"find",driving:false,action:null,seconds:0});setStarted(true); }
  function action() { world.current=interact(world.current); }
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let graphics: ReturnType<typeof createHarborScene> | undefined;
    try { graphics = createHarborScene(element); } catch { setRenderFailed(true); return; }
    element.dataset.renderer = "webgl-3d";
    const contextLost = (e: Event) => { e.preventDefault(); keys.current.clear(); setRenderFailed(true); };
    element.addEventListener("webglcontextlost", contextLost);
    let frame = 0, last = 0;
    let previous: View | null=null;
    const stop = () => { keys.current.clear(); last=0; };
    const draw = (t: number) => {
      const dt = last ? (t-last)/1000 : 0;
      last=t;
      const k=keys.current;
      if(started && !document.hidden) world.current=tick(world.current, Number(k.has("right"))-Number(k.has("left")),Number(k.has("down"))-Number(k.has("up")),dt);
      graphics?.draw(world.current,t);
      const { phase, driving, seconds }=world.current;
      const { player } = world.current;
      const target = objective(world.current), dx=target.x-player.x, dy=target.y-player.y;
      const compass = ["E","SE","S","SW","W","NW","N","NE"];
      const bearing=phase==="done" ? undefined : compass[(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8]+" · "+(Math.round(Math.hypot(dx,dy)/50)*5)+" m";
      const info={phase,driving,seconds:Math.floor(seconds),action:nearAction(world.current),bearing};
      if (!previous || Object.keys(info).some(k => info[k as keyof View] !== previous?.[k as keyof View])) {previous=info;setView(info);}
      frame=requestAnimationFrame(draw);
    };
    const down = (e: KeyboardEvent) => {
      if (!started || e.altKey || e.ctrlKey || e.metaKey || (e.target instanceof HTMLElement && e.target.matches("input,textarea,select"))) return;
      const key=e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if(directions[key]) {e.preventDefault();keys.current.add(directions[key]);}
      if(key==="e" && !e.repeat) {e.preventDefault(); world.current=interact(world.current);}
    };
    const up = (e: KeyboardEvent) => keys.current.delete(directions[e.key.length===1 ? e.key.toLowerCase() : e.key]);
    window.addEventListener("keydown",down);window.addEventListener("keyup",up);window.addEventListener("blur",stop);
    document.addEventListener("visibilitychange",stop);
    frame=requestAnimationFrame(draw);
    return () => {cancelAnimationFrame(frame);element.removeEventListener("webglcontextlost",contextLost);graphics?.dispose();window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("blur",stop);document.removeEventListener("visibilitychange",stop);stop();};
  }, [started]);
  return <main className={styles.main}>
    <header className={styles.header}><div><p className={styles.kicker}>RWG / NORTH BASIN / 3D MISSION 01</p><h1>Harbor Relay</h1></div><Link href="/games" className={styles.back}>← All games</Link></header>
    <p className={styles.intro}>The night ferry is stranded without a working radio. Explore the waterfront, take the depot’s spare radio, and bring it to the terminal.</p>
    <section className={styles.frame} aria-label="Harbor Relay play area">
      <div className={styles.status}><div><span className={styles.kicker}>Current objective</span><strong aria-live="polite" data-testid="harbor-objective">{labels[view.phase]}</strong></div><span className={styles.mode}>{view.driving?"VAN":"ON FOOT"} · {view.seconds}s</span></div>
      <div className={styles.viewport}>
        <canvas ref={canvas} width={1200} height={800} aria-label="Third-person 3D view of North Basin, your courier and the van"/>
        {started && view.bearing && !renderFailed && <div className={styles.navMarker} aria-label="Objective direction">{view.bearing}</div>}
        {renderFailed && <div className={styles.overlay}><div><h2>3D graphics unavailable</h2><p>Reload in a browser with WebGL enabled to play Harbor Relay.</p></div></div>}
        {!started && !renderFailed && <div className={styles.overlay}><div><p className={styles.kicker}>NIGHT SHIFT · COURIER</p><h2>Before the ferry departs</h2><p>No timer limit. Follow the gold marker through the district.</p><button className={styles.primary} onClick={begin}>Start mission</button></div></div>}
        {view.phase==="done" && <div className={styles.overlay}><div><p className={styles.kicker}>DELIVERY LOG / COMPLETE</p><h2>Mission complete</h2><p>Radio delivered in {view.seconds} seconds. The ferry can depart.</p><button className={styles.primary} onClick={begin}>Play again</button></div></div>}
      </div>
      <div className={styles.controls}>
        <div className={styles.dpad} aria-label="Movement controls">{["up","left","down","right"].map((dir,i)=><button type="button" key={dir} aria-label={"Move "+dir} disabled={!started || view.phase==="done"} onPointerDown={(e)=>{e.currentTarget.setPointerCapture(e.pointerId);keys.current.add(dir);}} onPointerUp={()=>keys.current.delete(dir)} onLostPointerCapture={()=>keys.current.delete(dir)} onPointerCancel={()=>keys.current.delete(dir)} onKeyDown={(e)=>{if(e.key===" "||e.key==="Enter")keys.current.add(dir);}} onKeyUp={()=>keys.current.delete(dir)} onBlur={()=>keys.current.delete(dir)}>{["↑","←","↓","→"][i]}</button>)}</div>
        <p><kbd>WASD</kbd> / arrows to move<br/><kbd>E</kbd> to interact, or use the buttons</p>
        <button type="button" className={styles.primary} onClick={action} disabled={!started || !view.action}>{view.action || "Interact"}</button>
      </div>
    </section>
  </main>;
}
