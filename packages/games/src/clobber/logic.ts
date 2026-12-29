import { count, near, next, other, squares, STRAIGHT, type Duel, type Move } from '../boards/duel.ts';

export const W = 6;
export const H = 5;
export const game: Duel = {
  width: W,
  height: H,
  cells: squares(W, H),
  open: () => ({ b: Array.from({ length: W * H }, (_, i) => ((Math.floor(i / W) + i) % 2 ? 2 : 1)), turn: 1, n: {} }),
  moves(p) {
    const foe = other(p.turn);
    const out: Move[] = [];
    p.b.forEach((v, i) => {
      if (v !== p.turn) return;
      for (const [dx, dy] of STRAIGHT) {
        const to = near(i, dx, dy, W, H);
        if (to >= 0 && p.b[to] === foe) out.push({ path: [i, to], take: [to] });
      }
    });
    return out;
  },
  play(p, move) {
    const q = next(p);
    q.b[move.path[0]] = 0;
    q.b[move.path[1]] = p.turn;
    return q;
  },
  result: () => null,
  /** Pieces that can still strike matter, lone ones do not. */
  worth(p) {
    let sum = 0;
    p.b.forEach((v, i) => {
      if (!v) return;
      const n = STRAIGHT.filter(([dx, dy]) => { const k = near(i, dx, dy, W, H); return k >= 0 && p.b[k] && p.b[k] !== v; }).length;
      if (n) sum += (v === 2 ? 1 : -1) * (12 - n * 2);
    });
    return sum + (p.turn === 2 ? 4 : -4);
  },
  depth: { easy: 1, medium: 4, hard: 9 },
  look: (p, i) => ({ c: `${p.b[i] ? `s${p.b[i]}` : ''} ${(Math.floor(i / W) + i) % 2 ? 'alt' : ''}` }),
  tally: (p, side) => count(p.b, side),
};
