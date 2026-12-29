import type { Random } from '@gp/game-sdk';
import { countCheck, solutions, type Check, type Model } from '../puzzle/solver.ts';

/** The lines between the points of a grid with w x h points: first all lying ones, then all standing ones. */
export interface Net { w: number; h: number; ends: [number, number][]; of: number[][] }
export function net(w: number, h: number): Net {
  const ends: [number, number][] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w - 1; x++) ends.push([y * w + x, y * w + x + 1]);
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w; x++) ends.push([y * w + x, (y + 1) * w + x]);
  const of: number[][] = Array.from({ length: w * h }, () => []);
  ends.forEach(([a, b], e) => {
    of[a].push(e);
    of[b].push(e);
  });
  return { w, h, ends, of };
}
/** The line between two neighbours, or -1. */
export const between = (g: Net, a: number, b: number): number => g.of[a]?.find((e) => g.ends[e].includes(b)) ?? -1;
export const otherEnd = (g: Net, e: number, i: number): number => (g.ends[e][0] === i ? g.ends[e][1] : g.ends[e][0]);
/** The line closest to a place, or -1 when it is too far away. */
export function nearest(g: Net, x: number, y: number, reach = 0.42): number {
  let [best, least] = [-1, reach];
  g.ends.forEach(([a, b], e) => {
    const [mx, my] = [((a % g.w) + (b % g.w)) / 2, (Math.floor(a / g.w) + Math.floor(b / g.w)) / 2];
    const lying = b - a === 1;
    // Distance to the middle, more generous along the line.
    const d = Math.max(Math.abs(x - mx) * (lying ? 0.75 : 1), Math.abs(y - my) * (lying ? 1 : 0.75));
    if (d < least) [best, least] = [e, d];
  });
  return best;
}
/** Whether the lines with the value 1 form exactly one closed loop. Points not on it are fine. */
export function oneLoop(g: Net, on: ArrayLike<number>): boolean {
  let total = 0;
  let first = -1;
  for (let e = 0; e < g.ends.length; e++) if (on[e] === 1) {
    total++;
    first = e;
  }
  if (!total) return false;
  if (g.of.some((list) => ![0, 2].includes(list.filter((e) => on[e] === 1).length))) return false;
  let [at, line, steps] = [g.ends[first][1], first, 1];
  while (at !== g.ends[first][0]) {
    line = g.of[at].find((e) => e !== line && on[e] === 1)!;
    at = otherEnd(g, line, at);
    steps++;
  }
  return steps === total;
}
/** Says no as soon as a small loop closes while other lines are drawn. */
export const loopCheck = (g: Net): Check => ({
  cells: [...g.ends.keys()],
  late: true,
  ok(on) {
    const up = Array.from({ length: g.w * g.h }, (_, i) => i);
    const root = (i: number): number => (up[i] === i ? i : (up[i] = root(up[i])));
    let loops = 0;
    let lines = 0;
    let loop = -1;
    for (let e = 0; e < g.ends.length; e++) if (on[e] === 1) {
      lines++;
      const [a, b] = [root(g.ends[e][0]), root(g.ends[e][1])];
      if (a === b) {
        loops++;
        loop = a;
      } else up[a] = b;
    }
    if (!loops) {
      for (let e = 0; e < g.ends.length; e++) if (on[e] < 0) return true;
      return false;
    }
    if (loops > 1) return false;
    let own = 0;
    for (let e = 0; e < g.ends.length; e++) if (on[e] === 1 && root(g.ends[e][0]) === root(loop)) own++;
    return own === lines;
  },
});
/** Each point has either no line or two. */
export const pointChecks = (g: Net): Check[] => g.of.map((list) => ({
  cells: list,
  ok(on) {
    let [n, open] = [0, 0];
    for (const e of list) if (on[e] === 1) n++;
    else if (on[e] < 0) open++;
    return n < 3 && (n !== 1 || open > 0);
  },
}));
/** Exactly two lines at a point. */
export const crossed = (g: Net, i: number): Check => countCheck(g.of[i], 2);
export const loops = (g: Net, checks: Check[], budget: number, limit = 2): number[][] | null => solutions({ domains: g.ends.map(() => 3), checks: [...pointChecks(g), ...checks, loopCheck(g)] } satisfies Model, limit, undefined, budget);

/** A closed loop around a random patch without holes. `share` is the part of the squares inside. */
export function randomLoop(g: Net, share: number, random: Random): number[] {
  const [cw, ch] = [g.w - 1, g.h - 1];
  const inside = Array<boolean>(cw * ch).fill(false);
  const has = (x: number, y: number) => x >= 0 && y >= 0 && x < cw && y < ch && inside[y * cw + x];
  inside[Math.floor(random() * cw * ch)] = true;
  const want = Math.round(cw * ch * share);
  const RING = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
  let n = 1;
  for (let tries = 0; tries < cw * ch * 60 && n < want; tries++) {
    const i = Math.floor(random() * cw * ch);
    const [x, y] = [i % cw, Math.floor(i / cw)];
    if (inside[i]) continue;
    const ring = RING.map(([dx, dy]) => has(x + dx, y + dy));
    const straight = [0, 2, 4, 6].filter((k) => ring[k]).length;
    // The patch stays in one piece without holes when the filled part of the ring around the square is one run.
    let runs = 0;
    for (let k = 0; k < 8; k++) if (ring[k] && !ring[(k + 7) % 8]) runs++;
    if (!straight || runs !== 1 || (straight > 1 && random() < 0.75)) continue;
    inside[i] = true;
    n++;
  }
  return g.ends.map(([a, b]) => {
    const [x, y] = [a % g.w, Math.floor(a / g.w)];
    const [p, q] = b - a === 1 ? [has(x, y - 1), has(x, y)] : [has(x - 1, y), has(x, y)];
    return p !== q ? 1 : 0;
  });
}
/** Turns one line that is wrong or missing into the right one. 2 is a small ×. */
export function mend(solution: number[], s: number[], random: Random): number[] | null {
  const wrong = s.flatMap((v, e) => (v === 1 && !solution[e] ? [e] : []));
  const missing = s.flatMap((v, e) => (v !== 1 && solution[e] ? [e] : []));
  const list = wrong.length ? wrong : missing;
  if (!list.length) return null;
  const e = list[Math.floor(random() * list.length)];
  return s.map((v, i) => (i === e ? (solution[e] ? 1 : 2) : v));
}
