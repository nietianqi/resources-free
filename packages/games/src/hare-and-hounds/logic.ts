import { next, range, type Duel, type Move } from '../boards/duel.ts';

export const STALL = 10;
/** The eleven points: one at each end and three columns of three. */
const XY: [number, number][] = [[0, 1], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2], [3, 0], [3, 1], [3, 2], [4, 1]];
const LINKS: [number, number][] = [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [1, 4], [1, 5], [2, 5], [3, 5], [3, 6], [4, 5], [5, 6], [4, 7], [5, 7], [5, 8], [5, 9], [6, 9], [7, 8], [8, 9], [7, 10], [8, 10], [9, 10]];
export const NEXT = range(11, (i) => LINKS.filter((l) => l.includes(i)).map(([a, b]) => (a === i ? b : a)));
const col = (i: number) => XY[i][0];

/** Side 1 has the three hounds on the left, side 2 the hare on the right. */
export const game: Duel = {
  width: 5,
  height: 3,
  cells: XY.map(([x, y]) => ({ x, y })),
  art: `<path d="${LINKS.map(([a, b]) => `M${XY[a][0] + 0.5} ${XY[a][1] + 0.5}L${XY[b][0] + 0.5} ${XY[b][1] + 0.5}`).join('')}" stroke="var(--line)" stroke-width=".05"/>${XY.map(([x, y]) => `<circle cx="${x + 0.5}" cy="${y + 0.5}" r=".33" fill="var(--sq)"/>`).join('')}`,
  open: () => ({ b: [1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 2], turn: 1, n: { q: 0 } }),
  moves(p) {
    const out: Move[] = [];
    p.b.forEach((v, i) => {
      if (v === p.turn) for (const to of NEXT[i]) if (!p.b[to] && (v === 2 || col(to) >= col(i))) out.push({ path: [i, to] });
    });
    return out;
  },
  play(p, move) {
    const [from, to] = move.path;
    const q = next(p, undefined, { q: p.turn === 2 ? p.n.q : col(from) === col(to) ? p.n.q + 1 : 0 });
    q.b[from] = 0;
    q.b[to] = p.turn;
    return q;
  },
  result(p) {
    const hare = col(p.b.indexOf(2));
    // The hare is free once no hound is left of it, and when the hounds only shuffle up and down.
    return p.n.q >= STALL || p.b.every((v, i) => v !== 1 || col(i) >= hare) ? 2 : null;
  },
  worth: (p) => NEXT[p.b.indexOf(2)].filter((i) => !p.b[i]).length * 10 - col(p.b.indexOf(2)) * 12 + p.b.reduce((s, v, i) => s + (v === 1 ? col(i) : 0), 0),
  depth: { easy: 1, medium: 4, hard: 15 },
  look: (p, i) => ({ c: p.b[i] ? `s${p.b[i]}` : '', t: ['', '🐕', '🐇'][p.b[i]] }),
};
