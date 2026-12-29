import { ALL, count, near, next, other, range, type Duel, type Move } from '../boards/duel.ts';

const S = 6;
export const QUIET = 60;
/** The two rings of the board as closed tracks. Loops at the corners join a row to a column. */
function track(k: number): number[] {
  const m = S - 1 - k;
  return [
    ...range(S, (x) => k * S + x), // the row near the top, to the right, then a loop down into the right column
    ...range(S, (y) => y * S + m),
    ...range(S, (x) => m * S + (S - 1 - x)),
    ...range(S, (y) => (S - 1 - y) * S + k),
  ];
}
export const TRACKS = [track(1), track(2)];
const N = S * 4;

/** Where a piece on i can capture: along a track, through at least one loop, with nothing in between. */
export function strikes(b: number[], i: number): number[] {
  const out = new Set<number>();
  for (const ring of TRACKS) ring.forEach((cell, at) => {
    if (cell !== i) return;
    for (const dir of [1, -1]) {
      let loops = 0;
      for (let s = 1; s < N; s++) {
        const k = (((at + dir * s) % N) + N) % N;
        // Between two sides of the track lies a loop.
        if (dir === 1 ? k % S === 0 : k % S === S - 1) loops++;
        const v = b[ring[k]];
        if (!v || ring[k] === i) continue;
        if (loops && v !== b[i]) out.add(ring[k]);
        break;
      }
    }
  });
  return [...out];
}
const loop = [1, 2].map((k) => {
  const [a, z] = [1.5 + k + 0.5, 1.5 + (S - 1 - k) + 0.5];
  const [lo, hi] = [2, 7];
  const r = k;
  return `<path d="M${lo} ${a}A${r} ${r} 0 1 1 ${a} ${lo}V${hi}A${r} ${r} 0 1 1 ${lo} ${z}H${hi}A${r} ${r} 0 1 1 ${z} ${hi}V${lo}A${r} ${r} 0 1 1 ${hi} ${a}z" fill="none" stroke="var(--ring${k})" stroke-width=".11"/>`;
}).join('');
export const game: Duel = {
  width: 9,
  height: 9,
  cells: range(S * S, (i) => ({ x: 1.5 + (i % S), y: 1.5 + Math.floor(i / S) })),
  art: `<path d="${range(S, (k) => `M2 ${k + 2}h5M${k + 2} 2v5`).join('')}" stroke="var(--line)" stroke-width=".05" opacity=".55"/>${loop}`,
  open: () => ({ b: range(S * S, (i) => (i < 12 ? 2 : i > 23 ? 1 : 0)), turn: 1, n: { q: 0 } }),
  moves(p) {
    const out: Move[] = [];
    p.b.forEach((v, i) => {
      if (v !== p.turn) return;
      for (const to of strikes(p.b, i)) out.push({ path: [i, to], take: [to] });
      for (const [dx, dy] of ALL) {
        const to = near(i, dx, dy, S, S);
        if (to >= 0 && !p.b[to]) out.push({ path: [i, to] });
      }
    });
    return out;
  },
  play(p, move) {
    const q = next(p, undefined, { q: move.take ? 0 : p.n.q + 1 });
    q.b[move.path[0]] = 0;
    q.b[move.path[1]] = p.turn;
    return q;
  },
  result(p) {
    const [a, z] = [count(p.b, 1), count(p.b, 2)];
    if (!p.b.includes(p.turn)) return other(p.turn);
    return p.n.q >= QUIET ? (a === z ? 0 : a > z ? 1 : 2) : null;
  },
  worth(p) {
    let sum = 0;
    p.b.forEach((v, i) => {
      if (!v) return;
      // Points on four tracks are worth more than the corners.
      const on = TRACKS.reduce((s, ring) => s + ring.filter((c) => c === i).length, 0);
      sum += (v === 2 ? 1 : -1) * (100 + on * 5);
    });
    return sum;
  },
  depth: { easy: 1, medium: 2, hard: 4 },
  quiet: (p) => !p.b.some((v, i) => v === p.turn && strikes(p.b, i).length),
  look: (p, i) => ({ c: p.b[i] ? `s${p.b[i]}` : '' }),
  tally: (p, side) => count(p.b, side),
};
