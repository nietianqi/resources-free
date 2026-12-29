import { other, range, type Duel, type Move, type Position, type Side } from '../boards/duel.ts';

export const MEN = 15;
/** Points 0 to 23 hold men of side 1 as positive and of side 2 as negative numbers. */
export const BAR = 23; // the bar of side s is at BAR + s, the tray at BAR + 2 + s
const sign = (s: Side) => (s === 1 ? 1 : -1);
const men = (b: number[], i: number, s: Side) => Math.max(0, b[i] * sign(s));
/** Points still to go. Side 1 runs from 23 down to 0, side 2 the other way. */
const far = (i: number, s: Side) => (s === 1 ? i + 1 : 24 - i);
const allHome = (b: number[], s: Side) => !b[BAR + s] && range(18, (k) => (s === 1 ? 23 - k : k)).every((i) => !men(b, i, s));

function step(b: number[], s: Side, from: number, die: number): { to: number; hit: boolean } | null {
  const start = from === BAR + s ? (s === 1 ? 24 : -1) : from;
  const to = start - sign(s) * die;
  if (to >= 0 && to < 24) return men(b, to, other(s)) > 1 ? null : { to, hit: men(b, to, other(s)) === 1 };
  if (!allHome(b, s)) return null;
  // A higher throw than needed takes a man off only from the rearmost point.
  if (die > far(from, s) && range(24, (i) => i).some((i) => men(b, i, s) && far(i, s) > far(from, s))) return null;
  return { to: BAR + 2 + s, hit: false };
}
function go(p: Position, from: number, to: number, slot: 'u' | 'v'): Position {
  const s = p.turn;
  const b = [...p.b];
  if (from > 23) b[from]--;
  else b[from] -= sign(s);
  if (to > 23) b[to]++;
  else {
    if (men(b, to, other(s))) {
      b[to] = 0;
      b[BAR + other(s)]++;
    }
    b[to] += sign(s);
  }
  return { b, turn: s, n: { ...p.n, [slot]: p.n[slot] - 1 } };
}
interface One { from: number; to: number; hit: boolean; slot: 'u' | 'v' }
/** Single steps with the dice that are left. */
function ones(p: Position): One[] {
  const s = p.turn;
  const starts = p.b[BAR + s] ? [BAR + s] : range(24, (i) => i).filter((i) => men(p.b, i, s));
  const out: One[] = [];
  for (const [slot, die] of [['u', p.n.x], ['v', p.n.y]] as const) {
    if (!p.n[slot]) continue;
    for (const from of starts) {
      const end = step(p.b, s, from, die);
      if (end) out.push({ from, ...end, slot });
    }
  }
  return out;
}
/** How many dice can still be used. */
function most(p: Position): number {
  const total = p.n.u + p.n.v;
  let best = 0;
  if (total) for (const o of ones(p)) {
    best = Math.max(best, 1 + most(go(p, o.from, o.to, o.slot)));
    if (best === total) break;
  }
  return best;
}
/** As many dice as possible have to be used, and the higher one if only one fits. */
function fair(p: Position): One[] {
  const list = ones(p);
  const best = most(p);
  if (!best) return [];
  let good = list.filter((o) => 1 + most(go(p, o.from, o.to, o.slot)) === best);
  if (best === 1 && p.n.u && p.n.v) {
    const high = good.filter((o) => (o.slot === 'u') === p.n.x > p.n.y);
    if (high.length) good = high;
  }
  return good;
}
const pips = (b: number[], s: Side) => range(24, (i) => men(b, i, s) * far(i, s)).reduce((x, y) => x + y, 0) + b[BAR + s] * 25;
function rate(b: number[], s: Side): number {
  const foe = other(s);
  let sum = pips(b, foe) - pips(b, s) + b[BAR + 2 + s] * 3;
  const behind = range(24, (i) => i).filter((i) => men(b, i, foe));
  const rear = Math.max(b[BAR + foe] ? 25 : 0, ...behind.map((i) => far(i, foe)));
  let run = 0;
  for (let i = 0; i < 24; i++) {
    const n = men(b, i, s);
    const home = far(i, s) <= 6;
    if (n > 1) {
      run++;
      sum += (home ? 5 : 2) + run * 2;
      if (n > 4) sum -= (n - 4) * 2;
      continue;
    }
    run = 0;
    // A lone man in reach of the other side is in danger, more so close to home.
    if (n === 1 && far(i, foe) < rear) {
      const near = behind.filter((k) => { const d = far(k, foe) - far(i, foe); return d > 0 && d <= 6; }).length + (b[BAR + foe] ? 1 : 0);
      sum -= near ? 7 + (25 - far(i, s)) * 0.45 : 2;
    }
  }
  return sum + b[BAR + foe] * 8;
}
const X = (i: number) => { const k = i < 12 ? 11 - i : i - 12; return k + (k > 5 ? 1 : 0); };
const dice = '⚀⚁⚂⚃⚄⚅';

export const game: Duel = {
  width: 14.2,
  height: 11.4,
  cells: [
    ...range(24, (i) => ({ x: X(i), y: i < 12 ? 6.4 : 0, h: 5, kind: i < 12 ? 'stack low' : 'stack' })),
    { x: 6, y: 6.4, h: 5, kind: 'stack low' }, { x: 6, y: 0, h: 5, kind: 'stack' },
    { x: 13.2, y: 6.4, h: 5, kind: 'stack low tray' }, { x: 13.2, y: 0, h: 5, kind: 'stack tray' },
    ...range(4, (k) => ({ x: 7.6 + k * 1.2, y: 5.15, w: 1.1, h: 1.1, kind: 'die' })),
  ],
  art: `<rect width="13" height="11.4" fill="var(--sq)"/><rect x="6" width="1" height="11.4" fill="var(--line)"/><rect x="13.1" width="1.1" height="11.4" fill="var(--line)"/>${range(24, (i) => `<path d="M${X(i) + 0.04} ${i < 12 ? 11.4 : 0}h.92L${X(i) + 0.5} ${i < 12 ? 6.7 : 4.7}z" fill="var(--p${i % 2})"/>`).join('')}`,
  open: () => {
    const b = Array<number>(28).fill(0);
    [b[23], b[12], b[7], b[5]] = [2, 5, 3, 5];
    [b[0], b[11], b[16], b[18]] = [-2, -5, -3, -5];
    return { b, turn: 1, n: { roll: 1, x: 1, y: 1, u: 0, v: 0 } };
  },
  chance(p, random) {
    if (!p.n.roll) return false;
    const [x, y] = [1, 2].map(() => 1 + Math.floor(random() * 6));
    Object.assign(p.n, { roll: 0, x, y, u: x === y ? 4 : 1, v: x === y ? 0 : 1 });
    return true;
  },
  moves(p) {
    if (p.n.roll) return [];
    const seen = new Set<string>();
    const out: Move[] = [];
    for (const o of fair(p)) {
      if (seen.has(`${o.from} ${o.to}`)) continue;
      seen.add(`${o.from} ${o.to}`);
      out.push(o.hit ? { path: [o.from, o.to], take: [o.to] } : { path: [o.from, o.to] });
    }
    return out.length ? out : [{ path: [], name: 'pass' }];
  },
  play(p, move) {
    const end = (q: Position): Position => ({ b: q.b, turn: other(q.turn), n: { ...q.n, u: 0, v: 0, roll: 1 } });
    if (!move.path.length) return end(p);
    // When both dice take a man off, the lower one is used.
    const o = fair(p).filter((k) => k.from === move.path[0] && k.to === move.path[1]).sort((a, z) => p.n[a.slot === 'u' ? 'x' : 'y'] - p.n[z.slot === 'u' ? 'x' : 'y'])[0];
    const q = go(p, o.from, o.to, o.slot);
    return q.n.u + q.n.v && q.b[BAR + 2 + q.turn] < MEN ? q : end(q);
  },
  result: (p) => (p.b[BAR + 3] === MEN ? 1 : p.b[BAR + 4] === MEN ? 2 : null),
  worth: (p) => rate(p.b, 2) - rate(p.b, 1),
  depth: { easy: 1, medium: 1, hard: 1 },
  pace: 750,
  think(p, level, random) {
    // All ways to play the whole throw are compared, and the first step of the best one is played.
    let best = { value: -Infinity, move: game.moves(p)[0] };
    const seen = new Set<string>();
    const walk = (q: Position, first: Move | null) => {
      if (q.n.roll) {
        const value = (level === 'hard' ? rate(q.b, p.turn) : pips(q.b, other(p.turn)) - pips(q.b, p.turn)) + random() * (level === 'hard' ? 0.5 : 6);
        if (value > best.value) best = { value, move: first! };
        return;
      }
      const key = `${q.b} ${q.n.u} ${q.n.v}`;
      if (seen.has(key)) return;
      seen.add(key);
      for (const move of game.moves(q)) walk(game.play(q, move), first ?? move);
    };
    walk(p, null);
    return best.move;
  },
  look(p, i) {
    if (i > 27) {
      const list = [...Array<number>(p.n.u).fill(p.n.x), ...Array<number>(p.n.v).fill(p.n.y)];
      return { c: list[i - 28] ? 'full' : '', t: list[i - 28] ? dice[list[i - 28] - 1] : '', off: true };
    }
    const n = i > 23 ? p.b[i] : Math.abs(p.b[i]);
    const s = i > 23 ? ((i - 24) % 2) + 1 : p.b[i] > 0 ? 1 : 2;
    return n ? { c: `s${s}`, pile: Math.min(n, 5), t: n > 5 ? String(n) : '' } : { c: '', pile: 1 };
  },
  tally: (p, s) => pips(p.b, s),
};
export { pips, step };
