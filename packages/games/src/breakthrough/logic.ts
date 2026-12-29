import { count, near, next, other, squares, type Duel, type Move } from '../boards/duel.ts';

/** Side 1 moves up, side 2 down. */
export const game: Duel = {
  width: 8,
  height: 8,
  cells: squares(8, 8),
  open: () => ({ b: Array.from({ length: 64 }, (_, i) => (i < 16 ? 2 : i > 47 ? 1 : 0)), turn: 1, n: {} }),
  moves(p) {
    const dy = p.turn === 1 ? -1 : 1;
    const out: Move[] = [];
    p.b.forEach((v, i) => {
      if (v !== p.turn) return;
      for (const dx of [0, -1, 1]) {
        const to = near(i, dx, dy, 8, 8);
        if (to < 0 || p.b[to] === v || (dx === 0 && p.b[to])) continue;
        out.push(p.b[to] ? { path: [i, to], take: [to] } : { path: [i, to] });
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
  result(p) {
    const last = other(p.turn);
    const row = last === 1 ? 0 : 56;
    return p.b.slice(row, row + 8).includes(last) || !p.b.includes(p.turn) ? last : null;
  },
  worth(p) {
    let sum = 0;
    p.b.forEach((v, i) => {
      if (!v) return;
      const dy = v === 1 ? 1 : -1;
      const far = v === 1 ? 7 - (i >> 3) : i >> 3;
      const held = [-1, 1].some((dx) => { const k = near(i, dx, dy, 8, 8); return k >= 0 && p.b[k] === v; });
      const value = 100 + far * far * 3 + (held ? 9 : 0) + (far === 0 && [1, 2, 5, 6].includes(i % 8) ? 14 : 0);
      sum += v === 2 ? value : -value;
    });
    return sum;
  },
  depth: { easy: 1, medium: 2, hard: 5 },
  quiet: (p) => !p.b.some((v, i) => v === p.turn && [-1, 1].some((dx) => { const k = near(i, dx, v === 1 ? -1 : 1, 8, 8); return k >= 0 && p.b[k] === other(v as 1 | 2); })),
  look: (p, i) => ({ c: `${p.b[i] ? `s${p.b[i]}` : ''} ${((i >> 3) + i) % 2 ? 'alt' : ''}` }),
  tally: (p, side) => count(p.b, side),
};
