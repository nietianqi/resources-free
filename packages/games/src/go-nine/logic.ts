import { area, art, eye, group, place, points, SIZE } from '../boards/go.ts';
import { other, sample, type Duel, type Move, type Position, type Side } from '../boards/duel.ts';
import type { Random } from '@gp/game-sdk';

export const KOMI = 6.5;
const N = SIZE * SIZE;
/** Points of a side with the bonus for the side that plays second. */
export const points2 = (b: number[], side: Side) => area(b)[side - 1] + (side === 2 ? KOMI : 0);
const winner = (b: number[]): Side => (points2(b, 1) > points2(b, 2) ? 1 : 2);

/** Plays on at random without filling eyes. */
function playout(p: Position, random: Random): Side {
  const b = [...p.b];
  let side = p.turn;
  let ko = p.n.ko;
  let passes = p.n.pass;
  for (let t = 0; t < 130 && passes < 2; t++) {
    const start = Math.floor(random() * N);
    let done = false;
    for (let k = 0; k < N && !done; k++) {
      const i = (start + k * 37) % N;
      if (b[i] || i === ko || eye(b, i, side)) continue;
      const taken = place(b, i, side);
      if (!taken) continue;
      ko = taken.length === 1 && group(b, i).free.length === 1 ? taken[0] : -1;
      done = true;
    }
    if (!done) ko = -1;
    passes = done ? 0 : passes + 1;
    side = other(side);
  }
  return winner(b);
}
export const game: Duel = {
  width: SIZE,
  height: SIZE,
  cells: points,
  art,
  // n.ko is the point that may not be taken back at once, n.x and n.y count prisoners.
  open: () => ({ b: Array<number>(N).fill(0), turn: 1, n: { ko: -1, pass: 0, t: 0 } }),
  moves(p) {
    const out: Move[] = [];
    for (let i = 0; i < N; i++) {
      if (p.b[i] || i === p.n.ko) continue;
      const taken = place([...p.b], i, p.turn);
      if (taken) out.push(taken.length ? { path: [i], take: taken } : { path: [i] });
    }
    out.push({ path: [], name: 'pass' });
    return out;
  },
  play(p, move) {
    const b = [...p.b];
    if (!move.path.length) return { b, turn: other(p.turn), n: { ko: -1, pass: p.n.pass + 1, t: p.n.t + 1 } };
    const taken = place(b, move.path[0], p.turn) ?? [];
    const own = group(b, move.path[0]);
    return { b, turn: other(p.turn), n: { ko: taken.length === 1 && own.stones.length === 1 && own.free.length === 1 ? taken[0] : -1, pass: 0, t: p.n.t + 1 } };
  },
  result: (p) => (p.n.pass > 1 || p.n.t > 220 ? winner(p.b) : null),
  worth: (p) => (points2(p.b, 2) - points2(p.b, 1)) * 10,
  depth: { easy: 1, medium: 1, hard: 1 },
  think(p, level, random) {
    const pass: Move = { path: [], name: 'pass' };
    // After a pass the computer passes too when it is ahead.
    if (p.n.pass && winner(p.b) === p.turn) return pass;
    const good = game.moves(p).filter((m) => m.path.length && !eye(p.b, m.path[0], p.turn));
    if (!good.length) return pass;
    // The first line and own eyes are left out while the board is still open.
    const early = good.filter((m) => { const [x, y] = [m.path[0] % SIZE, Math.floor(m.path[0] / SIZE)]; return x > 0 && y > 0 && x < SIZE - 1 && y < SIZE - 1; });
    const wise = p.n.t < 12 && early.length ? early : good;
    const root: Duel = { ...game, moves: (q) => (q === p ? wise : game.moves(q).filter((m) => !m.path.length ? q.n.t > 40 : !eye(q.b, m.path[0], q.turn))) };
    root.moves = ((moves) => (q: Position) => { const list = moves(q); return list.length ? list : [pass]; })(root.moves);
    return sample(root, p, { easy: 120, medium: 500, hard: 6000 }[level], random, playout, 1600);
  },
  look: (p, i) => ({ c: p.b[i] ? `s${p.b[i]}` : '' }),
  tally: (p, side) => points2(p.b, side),
};
