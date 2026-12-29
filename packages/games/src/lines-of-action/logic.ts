import { ALL, near, next, other, range, squares, type Duel, type Move, type Side } from '../boards/duel.ts';

const S = 8;
export function groups(b: number[], side: Side): number {
  const seen = new Set<number>();
  let n = 0;
  b.forEach((v, i) => {
    if (v !== side || seen.has(i)) return;
    n++;
    const open = [i];
    seen.add(i);
    while (open.length) {
      const at = open.pop()!;
      for (const [dx, dy] of ALL) {
        const k = near(at, dx, dy, S, S);
        if (k >= 0 && b[k] === side && !seen.has(k)) {
          seen.add(k);
          open.push(k);
        }
      }
    }
  });
  return n;
}
/** Far apart pieces cost, a piece in the middle helps. */
function spread(b: number[], side: Side): number {
  const own = range(64, (i) => i).filter((i) => b[i] === side);
  const x = own.reduce((s, i) => s + (i % S), 0) / own.length;
  const y = own.reduce((s, i) => s + (i >> 3), 0) / own.length;
  return own.reduce((s, i) => s + Math.max(Math.abs((i % S) - x), Math.abs((i >> 3) - y)), 0) / own.length;
}
export const game: Duel = {
  width: S,
  height: S,
  cells: squares(S, S),
  open: () => ({ b: range(64, (i) => { const [x, y] = [i % S, i >> 3]; return (y === 0 || y === 7) && x > 0 && x < 7 ? 1 : (x === 0 || x === 7) && y > 0 && y < 7 ? 2 : 0; }), turn: 1, n: { t: 0 } }),
  moves(p) {
    const out: Move[] = [];
    p.b.forEach((v, i) => {
      if (v !== p.turn) return;
      for (let d = 0; d < 8; d++) {
        const [dx, dy] = ALL[d];
        // A piece moves exactly as many squares as there are pieces on the whole line.
        let n = 1;
        for (const sign of [1, -1]) for (let k = near(i, dx * sign, dy * sign, S, S); k >= 0; k = near(k, dx * sign, dy * sign, S, S)) if (p.b[k]) n++;
        const to = near(i, dx * n, dy * n, S, S);
        if (to < 0 || p.b[to] === v) continue;
        let free = true;
        for (let s = 1; s < n && free; s++) if (p.b[near(i, dx * s, dy * s, S, S)] === other(p.turn)) free = false;
        if (free) out.push(p.b[to] ? { path: [i, to], take: [to] } : { path: [i, to] });
      }
    });
    return out;
  },
  play(p, move) {
    const q = next(p, undefined, { t: p.n.t + 1 });
    q.b[move.path[0]] = 0;
    q.b[move.path[1]] = p.turn;
    return q;
  },
  result(p) {
    const last = other(p.turn);
    if (groups(p.b, last) === 1) return last;
    if (groups(p.b, p.turn) === 1) return p.turn;
    return p.n.t > 200 ? 0 : null;
  },
  worth: (p) => (spread(p.b, 1) - spread(p.b, 2)) * 100 + (groups(p.b, 1) - groups(p.b, 2)) * 18,
  depth: { easy: 1, medium: 2, hard: 4 },
  look: (p, i) => ({ c: `${p.b[i] ? `s${p.b[i]}` : ''} ${((i >> 3) + i) % 2 ? 'alt' : ''}` }),
  tally: (p, side) => groups(p.b, side),
};
