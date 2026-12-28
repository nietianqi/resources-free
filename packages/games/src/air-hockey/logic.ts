import type { Random } from '@gp/game-sdk';

export type Level = 'easy' | 'medium' | 'hard';
export const WIDTH = 360;
export const HEIGHT = 580;
export const PUCK = 15;
export const MALLET = 25;
export const GOAL = 150;
/** Goals needed to win. */
export const TARGET = 7;
export const TOP_SPEED = 900;
/** How fast the computer's mallet moves, how far it looks ahead (seconds), and how much it misjudges. */
export const SKILL: Record<Level, { speed: number; ahead: number; slip: number }> = {
  easy: { speed: 230, ahead: 0, slip: 70 },
  medium: { speed: 370, ahead: 0.1, slip: 44 },
  hard: { speed: 470, ahead: 0.14, slip: 36 },
};
export interface Disc { x: number; y: number; vx: number; vy: number }
export interface State {
  puck: Disc;
  /** 0 plays at the bottom, 1 at the top. */
  mallets: [Disc, Disc];
  goals: [number, number];
  /** Seconds until the puck may be played again after a goal. */
  hold: number;
  slip: number;
  slipIn: number;
  stuck: number;
}
export type Event = 'wall' | 'hit' | 'goal0' | 'goal1' | null;
const disc = (x: number, y: number): Disc => ({ x, y, vx: 0, vy: 0 });
export const create = (): State => ({ puck: disc(WIDTH / 2, HEIGHT / 2 + 60), mallets: [disc(WIDTH / 2, HEIGHT - 80), disc(WIDTH / 2, 80)], goals: [0, 0], hold: 0.6, slip: 0, slipIn: 0, stuck: 0 });

/** Keeps a mallet on its own half. */
export const limit = (side: 0 | 1, x: number, y: number): [number, number] => [
  Math.max(MALLET, Math.min(WIDTH - MALLET, x)),
  side ? Math.max(MALLET, Math.min(HEIGHT / 2 - MALLET, y)) : Math.max(HEIGHT / 2 + MALLET, Math.min(HEIGHT - MALLET, y)),
];
/** Moves a mallet towards a point, no faster than speed. */
export function drive(m: Disc, side: 0 | 1, x: number, y: number, speed: number, dt: number): void {
  const [tx, ty] = limit(side, x, y);
  const far = Math.hypot(tx - m.x, ty - m.y);
  const part = far ? Math.min(1, (speed * dt) / far) : 0;
  const nx = m.x + (tx - m.x) * part;
  const ny = m.y + (ty - m.y) * part;
  m.vx = (nx - m.x) / dt;
  m.vy = (ny - m.y) / dt;
  m.x = nx;
  m.y = ny;
}
/** Where the computer wants its mallet: behind the puck on its own half, in front of its goal otherwise. */
export function think(s: State, level: Level, dt: number, random: Random): void {
  const { speed, ahead, slip } = SKILL[level];
  const m = s.mallets[1];
  const { puck } = s;
  s.slipIn -= dt;
  if (s.slipIn <= 0) {
    s.slip = (random() * 2 - 1) * slip;
    s.slipIn = 0.4 + random() * 0.5;
  }
  let x = puck.x + puck.vx * ahead + s.slip;
  if (x < PUCK) x = 2 * PUCK - x;
  if (x > WIDTH - PUCK) x = 2 * (WIDTH - PUCK) - x;
  const near = puck.y < HEIGHT / 2 + 8;
  if (s.hold > 0 || !near) return drive(m, 1, WIDTH / 2 + (x - WIDTH / 2) * 0.6, 74, speed * 0.7, dt);
  if (puck.y < m.y + 4) return drive(m, 1, puck.x + (puck.x < WIDTH / 2 ? 46 : -46), puck.y - 60, speed, dt);
  if (Math.hypot(puck.vx, puck.vy) > speed * 1.6) return drive(m, 1, x, 74, speed, dt);
  // A slow puck is struck towards the goal: get behind it on that line, then go through it.
  const dx = WIDTH / 2 + s.slip * 1.6 - puck.x;
  const dy = HEIGHT - puck.y;
  const far = Math.hypot(dx, dy);
  const [bx, by] = [puck.x - (dx / far) * 62, puck.y - (dy / far) * 62];
  const lined = Math.abs((m.x - puck.x) * dy - (m.y - puck.y) * dx) / far < 13;
  if (lined) drive(m, 1, puck.x + puck.vx * ahead, puck.y + puck.vy * ahead, speed * 1.5, dt);
  else drive(m, 1, bx, by, speed, dt);
}
export function step(s: State, dt: number): Event {
  const { puck } = s;
  if (s.hold > 0) {
    s.hold -= dt;
    return null;
  }
  let event: Event = null;
  puck.x += puck.vx * dt;
  puck.y += puck.vy * dt;
  const drag = 1 - 0.22 * dt;
  puck.vx *= drag;
  puck.vy *= drag;
  for (const m of s.mallets) {
    const dx = puck.x - m.x;
    const dy = puck.y - m.y;
    const far = Math.hypot(dx, dy) || 0.01;
    const deep = PUCK + MALLET - far;
    if (deep <= 0) continue;
    const nx = dx / far;
    const ny = dy / far;
    puck.x += nx * deep;
    puck.y += ny * deep;
    const into = (puck.vx - m.vx) * nx + (puck.vy - m.vy) * ny;
    if (into < 0) {
      puck.vx -= 1.85 * into * nx;
      puck.vy -= 1.85 * into * ny;
      event = 'hit';
    }
  }
  const speed = Math.hypot(puck.vx, puck.vy);
  if (speed > TOP_SPEED) {
    puck.vx *= TOP_SPEED / speed;
    puck.vy *= TOP_SPEED / speed;
  }
  if (puck.x < PUCK || puck.x > WIDTH - PUCK) {
    puck.x = Math.max(PUCK, Math.min(WIDTH - PUCK, puck.x));
    puck.vx = (puck.x < WIDTH / 2 ? 1 : -1) * Math.abs(puck.vx) * 0.92;
    event ??= 'wall';
  }
  const open = Math.abs(puck.x - WIDTH / 2) < (GOAL - PUCK) / 2;
  if (!open && (puck.y < PUCK || puck.y > HEIGHT - PUCK)) {
    puck.y = Math.max(PUCK, Math.min(HEIGHT - PUCK, puck.y));
    puck.vy = (puck.y < HEIGHT / 2 ? 1 : -1) * Math.abs(puck.vy) * 0.92;
    event ??= 'wall';
  }
  if (puck.y < -PUCK || puck.y > HEIGHT + PUCK) {
    const scorer = puck.y < 0 ? 0 : 1;
    s.goals[scorer]++;
    // Whoever let the goal in gets the puck.
    Object.assign(puck, disc(WIDTH / 2, HEIGHT / 2 + (scorer ? 60 : -60)));
    s.hold = 0.9;
    s.stuck = 0;
    return scorer ? 'goal1' : 'goal0';
  }
  // A puck that lies on the middle line, out of reach for both, gets a push.
  s.stuck = Math.hypot(puck.vx, puck.vy) < 14 && Math.abs(puck.y - HEIGHT / 2) < 8 ? s.stuck + dt : 0;
  if (s.stuck > 1.5) {
    puck.vy = s.goals[0] > s.goals[1] ? -70 : 70;
    s.stuck = 0;
  }
  return event;
}
export const winner = (s: State): 0 | 1 | null => (s.goals[0] >= TARGET ? 0 : s.goals[1] >= TARGET ? 1 : null);
