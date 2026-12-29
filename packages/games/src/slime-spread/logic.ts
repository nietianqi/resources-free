import { ALL, count, near, next, other, range, squares, type Duel, type Move } from '../boards/duel.ts';

export const SIZE = 7;
const S = SIZE;
const ONE = range(S * S, (i) => ALL.map(([dx, dy]) => near(i, dx, dy, S, S)).filter((k) => k >= 0));
const TWO = range(S * S, (i) => range(25, (k) => [(k % 5) - 2, Math.floor(k / 5) - 2]).filter(([x, y]) => Math.max(Math.abs(x), Math.abs(y)) === 2).map(([x, y]) => near(i, x, y, S, S)).filter((k) => k >= 0));

export const game: Duel = {
  width: S,
  height: S,
  cells: squares(S, S),
  open: () => {
    const b = Array<number>(S * S).fill(0);
    [b[0], b[S - 1], b[S * S - 1], b[S * S - S]] = [1, 2, 1, 2];
    // Four stones in the middle keep both sides apart.
    for (const i of [17, 23, 25, 31]) b[i] = 3;
    return { b, turn: 1, n: { q: 0 } };
  },
  moves(p) {
    const out: Move[] = [];
    p.b.forEach((v, i) => {
      if (v !== p.turn) return;
      for (const to of ONE[i]) if (!p.b[to]) out.push({ path: [i, to] });
      for (const to of TWO[i]) if (!p.b[to]) out.push({ path: [i, to] });
    });
    return out.length ? out : [{ path: [], name: 'pass' }];
  },
  // Growing gives the same result from every neighbour, so one of them is enough to look ahead.
  fast(p) {
    const seen = new Set<number>();
    return game.moves(p).filter(({ path: [from, to] }) => {
      if (from === undefined || !ONE[from].includes(to)) return true;
      if (seen.has(to)) return false;
      seen.add(to);
      return true;
    });
  },
  play(p, move) {
    if (!move.path.length) return next(p);
    const [from, to] = move.path;
    const q = next(p, undefined, { q: p.n.q });
    if (!ONE[from].includes(to)) {
      q.b[from] = 0;
      q.n.q++;
    } else q.n.q = 0;
    q.b[to] = p.turn;
    for (const i of ONE[to]) if (q.b[i] === other(p.turn)) q.b[i] = p.turn;
    return q;
  },
  result(p) {
    const [a, z] = [count(p.b, 1), count(p.b, 2)];
    if (!a) return 2;
    if (!z) return 1;
    const open = p.b.some((v, i) => !v && [...ONE[i], ...TWO[i]].some((k) => p.b[k] === 1 || p.b[k] === 2));
    return open && p.n.q < 40 ? null : a === z ? 0 : a > z ? 1 : 2;
  },
  worth(p) {
    let sum = 0;
    p.b.forEach((v, i) => {
      if (v !== 1 && v !== 2) return;
      // Pieces next to free squares can be turned.
      const loose = ONE[i].filter((k) => !p.b[k]).length;
      sum += (v === 2 ? 1 : -1) * (100 - loose * 6);
    });
    return sum;
  },
  depth: { easy: 1, medium: 1, hard: 3 },
  look: (p, i) => ({ c: `${p.b[i] === 3 ? 'stone' : p.b[i] ? `s${p.b[i]}` : ''} ${(Math.floor(i / S) + i) % 2 ? 'alt' : ''}` }),
  tally: (p, side) => count(p.b, side),
};
