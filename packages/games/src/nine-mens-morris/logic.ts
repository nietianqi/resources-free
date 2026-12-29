import { count, next, other, range, type Duel, type Move, type Position } from '../boards/duel.ts';

export const MEN = 9;
export const QUIET = 60;
/** Three squares inside each other, clockwise from the top left corner. */
const XY = range(24, (i) => {
  const ring = Math.floor(i / 8);
  const [x, y] = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]][i % 8];
  return [3 + x * (3 - ring), 3 + y * (3 - ring)];
});
export const NEXT: number[][] = range(24, (i) => {
  const ring = i - (i % 8);
  const list = [ring + ((i + 1) % 8), ring + ((i + 7) % 8)];
  if (i % 2) {
    if (i >= 8) list.push(i - 8);
    if (i < 16) list.push(i + 8);
  }
  return list;
});
export const MILLS: number[][] = [
  ...[0, 8, 16].flatMap((ring) => [0, 2, 4, 6].map((k) => [ring + k, ring + k + 1, ring + ((k + 2) % 8)])),
  ...[1, 3, 5, 7].map((k) => [k, k + 8, k + 16]),
];
const OF = range(24, (i) => MILLS.filter((mill) => mill.includes(i)));
const closed = (b: number[], i: number) => OF[i].some((mill) => mill.every((c) => b[c] === b[i]));

export const game: Duel = {
  width: 7,
  height: 7,
  cells: XY.map(([x, y]) => ({ x, y })),
  art: `<path d="${[0, 1, 2].map((k) => `M${k + 0.5} ${k + 0.5}H${6.5 - k}V${6.5 - k}H${k + 0.5}z`).join('')}M3.5 .5v2M3.5 4.5v2M.5 3.5h2M4.5 3.5h2" fill="none" stroke="var(--line)" stroke-width=".09"/>`,
  open: () => ({ b: Array<number>(24).fill(0), turn: 1, n: { h1: MEN, h2: MEN, q: 0 } }),
  moves(p) {
    const { b, turn } = p;
    const hand = p.n[`h${turn}`];
    const foe = other(turn);
    const steps: number[][] = [];
    if (hand) b.forEach((v, i) => !v && steps.push([i]));
    else {
      const fly = count(b, turn) === 3;
      b.forEach((v, i) => {
        if (v !== turn) return;
        for (const to of fly ? range(24, (k) => k) : NEXT[i]) if (!b[to]) steps.push([i, to]);
      });
    }
    const out: Move[] = [];
    for (const path of steps) {
      const to = path[path.length - 1];
      const after = [...b];
      if (path.length > 1) after[path[0]] = 0;
      after[to] = turn;
      if (!closed(after, to)) {
        out.push({ path });
        continue;
      }
      const theirs = range(24, (i) => i).filter((i) => b[i] === foe);
      const free = theirs.filter((i) => !closed(b, i));
      const list = free.length ? free : theirs;
      if (!list.length) out.push({ path });
      for (const i of list) out.push({ path: [...path, i], take: [i] });
    }
    return out;
  },
  play(p, move) {
    const q = next(p, undefined, { ...p.n });
    const placing = p.n[`h${p.turn}`] > 0;
    if (placing) q.n[`h${p.turn}`]--;
    else q.b[move.path[0]] = 0;
    q.b[move.path[placing ? 0 : 1]] = p.turn;
    q.n.q = placing || move.take ? 0 : p.n.q + 1;
    for (const i of move.take ?? []) q.b[i] = 0;
    return q;
  },
  result(p) {
    for (const side of [1, 2] as const) if (count(p.b, side) + p.n[`h${side}`] < 3) return other(side);
    return p.n.q >= QUIET ? 0 : null;
  },
  worth(p) {
    let sum = 100 * (count(p.b, 2) + p.n.h2 - count(p.b, 1) - p.n.h1);
    for (const mill of MILLS) {
      const [a, z] = [mill.filter((i) => p.b[i] === 1).length, mill.filter((i) => p.b[i] === 2).length];
      if (!a) sum += [0, 1, 14, 22][z];
      if (!z) sum -= [0, 1, 14, 22][a];
    }
    p.b.forEach((v, i) => {
      if (v) for (const k of NEXT[i]) if (!p.b[k]) sum += v === 2 ? 4 : -4;
    });
    return sum;
  },
  depth: { easy: 1, medium: 2, hard: 5 },
  look: (p: Position, i) => ({ c: p.b[i] ? `s${p.b[i]}` : '' }),
  tally: (p, side) => count(p.b, side) + p.n[`h${side}`],
};
