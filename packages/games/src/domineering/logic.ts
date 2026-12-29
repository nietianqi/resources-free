import { next, squares, type Duel, type Side } from '../boards/duel.ts';

export const SIZE = 8;
const S = SIZE;
/** Side 1 places upright, side 2 lying dominoes. The cell is the upper or the left half. */
const fits = (b: number[], i: number, side: Side) => !b[i] && (side === 1 ? i < S * (S - 1) && !b[i + S] : i % S < S - 1 && !b[i + 1]);

/** 1 upper half, 3 lower half, 2 left half, 4 right half. */
export const game: Duel = {
  width: S,
  height: S,
  cells: squares(S, S),
  open: () => ({ b: Array<number>(S * S).fill(0), turn: 1, n: {} }),
  moves: (p) => p.b.flatMap((_, i) => (fits(p.b, i, p.turn) ? [{ path: [i] }] : [])),
  play(p, move) {
    const q = next(p);
    const i = move.path[0];
    q.b[i] = p.turn;
    q.b[i + (p.turn === 1 ? S : 1)] = p.turn + 2;
    return q;
  },
  result: () => null,
  worth(p) {
    const b = p.b;
    const free = (x: number, y: number) => x >= 0 && y >= 0 && x < S && y < S && !b[y * S + x];
    let sum = 0;
    // Places count twice when the other side can no longer spoil them.
    for (let i = 0; i < S * S; i++) {
      const [x, y] = [i % S, Math.floor(i / S)];
      if (fits(b, i, 1)) sum -= 4 + ([y, y + 1].every((v) => !free(x - 1, v) && !free(x + 1, v)) ? 9 : 0);
      if (fits(b, i, 2)) sum += 4 + ([x, x + 1].every((v) => !free(v, y - 1) && !free(v, y + 1)) ? 9 : 0);
    }
    return sum;
  },
  depth: { easy: 1, medium: 1, hard: 6 },
  look: (p, i) => ({ c: ['', 's1 up', 's2 left', 's1 low', 's2 right'][p.b[i]] + ((Math.floor(i / S) + i) % 2 ? ' alt' : '') }),
  tally: (p, side) => game.moves({ ...p, turn: side }).length,
};
