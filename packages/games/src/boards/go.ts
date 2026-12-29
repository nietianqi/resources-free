import { near, range, STRAIGHT, type Side } from './duel.ts';

export const SIZE = 9;
export const NEXT = range(SIZE * SIZE, (i) => STRAIGHT.map(([dx, dy]) => near(i, dx, dy, SIZE, SIZE)).filter((k) => k >= 0));
const DIAGONAL = range(SIZE * SIZE, (i) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([dx, dy]) => near(i, dx, dy, SIZE, SIZE)).filter((k) => k >= 0));

/** The stones connected to i and their free neighbours. */
export function group(b: number[], i: number): { stones: number[]; free: number[] } {
  const stones = [i];
  const seen = new Set(stones);
  const free: number[] = [];
  for (let n = 0; n < stones.length; n++) for (const k of NEXT[stones[n]]) {
    if (seen.has(k)) continue;
    if (b[k] === 0) free.push(k);
    else if (b[k] !== b[i]) continue;
    else stones.push(k);
    seen.add(k);
  }
  return { stones, free };
}
const mark = new Int32Array(SIZE * SIZE);
let run = 0;
const stack = new Int32Array(SIZE * SIZE);
/** Whether the group on i has a free neighbour other than `not`. Fast, for the many games the computer plays. */
export function breathes(b: number[], i: number, not = -1): boolean {
  run++;
  let top = 1;
  stack[0] = i;
  mark[i] = run;
  while (top) {
    const at = stack[--top];
    for (const k of NEXT[at]) {
      if (b[k] === 0) {
        if (k !== not) return true;
      } else if (b[k] === b[i] && mark[k] !== run) {
        mark[k] = run;
        stack[top++] = k;
      }
    }
  }
  return false;
}
/** Puts a stone and takes dead ones off. Returns the stones taken, or null when the move would be suicide. */
export function place(b: number[], i: number, side: Side): number[] | null {
  b[i] = side;
  const taken: number[] = [];
  for (const k of NEXT[i]) {
    if (!b[k] || b[k] === side || breathes(b, k)) continue;
    const { stones } = group(b, k);
    for (const s of stones) b[s] = 0;
    taken.push(...stones);
  }
  if (!taken.length && !breathes(b, i)) {
    b[i] = 0;
    return null;
  }
  return taken;
}
/** A point that is one of the side's own eyes. */
export function eye(b: number[], i: number, side: Side): boolean {
  for (const k of NEXT[i]) if (b[k] !== side) return false;
  let bad = 0;
  for (const k of DIAGONAL[i]) if (b[k] && b[k] !== side) bad++;
  return bad < (DIAGONAL[i].length < 4 ? 1 : 2);
}
/** Stones plus surrounded points of each side. */
export function area(b: number[]): [number, number] {
  const sum: [number, number] = [0, 0];
  const seen = new Set<number>();
  b.forEach((v, i) => {
    if (v) return void sum[v - 1]++;
    if (seen.has(i)) return;
    const open = [i];
    const edge = new Set<number>();
    seen.add(i);
    for (let n = 0; n < open.length; n++) for (const k of NEXT[open[n]]) {
      if (b[k]) edge.add(b[k]);
      else if (!seen.has(k)) {
        seen.add(k);
        open.push(k);
      }
    }
    if (edge.size === 1) sum[[...edge][0] - 1] += open.length;
  });
  return sum;
}
const at = (i: number) => `${(i % SIZE) + 0.5} ${Math.floor(i / SIZE) + 0.5}`;
export const art = `<rect width="9" height="9" fill="var(--sq)"/><path d="${range(9, (k) => `M.5 ${k + 0.5}h8M${k + 0.5} .5v8`).join('')}" stroke="var(--line)" stroke-width=".035"/>${[20, 24, 40, 56, 60].map((i) => `<circle cx="${at(i).split(' ')[0]}" cy="${at(i).split(' ')[1]}" r=".09" fill="var(--line)"/>`).join('')}`;
export const points = range(SIZE * SIZE, (i) => ({ x: i % SIZE, y: Math.floor(i / SIZE), kind: 'spot point' }));
