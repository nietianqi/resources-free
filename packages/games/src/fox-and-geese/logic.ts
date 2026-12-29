import { ALL, count, near, next, range, type Duel, type Move } from '../boards/duel.ts';

export const GEESE = 15;
/** With fewer geese the fox cannot be locked in any more. */
export const FEW = 6;
export const QUIET = 80;
const ON = range(49, (i) => (i % 7 > 1 && i % 7 < 5) || (i > 13 && i < 35));
const SPOTS = range(49, (i) => i).filter((i) => ON[i]);
/** Diagonal lines run only through every other point. */
const ways = (i: number) => (i % 2 === 0 ? ALL : ALL.slice(0, 4));
const go = (i: number, dx: number, dy: number) => {
  const to = near(i, dx, dy, 7, 7);
  return to >= 0 && ON[to] ? to : -1;
};
const line = SPOTS.flatMap((i) => ways(i).filter(([dx, dy]) => (dx > 0 || (!dx && dy > 0)) && go(i, dx, dy) >= 0).map(([dx, dy]) => `M${(i % 7) + 0.5} ${Math.floor(i / 7) + 0.5}l${dx} ${dy}`)).join('');

/** Side 1 has the geese, side 2 the fox. Cells are the 33 points of the cross. */
export const game: Duel = {
  width: 7,
  height: 7,
  cells: SPOTS.map((i) => ({ x: i % 7, y: Math.floor(i / 7) })),
  art: `<path d="${line}" fill="none" stroke="var(--line)" stroke-width=".07"/>`,
  // The geese stand in the three lower rows and at both ends of the middle row, the fox in the middle.
  open: () => ({ b: SPOTS.map((i) => (i === 24 ? 2 : i > 27 || i === 21 || i === 27 ? 1 : 0)), turn: 1, n: { q: 0 } }),
  moves(p) {
    const full = Array<number>(49).fill(-1);
    SPOTS.forEach((i, k) => (full[i] = p.b[k]));
    const at = (i: number) => SPOTS.indexOf(i);
    const out: Move[] = [];
    if (p.turn === 1) {
      SPOTS.forEach((i, k) => {
        if (p.b[k] !== 1) return;
        for (const [dx, dy] of ways(i)) {
          const to = go(i, dx, dy);
          if (dy <= 0 && to >= 0 && !full[to]) out.push({ path: [k, at(to)] });
        }
      });
      return out;
    }
    const start = SPOTS[p.b.indexOf(2)];
    for (const [dx, dy] of ways(start)) {
      const to = go(start, dx, dy);
      if (to >= 0 && !full[to]) out.push({ path: [at(start), at(to)] });
    }
    const jump = (i: number, path: number[], take: number[]) => {
      for (const [dx, dy] of ways(i)) {
        const over = go(i, dx, dy);
        const to = over < 0 ? -1 : go(over, dx, dy);
        if (to < 0 || full[over] !== 1 || take.includes(at(over)) || (full[to] && to !== start)) continue;
        const [way, taken] = [[...path, at(to)], [...take, at(over)]];
        out.push({ path: way, take: taken });
        if (taken.length < 5) jump(to, way, taken);
      }
    };
    jump(start, [at(start)], []);
    return out;
  },
  play(p, move) {
    const q = next(p, undefined, { q: move.take ? 0 : p.n.q + 1 });
    q.b[move.path[0]] = 0;
    for (const i of move.take ?? []) q.b[i] = 0;
    q.b[move.path[move.path.length - 1]] = p.turn;
    return q;
  },
  result: (p) => (count(p.b, 1) < FEW ? 2 : p.n.q >= QUIET ? 0 : null),
  worth(p) {
    const fox = SPOTS[p.b.indexOf(2)];
    let sum = -100 * count(p.b, 1);
    // Room for the fox, counted by the points it can still walk to.
    const seen = new Set([fox]);
    for (const i of seen) for (const [dx, dy] of ways(i)) {
      const to = go(i, dx, dy);
      if (to >= 0 && !p.b[SPOTS.indexOf(to)]) seen.add(to);
    }
    sum += seen.size * 9;
    // Geese are strong side by side and close to the fox.
    SPOTS.forEach((i, k) => {
      if (p.b[k] !== 1) return;
      const [l, r] = [go(i, -1, 0), go(i, 1, 0)];
      if (l < 0 || p.b[SPOTS.indexOf(l)] === 1) sum -= 3;
      if (r < 0 || p.b[SPOTS.indexOf(r)] === 1) sum -= 3;
      sum -= (6 - Math.floor(i / 7)) * 2;
    });
    return sum - Math.floor(fox / 7) * -4;
  },
  depth: { easy: 1, medium: 3, hard: 7 },
  look: (p, i) => ({ c: p.b[i] ? `s${p.b[i]}` : '', t: p.b[i] === 2 ? '🦊' : p.b[i] ? '🪿' : '' }),
  tally: (p, side) => (side === 1 ? count(p.b, 1) : GEESE - count(p.b, 1)),
};
