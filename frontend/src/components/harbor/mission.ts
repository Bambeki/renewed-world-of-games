export type Point = { x: number; y: number };
export type Phase = "find" | "collect" | "deliver" | "done";
export type Mission = { player: Point; van: Point; direction: number; driving: boolean; phase: Phase; seconds: number };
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
export const initial = (): Mission => ({ player: { x: 140, y: 390 }, van: { x: 220, y: 390 }, direction: 0, driving: false, phase: "find", seconds: 0 });
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const objective = (s: Mission) => s.phase === "find" ? s.van : s.phase === "collect" ? depot : terminal;
export const nearAction = (s: Mission) => {
  if (s.phase === "done") return null;
  if (s.phase === "collect" && s.driving && distance(s.player, depot) < 70) return "Load the rescue radio";
  if (s.phase === "deliver" && !s.driving && distance(s.player, terminal) < 47) return "Deliver the rescue radio";
  if (s.driving) return "Exit van";
  return distance(s.player, s.van) < 55 ? "Enter van" : null;
};
export function interact(s: Mission): Mission {
  switch (nearAction(s)) {
    case "Enter van": return { ...s, player: { ...s.van }, phase: s.phase === "find" ? "collect" : s.phase, driving: true };
    case "Exit van": return { ...s, driving: false, player: { ...s.van } };
    case "Load the rescue radio": return { ...s, phase: "deliver" };
    case "Deliver the rescue radio": return { ...s, phase: "done" };
    default: return s;
  }
}
function allowed(x: number, y: number, r: number) {
  return x >= 30 + r && x <= WORLD.x - 26 - r && y >= 54 + r && y <= 750 - r && !structures.some(b => x + r > b.x && x - r < b.x + b.w && y + r > b.y && y - r < b.y + b.h);
}
export function tick(s: Mission, dx: number, dy: number, dt: number): Mission {
  if (s.phase === "done") return s;
  dt = Math.min(0.05, Math.max(0, dt));
  const len = Math.hypot(dx, dy), seconds = s.seconds + dt;
  if (!len) return { ...s, seconds };
  const speed = s.driving ? 290 : 145, r = s.driving ? 19 : 10;
  let { x, y } = s.player;
  const nx = x + dx / len * speed * dt, ny = y + dy / len * speed * dt;
  if (allowed(nx, y, r)) x = nx;
  if (allowed(x, ny, r)) y = ny;
  const player = { x, y };
  return { ...s, player, van: s.driving ? player : s.van, seconds, direction: Math.atan2(dy, dx) };
}
