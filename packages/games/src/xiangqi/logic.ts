import { near, next, other, range, STRAIGHT, type Duel, type Move, type Side } from '../boards/duel.ts';

const W = 9;
const H = 10;
export const QUIET = 100;
/** 1 general, 2 advisor, 3 elephant, 4 horse, 5 chariot, 6 cannon, 7 soldier. Side 2 adds 10. */
const NAMES = [' 帅仕相马车炮兵', ' 将士象马车砲卒'];
const WORTH = [0, 10000, 110, 110, 270, 600, 290, 60];
const kind = (v: number) => v % 10;
const side = (v: number): Side | 0 => (v ? (v > 10 ? 2 : 1) : 0);
const palace = (i: number, s: Side) => i % W > 2 && i % W < 6 && (s === 1 ? i >= W * 7 : i < W * 3);
const home = (i: number, s: Side) => (s === 1 ? i >= W * 5 : i < W * 5);
const at = (i: number, dx: number, dy: number) => near(i, dx, dy, W, H);
const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

/** Moves by the way the pieces go, without looking at the own general. */
function raw(b: number[], turn: Side): Move[] {
  const out: Move[] = [];
  const add = (from: number, to: number) => {
    if (to < 0 || side(b[to]) === turn) return;
    out.push(b[to] ? { path: [from, to], take: [to], v: WORTH[kind(b[to])] * 10 - WORTH[kind(b[from])] + 9000 } : { path: [from, to] });
  };
  for (let i = 0; i < W * H; i++) {
    const v = b[i];
    if (side(v) !== turn) continue;
    const k = kind(v);
    if (k === 1) for (const [dx, dy] of STRAIGHT) {
      const to = at(i, dx, dy);
      if (to >= 0 && palace(to, turn)) add(i, to);
    } else if (k === 2) for (const [dx, dy] of DIAGONAL) {
      const to = at(i, dx, dy);
      if (to >= 0 && palace(to, turn)) add(i, to);
    } else if (k === 3) for (const [dx, dy] of DIAGONAL) {
      const eye = at(i, dx, dy);
      const to = at(i, dx * 2, dy * 2);
      if (to >= 0 && !b[eye] && home(to, turn)) add(i, to);
    } else if (k === 4) for (const [dx, dy] of STRAIGHT) {
      const leg = at(i, dx, dy);
      if (leg < 0 || b[leg]) continue;
      for (const s of [1, -1]) add(i, at(i, dx * 2 || s, dy * 2 || s));
    } else if (k === 7) {
      add(i, at(i, 0, turn === 1 ? -1 : 1));
      if (!home(i, turn)) for (const dx of [1, -1]) add(i, at(i, dx, 0));
    } else for (const [dx, dy] of STRAIGHT) {
      let to = at(i, dx, dy);
      for (; to >= 0 && !b[to]; to = at(to, dx, dy)) add(i, to);
      if (k === 5) add(i, to);
      else if (to >= 0) {
        // The cannon needs exactly one piece in between to capture.
        for (to = at(to, dx, dy); to >= 0 && !b[to]; to = at(to, dx, dy));
        if (to >= 0) add(i, to);
      }
    }
    // Two generals may not face each other on an open file: this counts as a capture.
    if (k === 1) {
      let to = at(i, 0, turn === 1 ? -1 : 1);
      while (to >= 0 && !b[to]) to = at(to, 0, turn === 1 ? -1 : 1);
      if (to >= 0 && kind(b[to]) === 1) add(i, to);
    }
  }
  return out;
}
const move = (b: number[], m: Move) => {
  const n = [...b];
  n[m.path[1]] = n[m.path[0]];
  n[m.path[0]] = 0;
  return n;
};
export const check = (b: number[], s: Side) => raw(b, other(s)).some((m) => kind(b[m.path[1]]) === 1);
const back = range(9, (x) => [5, 4, 3, 2, 1, 2, 3, 4, 5][x]);

export const game: Duel = {
  width: W,
  height: H,
  cells: range(W * H, (i) => ({ x: i % W, y: Math.floor(i / W) })),
  art: `<rect width="9" height="10" fill="var(--sq)"/><path d="${range(10, (y) => `M.5 ${y + 0.5}h8`).join('')}${range(9, (x) => (x % 8 ? `M${x + 0.5} .5v4m0 1v4` : `M${x + 0.5} .5v9`)).join('')}M3.5 .5l2 2m0-2l-2 2M3.5 7.5l2 2m0-2l-2 2" fill="none" stroke="var(--line)" stroke-width=".04"/><text x="2.5" y="5.2" text-anchor="middle" font-size=".56" fill="var(--line)" opacity=".7">楚河</text><text x="6.5" y="5.2" text-anchor="middle" font-size=".56" fill="var(--line)" opacity=".7">汉界</text>`,
  open: () => {
    const b = Array<number>(W * H).fill(0);
    back.forEach((k, x) => {
      b[x] = k + 10;
      b[W * 9 + x] = k;
    });
    for (const x of [1, 7]) [b[W * 2 + x], b[W * 7 + x]] = [16, 6];
    for (const x of [0, 2, 4, 6, 8]) [b[W * 3 + x], b[W * 6 + x]] = [17, 7];
    return { b, turn: 1, n: { q: 0 } };
  },
  moves: (p) => raw(p.b, p.turn).filter((m) => !check(move(p.b, m), p.turn)),
  fast: (p) => raw(p.b, p.turn),
  play: (p, m) => next(p, move(p.b, m), { q: m.take ? 0 : p.n.q + 1 }),
  result: (p) => (!p.b.includes(p.turn === 1 ? 1 : 11) ? other(p.turn) : p.n.q >= QUIET ? 0 : null),
  worth(p) {
    let sum = 0;
    for (let i = 0; i < W * H; i++) {
      const v = p.b[i];
      if (!v) continue;
      const s = side(v);
      const k = kind(v);
      const up = s === 1 ? 9 - Math.floor(i / W) : Math.floor(i / W);
      const mid = 4 - Math.abs((i % W) - 4);
      let value = WORTH[k];
      if (k === 7) value += up > 4 && up < 9 ? 55 + mid * 8 + (up > 5 ? 12 : 0) : up > 4 ? 20 : 0;
      else if (k === 4) value += mid * 4 + Math.min(up, 6) * 5;
      else if (k === 5) value += (up ? 12 : 0) + mid * 2;
      else if (k === 6) value += mid * 4;
      else if (k === 1) value -= up * 12;
      sum += s === 2 ? value : -value;
    }
    return sum;
  },
  depth: { easy: 1, medium: 2, hard: 6 },
  quiet: () => false,
  look: (p, i) => ({ c: p.b[i] ? `s${side(p.b[i])} ${kind(p.b[i]) === 1 && check(p.b, side(p.b[i]) as Side) ? 'check' : ''}` : '', t: p.b[i] ? NAMES[side(p.b[i]) - 1][kind(p.b[i])] : '' }),
};
