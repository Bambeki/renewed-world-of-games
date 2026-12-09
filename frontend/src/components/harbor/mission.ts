export type Point = { x: number; y: number };
export type Phase = "find" | "collect" | "deliver" | "done";
export type Mission = { player: Point; van: Point; direction: number; vanHeading: number; speed: number; driving: boolean; phase: Phase; seconds: number };
export const WORLD = { x: 1200, y: 800 };
export const depot = { x: 900, y: 390 };
export const terminal = { x: 900, y: 705 };
export const structures = [
  { x: 240, y: 100, w: 230, h: 170, label: "MARKET", color: "#bc7665" },
  { x: 560, y: 100, w: 230, h: 170, label: "WORKSHOPS", color: "#849aa4" },
  { x: 240, y: 460, w: 240, h: 155, label: "FERRY HOTEL", color: "#9b85ac" },
  { x: 590, y: 485, w: 205, h: 135, label: "COASTAL LAB", color: "#648b89" },
  { x: 1005, y: 525, w: 130, h: 100, label: "WAREHOUSE", color: "#859cb1" },
  { x: 995, y: 105, w: 130, h: 140, label: "CUSTOMS", color: "#8da6a0" },
];
const PERSON_RADIUS = 6;
const VAN_HALF_LENGTH = 24;
const VAN_HALF_WIDTH = 13;
const VAN_BOUND = Math.hypot(VAN_HALF_LENGTH, VAN_HALF_WIDTH);
export const initial = (): Mission => ({ player: { x: 140, y: 390 }, van: { x: 220, y: 390 }, direction: 0, vanHeading: 0, speed: 0, driving: false, phase: "find", seconds: 0 });
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const objective = (s: Mission) => s.phase === "find" ? s.van : s.phase === "collect" ? depot : terminal;

// Test the courier's disk against the van's footprint in vehicle-local coordinates.
export function overlapsVan(p: Point, van: Point, heading: number, radius = PERSON_RADIUS) {
  const x = p.x - van.x, y = p.y - van.y, c = Math.cos(heading), s = Math.sin(heading);
  const u = Math.max(0, Math.abs(x * c + y * s) - VAN_HALF_LENGTH);
  const v = Math.max(0, Math.abs(-x * s + y * c) - VAN_HALF_WIDTH);
  return u * u + v * v <= radius * radius;
}
function allowed(x: number, y: number, r: number) {
  return x >= 30 + r && x <= WORLD.x - 26 - r && y >= 54 + r && y <= 750 - r && !structures.some(b => x + r > b.x && x - r < b.x + b.w && y + r > b.y && y - r < b.y + b.h);
}
export function exitPosition(s: Mission) {
  const c = Math.cos(s.vanHeading), h = Math.sin(s.vanHeading);
  // Prefer a free side door. After pickup, use the door closer to the delivery point.
  const point=([longitudinal,lateral]:number[])=>({x:s.van.x+c*longitudinal-h*lateral,y:s.van.y+h*longitudinal+c*lateral});
  const safe=(p:Point)=>allowed(p.x,p.y,PERSON_RADIUS)&&!overlapsVan(p,s.van,s.vanHeading);
  const doors=[[5,23],[5,-23]].map(point).filter(safe);
  if(s.phase==="deliver") doors.sort((a,b)=>distance(a,terminal)-distance(b,terminal));
  return doors[0] ?? [[-34,0],[34,0]].map(point).find(safe) ?? null;
}
export const nearAction = (s: Mission) => {
  if (s.phase === "done") return null;
  if (s.phase === "collect" && s.driving && distance(s.player, depot) < 70) return "Load the rescue radio";
  if (s.phase === "deliver" && !s.driving && distance(s.player, terminal) < 47) return "Deliver the rescue radio";
  if (s.driving) return exitPosition(s) ? "Exit van" : null;
  return distance(s.player, s.van) < 55 ? "Enter van" : null;
};
export function interact(s: Mission): Mission {
  switch (nearAction(s)) {
    case "Enter van": return { ...s, player: { ...s.van }, phase: s.phase === "find" ? "collect" : s.phase, driving: true, speed: 0, direction: s.vanHeading };
    case "Exit van": {
      const door = exitPosition(s);
      return door ? { ...s, driving: false, speed: 0, player: door, direction: Math.atan2(door.y - s.van.y, door.x - s.van.x) } : s;
    }
    case "Load the rescue radio": return { ...s, phase: "deliver", speed: 0 };
    case "Deliver the rescue radio": return { ...s, phase: "done", speed: 0 };
    default: return s;
  }
}
function steer(current: number, target: number, maxTurn: number) {
  const delta = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + Math.min(maxTurn, Math.max(-maxTurn, delta));
}
export function tick(s: Mission, dx: number, dy: number, dt: number): Mission {
  if (s.phase === "done") return s;
  dt = Math.min(0.05, Math.max(0, dt));
  const len = Math.hypot(dx, dy), seconds = s.seconds + dt;
  if (!len || !dt) return { ...s, seconds, speed: 0 };
  const maxSpeed = s.driving ? 290 : 145;
  const speed = Math.min(maxSpeed, s.speed + dt * (s.driving ? 540 : 850));
  const r = s.driving ? VAN_BOUND : PERSON_RADIUS;
  const desired = Math.atan2(dy, dx);
  const orientation = steer(s.driving ? s.vanHeading : s.direction, desired, dt * (s.driving ? 8 : 13));
  let { x, y } = s.player;
  const original = s.player;
  const permitted = (px: number, py: number) => allowed(px, py, r) && (s.driving || !overlapsVan({x:px,y:py},s.van,s.vanHeading));
  // Integrate small substeps so frame skips and diagonal movement cannot tunnel through the van.
  const substeps = Math.max(1, Math.ceil(speed * dt / 3));
  const sx = dx / len * speed * dt / substeps, sy = dy / len * speed * dt / substeps;
  for (let i=0; i<substeps; i++) {
    if (permitted(x + sx, y)) x += sx;
    if (permitted(x, y + sy)) y += sy;
  }
  const player = { x, y };
  const movement = distance(original, player);
  return { ...s, player, van: s.driving ? player : s.van, seconds, direction: orientation,
    vanHeading: s.driving ? orientation : s.vanHeading, speed: movement > .001 ? speed : 0 };
}
