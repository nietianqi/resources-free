import { other, range, type Duel, type Position } from '../boards/duel.ts';

export const SEEDS = 48;
export const QUIET = 60;
/** Pits 0 to 5 belong to side 1 at the bottom from left to right, 6 to 11 to side 2 from right to left. */
const own = (i: number, side: number) => (side === 1 ? i < 6 : i > 5);
const sum = (b: number[], side: number) => b.reduce((s, v, i) => s + (i < 12 && own(i, side) ? v : 0), 0);

export function sow(p: Position, pit: number): { b: number[]; got: number } {
  const b = [...p.b];
  let seeds = b[pit];
  b[pit] = 0;
  let at = pit;
  while (seeds) {
    at = (at + 1) % 12;
    if (at === pit) continue;
    b[at]++;
    seeds--;
  }
  // Pits with two or three seeds on the other side are taken, going backwards from the last one.
  const after = [...b];
  let got = 0;
  while (!own(at, p.turn) && (after[at] === 2 || after[at] === 3)) {
    got += after[at];
    after[at] = 0;
    at = (at + 11) % 12;
  }
  // A move that would take everything takes nothing.
  return got && !sum(after, other(p.turn)) ? { b, got: 0 } : { b: after, got };
}
export const game: Duel = {
  width: 6.6,
  height: 3.6,
  cells: [...range(12, (i) => ({ x: 0.3 + (i < 6 ? i : 11 - i), y: i < 6 ? 2.3 : 0.3, kind: 'pit' })), { x: 5.1, y: 1.4, w: 1.2, h: 0.8, kind: 'store' }, { x: 0.3, y: 1.4, w: 1.2, h: 0.8, kind: 'store' }],
  open: () => ({ b: [...Array<number>(12).fill(4), 0, 0], turn: 1, n: { q: 0 } }),
  moves(p) {
    const list = range(12, (i) => i).filter((i) => own(i, p.turn) && p.b[i]);
    // An empty side has to be given seeds if possible.
    const feeding = sum(p.b, other(p.turn)) ? list : list.filter((i) => sum(sow(p, i).b, other(p.turn)) > 0);
    return feeding.map((i) => (sow(p, i).got ? { path: [i], take: [i] } : { path: [i] }));
  },
  play(p, move) {
    const { b, got } = sow(p, move.path[0]);
    b[11 + p.turn] += got;
    const q: Position = { b, turn: other(p.turn), n: { q: got ? 0 : p.n.q + 1 } };
    // When nobody can go on, or nothing is taken for a long time, everyone keeps the seeds on their own side.
    if (!game.moves(q).length || q.n.q >= QUIET) for (const side of [1, 2]) range(12, (i) => i).filter((i) => own(i, side)).forEach((i) => {
      b[11 + side] += b[i];
      b[i] = 0;
    });
    return q;
  },
  result(p) {
    if (p.b[12] > SEEDS / 2) return 1;
    if (p.b[13] > SEEDS / 2) return 2;
    return p.b.slice(0, 12).some(Boolean) ? null : p.b[12] === p.b[13] ? 0 : p.b[12] > p.b[13] ? 1 : 2;
  },
  worth(p) {
    let value = (p.b[13] - p.b[12]) * 100;
    for (let i = 0; i < 12; i++) if (p.b[i] && p.b[i] < 3) value += own(i, 2) ? -15 : 15;
    return value;
  },
  depth: { easy: 1, medium: 4, hard: 9 },
  look: (p, i) => ({ c: i > 11 ? `s${i - 11}` : own(i, 1) ? 'low' : 'high', t: i > 11 || p.b[i] ? String(p.b[i]) : '', off: i > 11 }),
  tally: (p, side) => p.b[11 + side],
};
