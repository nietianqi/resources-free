import type { Random } from '@gp/game-sdk';

export const COLUMNS = 19;
export const ROWS = 21;
export const HOME = 9 * COLUMNS + 9;
export const START = 17 * COLUMNS + 9;
/** Seconds a lantern frightens the moths. It gets shorter with each level. */
export const fright = (level: number): number => Math.max(2.5, 8 - level * 0.6);
export const PLAYER_SPEED = 6.4;
export const mothSpeed = (level: number): number => Math.min(5.9, 3.7 + level * 0.3);
export const STEPS = [-COLUMNS, 1, COLUMNS, -1];

export interface Walker { cell: number; way: number; /** 0 to 1 on the way to the next cell. */ part: number }
export interface Moth extends Walker { kind: number; scared: boolean; rest: number }
export interface State {
  level: number; score: number; lives: number;
  /** True cells can be entered. */
  open: boolean[];
  lights: Set<number>; lanterns: Set<number>;
  player: Walker; want: number;
  moths: Moth[];
  scare: number; chain: number; wait: number; time: number;
}

/** A new maze for every level: the left half is random, the right half mirrors it, and no path is a dead end. */
export function makeMaze(random: Random): boolean[] {
  const open = Array<boolean>(COLUMNS * ROWS).fill(false);
  const dig = (row: number, col: number) => {
    open[row * COLUMNS + col] = true;
    open[row * COLUMNS + COLUMNS - 1 - col] = true;
  };
  const isOpen = (row: number, col: number) => open[row * COLUMNS + col];
  const stack = [[9, 9]];
  dig(9, 9);
  while (stack.length) {
    const [row, col] = stack.at(-1)!;
    const ways = [[-2, 0], [2, 0], [0, -2], [0, 2]].filter(([dr, dc]) => row + dr > 0 && row + dr < ROWS && col + dc > 0 && col + dc <= 9 && !isOpen(row + dr, col + dc));
    if (!ways.length) {
      stack.pop();
      continue;
    }
    const [dr, dc] = ways[Math.floor(random() * ways.length)];
    dig(row + dr / 2, col + dc / 2);
    dig(row + dr, col + dc);
    stack.push([row + dr, col + dc]);
  }
  for (let row = 1; row < ROWS; row += 2) for (let col = 1; col <= 9; col += 2) {
    const sides = [[-1, 0], [1, 0], [0, -1], [0, 1]].filter(([dr, dc]) => row + dr > 0 && row + dr < ROWS - 1 && col + dc > 0);
    const closed = sides.filter(([dr, dc]) => !isOpen(row + dr, col + dc));
    // Dead ends always get a second way out, other places now and then a third.
    if (closed.length && (sides.length - closed.length < 2 || random() < 0.12)) {
      const [dr, dc] = closed[Math.floor(random() * closed.length)];
      dig(row + dr, col + dc);
    }
  }
  return open;
}
const place = (s: State) => {
  s.player = { cell: START, way: -1, part: 0 };
  s.want = -1;
  s.moths = Array.from({ length: s.level > 2 ? 4 : 3 }, (_, kind) => ({ cell: HOME, way: -1, part: 0, kind, scared: false, rest: 1 + kind * 4 }));
  s.scare = 0;
  s.chain = 0;
  s.wait = 1.2;
};
function build(s: State, random: Random): void {
  s.open = makeMaze(random);
  s.lights = new Set(s.open.flatMap((free, cell) => (free && cell !== START && cell !== HOME ? [cell] : [])));
  s.lanterns = new Set([[1, 1], [1, COLUMNS - 2], [ROWS - 2, 1], [ROWS - 2, COLUMNS - 2]].map(([r, c]) => r * COLUMNS + c));
  for (const cell of s.lanterns) s.lights.delete(cell);
  place(s);
}
export function create(random: Random): State {
  const s = { level: 1, score: 0, lives: 3, time: 0 } as State;
  build(s, random);
  return s;
}
export const ways = (open: boolean[], cell: number): number[] => [0, 1, 2, 3].filter((way) => open[cell + STEPS[way]]);
export const spot = ({ cell, way, part }: Walker): [number, number] => [
  (cell % COLUMNS) + (way === 1 ? part : way === 3 ? -part : 0),
  Math.floor(cell / COLUMNS) + (way === 2 ? part : way === 0 ? -part : 0),
];
const apart = (a: number, b: number) => Math.hypot((a % COLUMNS) - (b % COLUMNS), Math.floor(a / COLUMNS) - Math.floor(b / COLUMNS));
const CORNERS = [COLUMNS + 1, COLUMNS * 2 - 2, (ROWS - 2) * COLUMNS + 1, (ROWS - 1) * COLUMNS - 2];

/** The first moth follows you, the second aims ahead of you, the third wanders, the fourth keeps its distance. */
function steer(s: State, moth: Moth, random: Random): number {
  const all = ways(s.open, moth.cell);
  const list = all.length > 1 ? all.filter((way) => way !== (moth.way + 2) % 4 || moth.way < 0) : all;
  const any = () => list[Math.floor(random() * list.length)];
  if (moth.scared || (moth.kind === 2 && random() < 0.5)) return any();
  let target = s.player.cell;
  // Every 20 seconds the moths fly back to their corners for seven seconds.
  if (s.time % 20 > 13 || (moth.kind === 3 && apart(moth.cell, target) < 6)) target = CORNERS[moth.kind];
  else if (moth.kind === 1 && s.player.way >= 0) for (let i = 0; i < 4 && s.open[target + STEPS[s.player.way]]; i++) target += STEPS[s.player.way];
  return list.reduce((a, b) => (apart(moth.cell + STEPS[b], target) < apart(moth.cell + STEPS[a], target) ? b : a));
}
export type Event = 'light' | 'lantern' | 'moth' | 'caught' | 'over' | 'level';
export function step(s: State, dt: number, random: Random): Event[] {
  const events: Event[] = [];
  if (s.wait > 0) {
    s.wait -= dt;
    return events;
  }
  s.time += dt;
  const { player } = s;
  // Turning back works at once, other turns at the next crossing.
  if (player.way >= 0 && s.want === (player.way + 2) % 4) Object.assign(player, { cell: player.part ? player.cell + STEPS[player.way] : player.cell, way: s.want, part: player.part ? 1 - player.part : 0 });
  const choose = () => {
    if (s.want >= 0 && s.open[player.cell + STEPS[s.want]]) player.way = s.want;
    else if (player.way >= 0 && !s.open[player.cell + STEPS[player.way]]) player.way = -1;
  };
  if (!player.part) choose();
  if (player.way >= 0) player.part += PLAYER_SPEED * dt;
  if (player.part >= 1) {
    player.cell += STEPS[player.way];
    player.part -= 1;
    const { way } = player;
    choose();
    if (player.way !== way) player.part = 0;
  }
  const near = player.part > 0.5 && player.way >= 0 ? player.cell + STEPS[player.way] : player.cell;
  if (s.lights.delete(near)) {
    s.score += 10;
    events.push('light');
  }
  if (s.lanterns.delete(near)) {
    s.score += 50;
    s.scare = fright(s.level);
    s.chain = 0;
    for (const moth of s.moths) moth.scared = moth.rest <= 0;
    events.push('lantern');
  }
  if (s.scare > 0) {
    s.scare -= dt;
    if (s.scare <= 0) for (const moth of s.moths) moth.scared = false;
  }
  for (const moth of s.moths) {
    if (moth.rest > 0) {
      moth.rest -= dt;
      continue;
    }
    if (moth.way < 0 && !moth.part) moth.way = steer(s, moth, random);
    moth.part += (moth.scared ? 3 : mothSpeed(s.level)) * dt;
    if (moth.part >= 1) {
      moth.cell += STEPS[moth.way];
      moth.part -= 1;
      moth.way = steer(s, moth, random);
    }
    const [mx, my] = spot(moth);
    const [px, py] = spot(player);
    if (Math.hypot(mx - px, my - py) > 0.65) continue;
    if (moth.scared) {
      s.chain++;
      s.score += 100 * 2 ** s.chain;
      Object.assign(moth, { cell: HOME, way: -1, part: 0, scared: false, rest: 3 });
      events.push('moth');
      continue;
    }
    s.lives--;
    if (s.lives <= 0) return [...events, 'over'];
    place(s);
    return [...events, 'caught'];
  }
  if (!s.lights.size && !s.lanterns.size) {
    s.level++;
    build(s, random);
    events.push('level');
  }
  return events;
}
