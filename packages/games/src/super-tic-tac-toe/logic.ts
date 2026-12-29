import { next, range, type Duel, type Side } from '../boards/duel.ts';

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
/** 1 or 2 when won, 3 when full, 0 while open. */
export const state = (b: number[], from = 0): number => {
  for (const [x, y, z] of LINES) if (b[from + x] && b[from + x] < 3 && b[from + x] === b[from + y] && b[from + x] === b[from + z]) return b[from + x];
  for (let i = 0; i < 9; i++) if (!b[from + i]) return 0;
  return 3;
};
const rate = (b: number[], from: number): number => {
  let sum = 0;
  for (const line of LINES) {
    let [a, z, n] = [0, 0, 0];
    for (const i of line) if (b[from + i] === 1) a++;
    else if (b[from + i] === 2) z++;
    else if (b[from + i] === 3) n = 1;
    if (n || (a && z)) continue;
    sum += [0, 1, 4, 40][z] - [0, 1, 4, 40][a];
  }
  return sum;
};
/** Cell = board * 9 + place. n.to is the small board to play in, or -1 for any. b holds the 81 cells and the nine results. */
export const game: Duel = {
  width: 9.6,
  height: 9.6,
  cells: range(81, (i) => {
    const [board, k] = [Math.floor(i / 9), i % 9];
    return { x: (board % 3) * 3.3 + (k % 3), y: Math.floor(board / 3) * 3.3 + Math.floor(k / 3), kind: 'sq' };
  }),
  open: () => ({ b: Array<number>(90).fill(0), turn: 1, n: { to: -1 } }),
  moves: (p) => range(81, (i) => i).filter((i) => !p.b[i] && !p.b[81 + Math.floor(i / 9)] && (p.n.to < 0 || p.n.to === Math.floor(i / 9))).map((i) => ({ path: [i] })),
  play(p, move) {
    const i = move.path[0];
    const q = next(p);
    q.b[i] = p.turn;
    const board = Math.floor(i / 9);
    q.b[81 + board] = state(q.b, board * 9);
    q.n = { to: q.b[81 + (i % 9)] ? -1 : i % 9 };
    return q;
  },
  result(p) {
    const s = state(p.b, 81);
    return s === 0 ? null : s === 3 ? 0 : (s as Side);
  },
  worth(p) {
    let sum = rate(p.b, 81) * 30;
    for (let k = 0; k < 9; k++) if (!p.b[81 + k]) sum += rate(p.b, k * 9) * (k === 4 ? 2 : 1);
    return sum + (p.n.to < 0 ? (p.turn === 2 ? 8 : -8) : 0);
  },
  depth: { easy: 1, medium: 3, hard: 7 },
  look(p, i) {
    const board = Math.floor(i / 9);
    const done = p.b[81 + board];
    return { c: `${p.b[i] ? `s${p.b[i]}` : ''} ${done ? `done d${done}` : p.n.to < 0 || p.n.to === board ? 'open' : ''}`, t: ['', '✕', '○'][p.b[i]] };
  },
  tally: (p, side) => p.b.slice(81).filter((v) => v === side).length,
};
