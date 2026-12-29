import { count, near, next, other, squares, STRAIGHT, type Duel, type Move } from '../boards/duel.ts';

const S = 8;
const MID = [27, 28, 35, 36];

/** Every square starts with a piece. Side 1 has the squares of the first color. */
export const game: Duel = {
  width: S,
  height: S,
  cells: squares(S, S),
  open: () => ({ b: Array.from({ length: S * S }, (_, i) => ((Math.floor(i / S) + i) % 2 ? 2 : 1)), turn: 1, n: { t: 0 } }),
  moves(p) {
    // The first two moves take one piece each off the board, next to each other.
    if (p.n.t === 0) return MID.filter((i) => p.b[i] === 1).map((i) => ({ path: [i] }));
    if (p.n.t === 1) return STRAIGHT.map(([dx, dy]) => near(p.b.indexOf(0), dx, dy, S, S)).map((i) => ({ path: [i] }));
    const foe = other(p.turn);
    const out: Move[] = [];
    p.b.forEach((v, i) => {
      if (v !== p.turn) return;
      for (const [dx, dy] of STRAIGHT) {
        const take: number[] = [];
        for (let at = i; ; ) {
          const over = near(at, dx, dy, S, S);
          const to = over < 0 ? -1 : near(over, dx, dy, S, S);
          if (to < 0 || p.b[over] !== foe || p.b[to]) break;
          take.push(over);
          out.push({ path: [i, to], take: [...take] });
          at = to;
        }
      }
    });
    return out;
  },
  play(p, move) {
    const q = next(p, undefined, { t: p.n.t + 1 });
    q.b[move.path[0]] = 0;
    if (move.path.length > 1) q.b[move.path[1]] = p.turn;
    for (const i of move.take ?? []) q.b[i] = 0;
    return q;
  },
  result: () => null,
  worth(p) {
    const own = game.moves({ ...p, turn: 2 }).length;
    const foe = game.moves({ ...p, turn: 1 }).length;
    return (own - foe) * 20;
  },
  depth: { easy: 1, medium: 2, hard: 5 },
  look: (p, i) => ({ c: `${p.b[i] ? `s${p.b[i]}` : ''} ${(Math.floor(i / S) + i) % 2 ? 'alt' : ''}` }),
  tally: (p, side) => count(p.b, side),
};
