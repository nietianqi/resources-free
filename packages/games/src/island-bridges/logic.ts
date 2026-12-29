import type { Random } from '@gp/game-sdk';
import { solutions, until, type Check } from '../puzzle/solver.ts';
import type { Level } from '../sketch/sketch.ts';

export interface Island { x: number; y: number; n: number }
export interface Puzzle { size: number; islands: Island[]; solution: number[] }
export const LEVELS: Record<Level, { size: number; islands: number }> = { easy: { size: 6, islands: 9 }, medium: { size: 8, islands: 16 }, hard: { size: 10, islands: 25 } };

/** Pairs of islands that see each other along a row or column. */
export function pairs(islands: { x: number; y: number }[]): [number, number][] {
  const out: [number, number][] = [];
  islands.forEach((a, i) => {
    for (const dx of [1, 0]) {
      let best = -1;
      islands.forEach((b, j) => {
        const ahead = dx ? b.y === a.y && b.x > a.x : b.x === a.x && b.y > a.y;
        if (ahead && (best < 0 || (dx ? b.x < islands[best].x : b.y < islands[best].y))) best = j;
      });
      if (best >= 0) out.push([i, best]);
    }
  });
  return out;
}
export function crossings(islands: { x: number; y: number }[], links: [number, number][]): [number, number][] {
  const out: [number, number][] = [];
  links.forEach(([a, b], i) => links.forEach(([c, d], j) => {
    const [p, q, r, s] = [islands[a], islands[b], islands[c], islands[d]];
    if (p.y === q.y && r.x === s.x && r.x > p.x && r.x < q.x && p.y > r.y && p.y < s.y) out.push([i, j]);
  }));
  return out;
}
export function joined(count: number, links: [number, number][], on: (i: number) => boolean): boolean {
  const seen = new Set([0]);
  for (const at of seen) links.forEach(([a, b], i) => {
    if (on(i) && (a === at || b === at)) seen.add(a === at ? b : a);
  });
  return seen.size === count;
}
export function answers(islands: Island[], budget: number): number[][] | null {
  const links = pairs(islands);
  const checks: Check[] = islands.map(({ n }, i) => ({
    cells: links.flatMap((link, k) => (link.includes(i) ? [k] : [])),
    ok(v) {
      let [sum, open] = [0, 0];
      for (const k of this.cells) if (v[k] < 0) open += 2;
      else sum += v[k];
      return sum <= n && sum + open >= n;
    },
  }));
  for (const [a, b] of crossings(islands, links)) checks.push({ cells: [a, b], ok: (v) => !(v[a] > 0 && v[b] > 0) });
  checks.push({ cells: [...links.keys()], late: true, ok: (v) => joined(islands.length, links, (i) => v[i] !== 0) });
  return solutions({ domains: links.map(() => 7), checks }, 2, undefined, budget);
}
export function make(level: Level, random: Random): Puzzle {
  const { size, islands: wanted } = LEVELS[level];
  return until(() => {
    const spots = [{ x: Math.floor(random() * size), y: Math.floor(random() * size) }];
    const built: { a: number; b: number; n: number }[] = [];
    const used = new Set<number>();
    const key = (x: number, y: number) => y * size + x;
    used.add(key(spots[0].x, spots[0].y));
    for (let tries = 0; tries < 400 && spots.length < wanted; tries++) {
      const a = Math.floor(random() * spots.length);
      const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(random() * 4)];
      const far = 2 + Math.floor(random() * (size / 2 - 0.5));
      const [x, y] = [spots[a].x + dx * far, spots[a].y + dy * far];
      if (x < 0 || y < 0 || x >= size || y >= size) continue;
      const way = Array.from({ length: far }, (_, k) => key(spots[a].x + dx * (k + 1), spots[a].y + dy * (k + 1)));
      if (way.some((k) => used.has(k))) continue;
      // Islands right next to each other leave no room for a bridge.
      if (spots.some((s) => Math.abs(s.x - x) + Math.abs(s.y - y) === 1)) continue;
      way.forEach((k) => used.add(k));
      built.push({ a, b: spots.length, n: random() < 0.42 ? 2 : 1 });
      spots.push({ x, y });
    }
    if (spots.length < wanted) return null;
    const order = [...spots.keys()].sort((i, j) => key(spots[i].x, spots[i].y) - key(spots[j].x, spots[j].y));
    const islands = order.map((i) => ({ ...spots[i], n: 0 }));
    const links = pairs(islands);
    const count = links.map(([a, b]) => built.find((l) => (l.a === order[a] && l.b === order[b]) || (l.b === order[a] && l.a === order[b]))?.n ?? 0);
    // Some more bridges between neighbours close a few rings.
    const cross = crossings(islands, links);
    links.forEach((_, i) => {
      if (!count[i] && random() < 0.35 && !cross.some(([a, b]) => (a === i && count[b]) || (b === i && count[a]))) count[i] = random() < 0.3 ? 2 : 1;
    });
    links.forEach(([a, b], i) => {
      islands[a].n += count[i];
      islands[b].n += count[i];
    });
    return answers(islands, 150)?.length === 1 ? { size, islands, solution: count } : null;
  });
}
export const total = (p: Puzzle, links: [number, number][], s: number[], i: number): number => links.reduce((sum, link, k) => sum + (link.includes(i) ? s[k] : 0), 0);
export const solved = (p: Puzzle, s: number[]): boolean => {
  const links = pairs(p.islands);
  return p.islands.every(({ n }, i) => total(p, links, s, i) === n) && joined(p.islands.length, links, (i) => s[i] > 0);
};
