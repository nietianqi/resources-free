import { next, range, type Duel, type Move } from '../boards/duel.ts';

export const ROWS = [1, 3, 5, 7];
const CELLS = ROWS.flatMap((n, row) => range(n, (k) => ({ row, k })));
const left = (b: number[]) => ROWS.map((_, row) => CELLS.filter((c, i) => c.row === row && b[i]).length);

/** Whoever takes the last stick loses. A tap takes that stick and all to the right of it. */
export const game: Duel = {
  width: 7,
  height: 6,
  cells: CELLS.map(({ row, k }) => ({ x: (7 - ROWS[row]) / 2 + k, y: row * 1.5, h: 1.5, kind: 'stick' })),
  open: () => ({ b: CELLS.map(() => 1), turn: 1, n: {} }),
  moves: (p) => p.b.flatMap((v, i) => (v ? [{ path: [i] }] : [])),
  play(p, move) {
    const { row, k } = CELLS[move.path[0]];
    return next(p, p.b.map((v, i) => (CELLS[i].row === row && CELLS[i].k >= k ? 0 : v)));
  },
  // Nothing left: the side to move did not take the last one, so it wins.
  result: (p) => (p.b.some(Boolean) ? null : p.turn),
  worth: () => 0,
  depth: { easy: 1, medium: 3, hard: 3 },
  think(p, level, random) {
    const moves = game.moves(p);
    const good = moves.filter((move: Move) => {
      const rows = left(game.play(p, move).b);
      const big = rows.filter((n) => n > 1).length;
      const sum = rows.reduce((a, b) => a ^ b, 0);
      // As long as a row has two sticks or more the sum must be zero, then an odd number of single sticks must stay.
      return big ? sum === 0 : rows.filter(Boolean).length % 2 === 1;
    });
    const few = p.b.filter(Boolean).length <= 7;
    const list = good.length && (level === 'hard' || (level === 'medium' && few)) ? good : moves;
    return list[Math.floor(random() * list.length)];
  },
  look: (p, i) => ({ c: p.b[i] ? 'full' : 'gone', off: !p.b[i] }),
};
