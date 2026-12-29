import { near, next, range, squares, type Duel } from '../boards/duel.ts';

const S = 6;
/** All rows of five on the 6 x 6 board. */
export const LINES = range(36, (i) => i).flatMap((i) => [[1, 0], [0, 1], [1, 1], [-1, 1]].map(([dx, dy]) => range(5, (k) => near(i, dx * k, dy * k, S, S))).filter((line) => line.every((k) => k >= 0)));
export const made = (b: number[]) => LINES.find((line) => b[line[0]] && line.every((i) => b[i] === b[line[0]]));

/** Side 1 is Order and wants five in a row, side 2 is Chaos and prevents it. Both may use both signs. */
export const game: Duel = {
  width: S,
  height: S,
  cells: squares(S, S),
  open: () => ({ b: Array<number>(36).fill(0), turn: 1, n: {} }),
  moves: (p) => p.b.flatMap((v, i) => (v ? [] : [{ path: [i], name: '✕' }, { path: [i], name: '○' }])),
  play(p, move) {
    const q = next(p);
    q.b[move.path[0]] = move.name === '✕' ? 1 : 2;
    return q;
  },
  result: (p) => (made(p.b) ? 1 : LINES.some((line) => !(line.some((i) => p.b[i] === 1) && line.some((i) => p.b[i] === 2))) ? null : 2),
  worth(p) {
    let sum = 0;
    for (const line of LINES) {
      let [a, z] = [0, 0];
      for (const i of line) if (p.b[i] === 1) a++;
      else if (p.b[i] === 2) z++;
      if (!a || !z) sum -= [1, 2, 7, 30, 400][Math.min(4, a + z)];
    }
    return sum;
  },
  depth: { easy: 1, medium: 2, hard: 4 },
  look(p, i) {
    return { c: `${p.b[i] ? `m${p.b[i]}` : ''} ${(Math.floor(i / S) + i) % 2 ? 'alt' : ''} ${made(p.b)?.includes(i) ? 'won' : ''}`, t: ['', '✕', '○'][p.b[i]] };
  },
};
