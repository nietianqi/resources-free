import { art, group, place, points, SIZE } from '../boards/go.ts';
import { choose, near, other, range, type Duel, type Move } from '../boards/duel.ts';

const N = SIZE * SIZE;
const AROUND = range(N, (i) => range(25, (k) => near(i, (k % 5) - 2, Math.floor(k / 5) - 2, SIZE, SIZE)).filter((k) => k >= 0));

/** Whoever takes a stone first wins. */
export const game: Duel = {
  width: SIZE,
  height: SIZE,
  cells: points,
  art,
  // Two crossed pairs in the middle bring the stones into contact at once.
  open: () => {
    const b = Array<number>(N).fill(0);
    [b[30], b[31], b[39], b[40]] = [1, 2, 2, 1];
    return { b, turn: 1, n: { won: 0 } };
  },
  moves(p) {
    const out: Move[] = [];
    for (let i = 0; i < N; i++) {
      if (p.b[i]) continue;
      const taken = place([...p.b], i, p.turn);
      if (taken) out.push(taken.length ? { path: [i], take: taken } : { path: [i] });
    }
    return out;
  },
  play(p, move) {
    const b = [...p.b];
    const taken = place(b, move.path[0], p.turn);
    return { b, turn: other(p.turn), n: { won: taken?.length ? p.turn : 0 } };
  },
  result: (p) => (p.n.won as 0 | 1 | 2) || null,
  worth(p) {
    let sum = 0;
    const seen = new Set<number>();
    p.b.forEach((v, i) => {
      if (!v || seen.has(i)) return;
      const { stones, free } = group(p.b, i);
      stones.forEach((s) => seen.add(s));
      const danger = free.length === 1 ? (v === p.turn ? 90 : 400) : free.length === 2 ? 60 : free.length === 3 ? 22 : 40 / free.length / 2;
      sum += (v === 1 ? 1 : -1) * danger;
    });
    return sum;
  },
  depth: { easy: 1, medium: 1, hard: 4 },
  // The computer only looks at points close to stones.
  think: (p, level, random) => choose({ ...game, think: undefined, moves: (q) => game.moves(q).filter((m) => AROUND[m.path[0]].some((k) => q.b[k])) }, p, level === 'easy' ? 'medium' : level, random, level === 'hard' ? 1000 : 400),
  look: (p, i) => ({ c: p.b[i] ? `s${p.b[i]}` : '' }),
};
