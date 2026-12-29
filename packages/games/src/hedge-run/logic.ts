import { near, next, other, range, STRAIGHT, type Cell, type Duel, type Move, type Side } from '../boards/duel.ts';

export const SIZE = 7;
export const HEDGES = 7;
const S = SIZE;
const W = S - 1;
const GAP = 0.36;
const N = S * S;
/** A hedge is two squares long. 0 to 35 lie below a row, 36 to 71 stand right of a column. */
const wall = (x: number, y: number, up: boolean) => N + (up ? W * W : 0) + y * W + x;
const step = 1 + GAP;
const CELLS: Cell[] = [
  ...range(N, (i) => ({ x: (i % S) * step, y: Math.floor(i / S) * step, kind: 'sq' })),
  ...range(W * W, (k) => ({ x: (k % W) * step, y: Math.floor(k / W) * step + 1, h: GAP, kind: 'gap flat' })),
  ...range(W * W, (k) => ({ x: (k % W) * step + 1, y: Math.floor(k / W) * step, w: GAP, kind: 'gap tall' })),
];
/** For each square and direction the two hedges that would block the way. */
const BLOCK = range(N, (i) => STRAIGHT.map(([dx, dy]) => {
  const [x, y] = [i % S, Math.floor(i / S)];
  const list: number[] = [];
  if (dy) for (const a of [x - 1, x]) { const row = dy < 0 ? y - 1 : y; if (a >= 0 && a < W && row >= 0 && row < W) list.push(wall(a, row, false)); }
  else for (const a of [y - 1, y]) { const col = dx < 0 ? x - 1 : x; if (a >= 0 && a < W && col >= 0 && col < W) list.push(wall(col, a, true)); }
  return { to: near(i, dx, dy, S, S), list };
}));
const goal = (i: number, side: Side) => (side === 1 ? i < S : i >= N - S);
const free = (b: number[], i: number, d: number) => { const { to, list } = BLOCK[i][d]; return to >= 0 && !(list[0] && b[list[0]]) && !(list[1] && b[list[1]]) ? to : -1; };

/** Fewest steps to the far row, ignoring the other piece. 99 when there is no way. */
export function way(b: number[], side: Side): number {
  const seen = new Uint8Array(N);
  let edge = [b.indexOf(side)];
  seen[edge[0]] = 1;
  for (let d = 0; edge.length; d++) {
    const more: number[] = [];
    for (const i of edge) {
      if (goal(i, side)) return d;
      for (let k = 0; k < 4; k++) {
        const to = free(b, i, k);
        if (to < 0 || seen[to]) continue;
        seen[to] = 1;
        more.push(to);
      }
    }
    edge = more;
  }
  return 99;
}
function clash(b: number[], w: number): boolean {
  const up = w >= N + W * W;
  const k = (w - N) % (W * W);
  const [x, y] = [k % W, Math.floor(k / W)];
  if (b[w] || b[wall(x, y, !up)]) return true;
  return up ? (y > 0 && !!b[w - W]) || (y < W - 1 && !!b[w + W]) : (x > 0 && !!b[w - 1]) || (x < W - 1 && !!b[w + 1]);
}
export const game: Duel = {
  width: S + W * GAP,
  height: S + W * GAP,
  cells: CELLS,
  open: () => {
    const b = Array<number>(CELLS.length).fill(0);
    b[N - 4] = 1;
    b[3] = 2;
    return { b, turn: 1, n: { h1: HEDGES, h2: HEDGES, t: 0 } };
  },
  moves(p) {
    const at = p.b.indexOf(p.turn);
    const foe = p.b.indexOf(other(p.turn));
    const out: Move[] = [];
    for (let d = 0; d < 4; d++) {
      const to = free(p.b, at, d);
      if (to < 0) continue;
      if (to !== foe) {
        out.push({ path: [to] });
        continue;
      }
      // Face to face: jump over, or to the side when the way behind is closed.
      const over = free(p.b, foe, d);
      if (over >= 0) out.push({ path: [over] });
      else for (let k = 0; k < 4; k++) {
        const side = free(p.b, foe, k);
        if (side >= 0 && side !== at) out.push({ path: [side] });
      }
    }
    if (p.n[`h${p.turn}`]) {
      const b = [...p.b];
      for (let w = N; w < CELLS.length; w++) {
        if (clash(b, w)) continue;
        // Nobody may be locked in.
        b[w] = p.turn;
        if (way(b, 1) < 99 && way(b, 2) < 99) out.push({ path: [w] });
        b[w] = 0;
      }
    }
    return out;
  },
  play(p, move) {
    const q = next(p, undefined, { ...p.n, t: p.n.t + 1 });
    const to = move.path[0];
    if (to < N) q.b[q.b.indexOf(p.turn)] = 0;
    else q.n[`h${p.turn}`]--;
    q.b[to] = p.turn;
    return q;
  },
  result: (p) => (goal(p.b.indexOf(1), 1) ? 1 : goal(p.b.indexOf(2), 2) ? 2 : p.n.t > 200 ? 0 : null),
  worth: (p) => (way(p.b, 1) - way(p.b, 2)) * 100 + (p.n.h2 - p.n.h1) * 25 + (p.turn === 2 ? 40 : -40),
  depth: { easy: 1, medium: 1, hard: 3 },
  look: (p, i) => ({ c: p.b[i] ? (i < N ? `s${p.b[i]}` : 'hedge') : i < S ? 'far1' : i >= N - S && i < N ? 'far2' : '' }),
  tally: (p, side) => p.n[`h${side}`],
};
