export const WIDTH = 360;
export const HEIGHT = 540;
export const BALL = 7;
export const CUP = 11;
/** A hole ends after this many strokes, so nobody gets stuck. */
export const LIMIT = 8;
export const TOP_SPEED = 760;
type Box = [x: number, y: number, w: number, h: number];
export interface Hole {
  par: number;
  tee: [number, number];
  cup: [number, number];
  walls: Box[];
  sand?: Box[];
  water?: Box[];
  /** Round bumpers: x, y, radius. */
  posts?: [number, number, number][];
  /** A wall that slides to and fro: its box, the way it goes along x and y, and seconds for a full swing. */
  movers?: { box: Box; by: [number, number]; seconds: number }[];
}
export const HOLES: Hole[] = [
  { par: 2, tee: [180, 460], cup: [180, 90], walls: [[90, 250, 60, 16], [210, 250, 60, 16]] },
  { par: 2, tee: [80, 460], cup: [280, 90], walls: [[0, 270, 215, 18]], sand: [[225, 150, 110, 40]] },
  { par: 3, tee: [70, 470], cup: [70, 80], walls: [[0, 330, 250, 18], [110, 180, 250, 18]] },
  { par: 2, tee: [180, 470], cup: [180, 80], walls: [], posts: [[180, 280, 34], [90, 200, 22], [270, 200, 22], [100, 360, 18], [260, 360, 18]] },
  { par: 3, tee: [180, 480], cup: [180, 70], walls: [[60, 150, 80, 14], [220, 150, 80, 14]], water: [[10, 250, 125, 70], [225, 250, 125, 70]] },
  { par: 3, tee: [60, 480], cup: [300, 70], walls: [[120, 120, 16, 420], [230, 0, 16, 400]], sand: [[140, 30, 60, 60]] },
  { par: 2, tee: [180, 480], cup: [180, 70], walls: [[0, 270, 110, 16], [250, 270, 110, 16]], movers: [{ box: [110, 200, 60, 16], by: [80, 0], seconds: 3 }] },
  { par: 3, tee: [60, 470], cup: [180, 230], walls: [[110, 160, 140, 14], [110, 160, 14, 150], [236, 160, 14, 150]], water: [[270, 330, 80, 90]], posts: [[180, 390, 20]] },
  { par: 4, tee: [300, 480], cup: [60, 70], walls: [[90, 390, 270, 16], [0, 260, 260, 16], [110, 130, 250, 16]], sand: [[270, 290, 80, 60]], movers: [{ box: [285, 200, 16, 56], by: [45, 0], seconds: 2.4 }] },
];
export const PAR = HOLES.reduce((sum, hole) => sum + hole.par, 0);

export interface State {
  hole: number;
  x: number; y: number; vx: number; vy: number;
  /** Where the last stroke began. A ball in the water comes back here. */
  from: [number, number];
  strokes: number;
  /** Strokes of finished holes. */
  card: number[];
  time: number;
}
export type Event = 'wall' | 'water' | 'in' | 'limit' | 'rest' | null;
export const create = (): State => ({ hole: 0, x: HOLES[0].tee[0], y: HOLES[0].tee[1], vx: 0, vy: 0, from: [...HOLES[0].tee], strokes: 0, card: [], time: 0 });
export const moving = (s: State): boolean => s.vx !== 0 || s.vy !== 0;
export const moverBox = ({ box, by, seconds }: NonNullable<Hole['movers']>[number], time: number): Box => {
  const at = (1 - Math.cos((time / seconds) * Math.PI * 2)) / 2;
  return [box[0] + by[0] * at, box[1] + by[1] * at, box[2], box[3]];
};
const inside = (boxes: Box[] | undefined, x: number, y: number) => !!boxes?.some(([bx, by, w, h]) => x > bx && x < bx + w && y > by && y < by + h);

/** power goes from 0 to 1. */
export function hit(s: State, angle: number, power: number): boolean {
  if (moving(s) || power < 0.03) return false;
  const speed = 60 + Math.min(1, power) * (TOP_SPEED - 60);
  s.from = [s.x, s.y];
  s.vx = Math.cos(angle) * speed;
  s.vy = Math.sin(angle) * speed;
  s.strokes++;
  return true;
}
function bounce(s: State, nx: number, ny: number, deep: number): void {
  s.x += nx * deep;
  s.y += ny * deep;
  const into = s.vx * nx + s.vy * ny;
  if (into >= 0) return;
  s.vx -= 1.8 * into * nx;
  s.vy -= 1.8 * into * ny;
}
export function step(s: State, dt: number): Event {
  s.time += dt;
  const hole = HOLES[s.hole];
  const boxes = [...hole.walls, ...(hole.movers ?? []).map((m) => moverBox(m, s.time))];
  let event: Event = null;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  const speed = Math.hypot(s.vx, s.vy);
  for (const [x, y, w, h] of boxes) {
    const px = Math.max(x, Math.min(x + w, s.x));
    const py = Math.max(y, Math.min(y + h, s.y));
    const far = Math.hypot(s.x - px, s.y - py);
    if (far >= BALL) continue;
    if (far > 0) bounce(s, (s.x - px) / far, (s.y - py) / far, BALL - far);
    else {
      // The middle of the ball is inside the wall: leave by the nearest side.
      const ways = [[s.x - x, -1, 0], [x + w - s.x, 1, 0], [s.y - y, 0, -1], [y + h - s.y, 0, 1]].sort((a, b) => a[0] - b[0])[0];
      bounce(s, ways[1], ways[2], ways[0] + BALL);
    }
    event = 'wall';
  }
  for (const [x, y, r] of hole.posts ?? []) {
    const far = Math.hypot(s.x - x, s.y - y) || 1;
    if (far >= r + BALL) continue;
    bounce(s, (s.x - x) / far, (s.y - y) / far, r + BALL - far);
    event = 'wall';
  }
  const edge = 10 + BALL;
  if (s.x < edge) { bounce(s, 1, 0, edge - s.x); event = 'wall'; }
  if (s.x > WIDTH - edge) { bounce(s, -1, 0, s.x - WIDTH + edge); event = 'wall'; }
  if (s.y < edge) { bounce(s, 0, 1, edge - s.y); event = 'wall'; }
  if (s.y > HEIGHT - edge) { bounce(s, 0, -1, s.y - HEIGHT + edge); event = 'wall'; }
  if (!speed) return null;

  const gap = Math.hypot(s.x - hole.cup[0], s.y - hole.cup[1]);
  if (gap < CUP && speed < 360) return finishHole(s, s.strokes, 'in');
  if (inside(hole.water, s.x, s.y)) {
    [s.x, s.y] = s.from;
    s.vx = s.vy = 0;
    s.strokes++;
    return s.strokes >= LIMIT ? finishHole(s, LIMIT, 'limit') : 'water';
  }
  const now = Math.hypot(s.vx, s.vy);
  const slower = Math.max(0, now - (inside(hole.sand, s.x, s.y) ? 900 : 150 + now * 0.42) * dt);
  if (slower < 6) {
    s.vx = s.vy = 0;
    return s.strokes >= LIMIT ? finishHole(s, LIMIT, 'limit') : 'rest';
  }
  s.vx *= slower / now;
  s.vy *= slower / now;
  return event;
}
function finishHole(s: State, strokes: number, event: Event): Event {
  [s.x, s.y] = HOLES[s.hole].cup;
  s.vx = s.vy = 0;
  s.card.push(strokes);
  return event;
}
export const isDone = (s: State): boolean => s.card.length === HOLES.length;
export function nextHole(s: State): void {
  if (isDone(s)) return;
  s.hole = s.card.length;
  [s.x, s.y] = HOLES[s.hole].tee;
  s.from = [s.x, s.y];
  s.strokes = 0;
  s.time = 0;
}
export const total = (s: State): number => s.card.reduce((a, b) => a + b, 0);
