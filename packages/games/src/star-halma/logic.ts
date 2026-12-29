import { next, other, range, type Duel, type Move, type Side } from '../boards/duel.ts';

/** Holes in each row of the star. */
const ROWS = [1, 2, 3, 4, 13, 12, 11, 10, 9, 10, 11, 12, 13, 4, 3, 2, 1];
const H = 0.87;
/** Coordinates in half steps, so that neighbours in a row are two apart. */
const HOLES = ROWS.flatMap((n, y) => range(n, (i) => ({ x: 12 - (n - 1) + i * 2, y })));
const INDEX = new Map(HOLES.map((q, i) => [q.x + q.y * 100, i]));
const DIRS = [[2, 0], [-2, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const STEP = HOLES.map((q) => DIRS.map(([dx, dy]) => INDEX.get(q.x + dx + (q.y + dy) * 100) ?? -1));
export const MEN = 10;
/** Side 1 starts at the bottom and wants the top corner. */
const goal = (i: number, side: Side) => (side === 1 ? i < MEN : i >= HOLES.length - MEN);
/** Way still to go to the far corner. */
const left = (i: number, side: Side) => {
  const { x, y } = HOLES[i];
  return (side === 1 ? y : 16 - y) * 10 + Math.abs(x - 12) * 2;
};
const FAR = ([1, 2] as Side[]).map((side) => HOLES.map((_, i) => left(i, side)));

export const game: Duel = {
  width: 13,
  height: 16 * H + 1,
  cells: HOLES.map((q) => ({ x: q.x / 2, y: q.y * H })),
  art: `${[[0, 0, 24], [0, 1, 24]].map(([, flip]) => { const y = (v: number) => (flip ? 16 - v : v) * H + 0.5; return `<path d="M6.5 ${y(-0.3)}L12.8 ${y(12.2)}H.2z" fill="var(--sq)" stroke="var(--sq)" stroke-width=".5" stroke-linejoin="round"/>`; }).join('')}${HOLES.map((q) => `<circle cx="${q.x / 2 + 0.5}" cy="${q.y * H + 0.5}" r=".3" fill="var(--sq2)"/>`).join('')}`,
  open: () => ({ b: HOLES.map((_, i) => (goal(i, 1) ? 2 : goal(i, 2) ? 1 : 0)), turn: 1, n: { t: 0 } }),
  moves(p) {
    const out: Move[] = [];
    p.b.forEach((v, i) => {
      if (v !== p.turn) return;
      const ends = new Set<number>();
      for (const to of STEP[i]) if (to >= 0 && !p.b[to]) ends.add(to);
      const jumps = new Set([i]);
      for (const from of jumps) {
        for (let d = 0; d < 6; d++) {
          const over = STEP[from][d];
          const to = over < 0 || !p.b[over] || over === i ? -1 : STEP[over][d];
          if (to >= 0 && !p.b[to]) jumps.add(to);
        }
      }
      jumps.delete(i);
      for (const to of jumps) ends.add(to);
      // A piece that has arrived may move inside the corner but not leave it.
      for (const to of ends) if (!goal(i, v as Side) || goal(to, v as Side)) out.push({ path: [i, to] });
    });
    const gain = (m: Move) => FAR[p.turn - 1][m.path[0]] - FAR[p.turn - 1][m.path[1]];
    return out.sort((a, b) => gain(b) - gain(a));
  },
  play(p, move) {
    const q = next(p, undefined, { t: p.n.t + 1 });
    q.b[move.path[0]] = 0;
    q.b[move.path[1]] = p.turn;
    return q;
  },
  result(p) {
    const last = other(p.turn);
    // A corner counts as reached when it is full and at least one piece in it is your own.
    let [full, own] = [true, false];
    for (let i = 0; i < p.b.length && full; i++) if (goal(i, last)) {
      if (!p.b[i]) full = false;
      if (p.b[i] === last) own = true;
    }
    return full && own ? last : p.n.t > 400 ? 0 : null;
  },
  worth(p) {
    let sum = 0;
    const back = [0, 0];
    p.b.forEach((v, i) => {
      if (!v) return;
      const d = FAR[v - 1][i];
      back[v - 1] = Math.max(back[v - 1], d);
      sum += v === 1 ? d : -d;
    });
    // Nobody may be left behind.
    return sum + (back[0] - back[1]) * 0.7;
  },
  depth: { easy: 1, medium: 1, hard: 3 },
  look: (p, i) => ({ c: p.b[i] ? `s${p.b[i]}` : '' }),
  tally: (p, side) => p.b.filter((v, i) => v === side && goal(i, side)).length,
};
