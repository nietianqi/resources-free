import { near, other, range, squares, type Duel, type Position } from '../boards/duel.ts';

export const SIZE = 6;
const S = SIZE;
const LINES = range(S * S, (i) => i).flatMap((i) => [[1, 0], [0, 1], [1, 1], [-1, 1]].map(([dx, dy]) => range(3, (k) => near(i, dx * k, dy * k, S, S))).filter((line) => line.every((k) => k >= 0)));
const THROUGH = range(S * S, (i) => LINES.filter((line) => line.includes(i)));
const sos = (b: number[], [x, y, z]: number[]) => b[x] === 1 && b[y] === 2 && b[z] === 1;

/** 1 is S, 2 is O. b is followed by the owner of the last line through each cell, which gives the color. */
export const game: Duel = {
  width: S,
  height: S,
  cells: squares(S, S),
  open: () => ({ b: Array<number>(S * S * 2).fill(0), turn: 1, n: { s1: 0, s2: 0 } }),
  moves: (p) => range(S * S, (i) => i).flatMap((i) => (p.b[i] ? [] : [{ path: [i], name: 'S' }, { path: [i], name: 'O' }])),
  play(p, move) {
    const b = [...p.b];
    const i = move.path[0];
    b[i] = move.name === 'S' ? 1 : 2;
    let got = 0;
    for (const line of THROUGH[i]) if (sos(b, line)) {
      got++;
      for (const k of line) b[S * S + k] = p.turn;
    }
    const q: Position = { b, turn: got ? p.turn : other(p.turn), n: { ...p.n } };
    q.n[`s${p.turn}`] += got;
    return q;
  },
  result: (p) => (p.b.indexOf(0) >= 0 && p.b.indexOf(0) < S * S ? null : p.n.s1 === p.n.s2 ? 0 : p.n.s1 > p.n.s2 ? 1 : 2),
  worth: (p) => (p.n.s2 - p.n.s1) * 100,
  depth: { easy: 1, medium: 2, hard: 4 },
  look: (p, i) => ({ c: `${p.b[S * S + i] ? `s${p.b[S * S + i]}` : ''} ${p.b[i] ? 'letter' : ''} ${(Math.floor(i / S) + i) % 2 ? 'alt' : ''}`, t: ['', 'S', 'O'][p.b[i]] }),
  tally: (p, side) => p.n[`s${side}`],
};
