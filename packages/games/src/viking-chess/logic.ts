import { count, near, next, squares, STRAIGHT, type Duel, type Move } from '../boards/duel.ts';

const S = 7;
export const THRONE = 24;
export const CORNERS = [0, 6, 42, 48];
export const QUIET = 60;
const camp = (i: number) => CORNERS.includes(i) || i === THRONE;
/** 1 attackers, 2 defenders, 4 the king. */
const side = (v: number) => (v === 4 ? 2 : v);
const captured = (b: number[], to: number, mover: number): number[] => {
  const out: number[] = [];
  for (const [dx, dy] of STRAIGHT) {
    const at = near(to, dx, dy, S, S);
    if (at < 0 || !b[at] || side(b[at]) === mover) continue;
    const hard = (k: number) => k >= 0 && (side(b[k]) === mover || CORNERS.includes(k) || (k === THRONE && !b[k]));
    // On the throne the king falls only when he is shut in on all four sides.
    const strong = b[at] === 4 && at === THRONE;
    if (strong ? STRAIGHT.every(([x, y]) => hard(near(at, x, y, S, S))) : hard(near(at, dx, dy, S, S))) out.push(at);
  }
  return out;
};
export const game: Duel = {
  width: S,
  height: S,
  cells: squares(S, S),
  open: () => {
    const b = Array<number>(S * S).fill(0);
    for (const i of [3, 10, 21, 22, 26, 27, 38, 45]) b[i] = 1;
    for (const i of [17, 23, 25, 31]) b[i] = 2;
    b[THRONE] = 4;
    return { b, turn: 1, n: { q: 0 } };
  },
  moves(p) {
    const out: Move[] = [];
    p.b.forEach((v, i) => {
      if (side(v) !== p.turn) return;
      for (const [dx, dy] of STRAIGHT) for (let to = near(i, dx, dy, S, S); to >= 0 && !p.b[to]; to = near(to, dx, dy, S, S)) {
        // Only the king may stop on the throne and in the corners. Others can cross the empty throne.
        if (v !== 4 && camp(to)) continue;
        const b = [...p.b];
        b[i] = 0;
        b[to] = v;
        const take = captured(b, to, p.turn);
        out.push(take.length ? { path: [i, to], take } : { path: [i, to] });
      }
    });
    return out;
  },
  play(p, move) {
    const q = next(p, undefined, { q: move.take ? 0 : p.n.q + 1 });
    q.b[move.path[1]] = q.b[move.path[0]];
    q.b[move.path[0]] = 0;
    for (const i of move.take ?? []) q.b[i] = 0;
    return q;
  },
  result(p) {
    const king = p.b.indexOf(4);
    return king < 0 ? 1 : CORNERS.includes(king) || !p.b.includes(1) ? 2 : p.n.q >= QUIET ? 0 : null;
  },
  worth(p) {
    const king = p.b.indexOf(4);
    let sum = (count(p.b, 2) * 2 - count(p.b, 1)) * 60;
    // Open lines for the king, counted much higher when they end at a corner.
    for (const [dx, dy] of STRAIGHT) {
      let to = king;
      for (let k = near(king, dx, dy, S, S); k >= 0 && !p.b[k]; k = near(k, dx, dy, S, S)) to = k;
      if (CORNERS.includes(to)) sum += 500;
      else if (to !== king) sum += [0, 6].includes(to % S) || [0, 6].includes(Math.floor(to / S)) ? 40 : 8;
    }
    // Attackers next to a corner close it.
    for (const i of [1, 7, 5, 13, 35, 43, 41, 47, 8, 12, 36, 40]) if (p.b[i] === 1) sum -= 12;
    return sum;
  },
  depth: { easy: 1, medium: 2, hard: 5 },
  look: (p, i) => ({ c: `${p.b[i] ? `s${side(p.b[i])}` : ''} ${p.b[i] === 4 ? 'king' : ''} ${camp(i) ? 'camp' : ''}`, t: p.b[i] === 4 ? '♚' : '' }),
  tally: (p, s) => (s === 1 ? count(p.b, 1) : count(p.b, 2, 4)),
};
