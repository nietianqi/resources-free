import { ALL, count, near, next, range, type Duel, type Move } from '../boards/duel.ts';

const S = 5;
export const GOATS = 20;
export const EATEN = 5;
export const QUIET = 80;
const ways = (i: number) => (i % 2 === 0 ? ALL : ALL.slice(0, 4));
const LINE = range(25, (i) => ways(i).filter(([dx, dy]) => (dx > 0 || (!dx && dy > 0)) && near(i, dx, dy, S, S) >= 0).map(([dx, dy]) => `M${(i % S) + 0.5} ${Math.floor(i / S) + 0.5}l${dx} ${dy}`).join('')).join('');
const jumps = (b: number[], i: number): Move[] => ways(i).flatMap(([dx, dy]) => {
  const over = near(i, dx, dy, S, S);
  const to = over < 0 ? -1 : near(over, dx, dy, S, S);
  return to >= 0 && b[over] === 1 && !b[to] ? [{ path: [i, to], take: [over] }] : [];
});
const steps = (b: number[], i: number): Move[] => ways(i).flatMap(([dx, dy]) => {
  const to = near(i, dx, dy, S, S);
  return to >= 0 && !b[to] ? [{ path: [i, to] }] : [];
});

/** Side 1 has the goats, side 2 the tigers. n.h goats are still to be placed, n.e were eaten. */
export const game: Duel = {
  width: S,
  height: S,
  cells: range(25, (i) => ({ x: i % S, y: Math.floor(i / S) })),
  art: `<path d="${LINE}" stroke="var(--line)" stroke-width=".05"/>`,
  open: () => ({ b: range(25, (i) => ([0, 4, 20, 24].includes(i) ? 2 : 0)), turn: 1, n: { h: GOATS, e: 0, q: 0 } }),
  moves(p) {
    if (p.turn === 1 && p.n.h) return p.b.flatMap((v, i) => (v ? [] : [{ path: [i] }]));
    return p.b.flatMap((v, i) => (v !== p.turn ? [] : v === 2 ? [...jumps(p.b, i), ...steps(p.b, i)] : steps(p.b, i)));
  },
  play(p, move) {
    const placing = move.path.length === 1;
    const q = next(p, undefined, { h: p.n.h - (placing ? 1 : 0), e: p.n.e + (move.take?.length ?? 0), q: placing || move.take ? 0 : p.n.q + 1 });
    if (!placing) q.b[move.path[0]] = 0;
    for (const i of move.take ?? []) q.b[i] = 0;
    q.b[move.path[move.path.length - 1]] = p.turn;
    return q;
  },
  result: (p) => (p.n.e >= EATEN ? 2 : p.n.q >= QUIET ? 0 : null),
  worth(p) {
    let sum = p.n.e * 150;
    p.b.forEach((v, i) => {
      if (v === 2) {
        const [j, s] = [jumps(p.b, i).length, steps(p.b, i).length];
        sum += j * 45 + s * 5 - (j + s ? 0 : 60);
      } else if (v === 1) {
        const edge = i % S === 0 || i % S === 4 || i < 5 || i > 19;
        if (edge) sum -= 5;
      }
    });
    return sum;
  },
  depth: { easy: 1, medium: 2, hard: 5 },
  quiet: (p) => p.turn === 1 || !p.b.some((v, i) => v === 2 && jumps(p.b, i).length),
  look: (p, i) => ({ c: p.b[i] ? `s${p.b[i]}` : '', t: ['', '🐐', '🐅'][p.b[i]] }),
  tally: (p, side) => (side === 1 ? p.n.h + count(p.b, 1) : p.n.e),
};
