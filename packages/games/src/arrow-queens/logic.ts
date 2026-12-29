import { ALL, near, next, range, squares, type Duel, type Move, type Position, type Side } from '../boards/duel.ts';

export const SIZE = 8;
const S = SIZE;
const RAYS = range(S * S, (i) => ALL.map(([dx, dy]) => {
  const ray: number[] = [];
  for (let k = near(i, dx, dy, S, S); k >= 0; k = near(k, dx, dy, S, S)) ray.push(k);
  return ray;
}));
const slide = (b: number[], from: number, see: (to: number) => void, gone = -1) => {
  for (const ray of RAYS[from]) for (const to of ray) {
    if (b[to] && to !== gone) break;
    see(to);
  }
};
/** Queen moves each side needs to reach every free square. */
function reach(b: number[], side: Side): number[] {
  const dist = Array<number>(S * S).fill(99);
  let edge = range(S * S, (i) => i).filter((i) => b[i] === side);
  for (let d = 1; edge.length && d < 9; d++) {
    const more: number[] = [];
    for (const from of edge) slide(b, from, (to) => {
      if (dist[to] <= d) return;
      dist[to] = d;
      more.push(to);
    });
    edge = more;
  }
  return dist;
}
const top = (moves: Move[], n: number, random: () => number) => (moves.length <= n ? moves : range(n, () => moves[Math.floor(random() * moves.length)]));

/** 1 and 2 are queens, 3 is a burnt square. */
export const game: Duel = {
  width: S,
  height: S,
  cells: squares(S, S),
  open: () => {
    const b = Array<number>(S * S).fill(0);
    for (const i of [2, 5, 16, 23]) b[i] = 2;
    for (const i of [58, 61, 40, 47]) b[i] = 1;
    return { b, turn: 1, n: {} };
  },
  moves(p) {
    const out: Move[] = [];
    p.b.forEach((v, i) => v === p.turn && slide(p.b, i, (to) => slide(p.b, to, (shot) => out.push({ path: [i, to, shot] }), i)));
    return out;
  },
  play(p, move) {
    const q = next(p);
    q.b[move.path[0]] = 0;
    q.b[move.path[1]] = p.turn;
    q.b[move.path[2]] = 3;
    return q;
  },
  result: () => null,
  worth(p) {
    const [a, z] = [reach(p.b, 1), reach(p.b, 2)];
    let sum = 0;
    p.b.forEach((v, i) => {
      if (!v && a[i] !== z[i]) sum += z[i] < a[i] ? 10 : -10;
      if (!v) sum += (z[i] === 1 ? 1 : 0) - (a[i] === 1 ? 1 : 0);
    });
    return sum;
  },
  depth: { easy: 1, medium: 1, hard: 2 },
  think(p, level, random) {
    const sign = p.turn === 2 ? 1 : -1;
    const rate = (q: Position) => sign * game.worth(q);
    const list = top(game.moves(p), { easy: 12, medium: 90, hard: 1500 }[level], random).map((move) => ({ move, value: rate(game.play(p, move)) })).sort((a, b) => b.value - a.value);
    if (level !== 'hard') return list[0].move;
    // The best few moves are checked against the strongest answers.
    const end = performance.now() + 900;
    let best = list[0].move;
    let most = -Infinity;
    for (const { move } of list.slice(0, 10)) {
      const q = game.play(p, move);
      let low = Infinity;
      for (const answer of top(game.moves(q), 250, random)) low = Math.min(low, rate(game.play(q, answer)));
      if (low > most) [best, most] = [move, low];
      if (performance.now() > end) break;
    }
    return best;
  },
  look: (p, i) => ({ c: `${p.b[i] === 3 ? 'burnt' : p.b[i] ? `s${p.b[i]}` : ''} ${(Math.floor(i / S) + i) % 2 ? 'alt' : ''}`, t: p.b[i] && p.b[i] < 3 ? '♛' : '' }),
  tally: (p, side) => range(S * S, (i) => i).filter((i) => !p.b[i] && RAYS[i].some((ray) => p.b[ray.find((k) => p.b[k]) ?? -1] === side)).length,
};
