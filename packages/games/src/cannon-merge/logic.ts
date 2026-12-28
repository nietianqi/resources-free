export const COLUMNS = 4;
export const ROWS = 3;
export const CELL = 74;
export const LEFT = 72;
export const TOP = 84;
export const WIDTH = LEFT * 2 + COLUMNS * CELL;
export const HEIGHT = TOP * 2 + ROWS * CELL;
export const LIVES = 10;
export const MAX_LEVEL = 12;
export const RANGE = 185;
export const START_GOLD = 60;
export type Kind = 'ball' | 'quick' | 'boss';
export interface Foe { far: number; hp: number; full: number; speed: number; kind: Kind }
export interface Flash { x: number; y: number; toX: number; toY: number; level: number; age: number }
export interface State { gold: number; bought: number; wave: number; lives: number; score: number; slots: number[]; timers: number[]; aims: number[]; foes: Foe[]; queue: { at: number; kind: Kind }[]; rest: number; flashes: Flash[] }
export type Event = 'kill' | 'leak' | 'wave' | 'lost' | null;

/** The foes walk around the field: in at the top left, out at the bottom left. */
const PATH: [number, number][] = [[-20, 40], [WIDTH - 34, 40], [WIDTH - 34, HEIGHT - 40], [-20, HEIGHT - 40]];
export const LENGTH = PATH.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - PATH[i][0], y - PATH[i][1]), 0);
export function along(far: number): [number, number] {
  for (let i = 1; i < PATH.length; i++) {
    const [a, b] = [PATH[i - 1], PATH[i]];
    const size = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (far <= size) return [a[0] + ((b[0] - a[0]) * far) / size, a[1] + ((b[1] - a[1]) * far) / size];
    far -= size;
  }
  return PATH[PATH.length - 1];
}
export const middle = (slot: number): [number, number] => [LEFT + ((slot % COLUMNS) + 0.5) * CELL, TOP + (Math.floor(slot / COLUMNS) + 0.5) * CELL];
export const damage = (level: number): number => 10 * 2.3 ** (level - 1);
export const reload = (level: number): number => Math.max(0.55, 1 - level * 0.04);
export const priceOf = (s: Pick<State, 'bought'>): number => 20 + s.bought * 3;
export const health = (wave: number): number => 20 * 1.21 ** (wave - 1);

export const create = (): State => ({
  gold: START_GOLD, bought: 0, wave: 0, lives: LIVES, score: 0, slots: Array(COLUMNS * ROWS).fill(0), timers: Array(COLUMNS * ROWS).fill(0), aims: Array(COLUMNS * ROWS).fill(-1.57), foes: [], queue: [], rest: 6, flashes: [],
});

export function buy(s: State, slot = s.slots.indexOf(0)): boolean {
  if (slot < 0 || s.slots[slot] || s.gold < priceOf(s)) return false;
  s.gold -= priceOf(s);
  s.bought++;
  s.slots[slot] = 1;
  s.timers[slot] = 0.2;
  return true;
}
/** Moves a cannon to a free place, joins two equal ones, or swaps two different ones. */
export function drag(s: State, from: number, to: number): 'join' | 'move' | null {
  if (from === to || !s.slots[from] || !(to in s.slots)) return null;
  if (s.slots[to] === s.slots[from] && s.slots[to] < MAX_LEVEL) {
    s.slots[to]++;
    s.slots[from] = 0;
    return 'join';
  }
  [s.slots[from], s.slots[to]] = [s.slots[to], s.slots[from]];
  return 'move';
}

export function waveOf(wave: number): Kind[] {
  const list: Kind[] = Array.from({ length: Math.min(26, 5 + wave) }, (_, i) => (wave >= 3 && i % 4 === 3 ? 'quick' : 'ball'));
  if (wave % 5 === 0) list.push('boss');
  return list;
}

export function step(s: State, dt: number): Event {
  let event: Event = null;
  if (!s.queue.length && !s.foes.length) {
    s.rest -= dt;
    if (s.rest <= 0) {
      s.wave++;
      s.rest = 3.5;
      s.queue = waveOf(s.wave).map((kind, i) => ({ at: i * 0.85 + (kind === 'boss' ? 1.2 : 0), kind }));
      event = 'wave';
    }
  }
  s.queue = s.queue.filter((item) => {
    item.at -= dt;
    if (item.at > 0) return true;
    const hp = health(s.wave) * { ball: 1, quick: 0.6, boss: 9 }[item.kind];
    s.foes.push({ far: 0, hp, full: hp, speed: { ball: 62, quick: 100, boss: 40 }[item.kind], kind: item.kind });
    return false;
  });
  for (const foe of s.foes) foe.far += foe.speed * dt;
  s.slots.forEach((level, i) => {
    if (!level) return;
    s.timers[i] -= dt;
    if (s.timers[i] > 0) return;
    const [x, y] = middle(i);
    let goal: Foe | null = null;
    for (const foe of s.foes) {
      const at = along(foe.far);
      if (foe.hp > 0 && foe.far > 24 && Math.hypot(at[0] - x, at[1] - y) <= RANGE && (!goal || foe.far > goal.far)) goal = foe;
    }
    if (!goal) return;
    const at = along(goal.far);
    s.timers[i] = reload(level);
    s.aims[i] = Math.atan2(at[1] - y, at[0] - x);
    goal.hp -= damage(level);
    s.flashes.push({ x, y, toX: at[0], toY: at[1], level, age: 0 });
  });
  for (const flash of s.flashes) flash.age += dt;
  s.flashes = s.flashes.filter((flash) => flash.age < 0.16);
  s.foes = s.foes.filter((foe) => {
    if (foe.hp <= 0) {
      s.score += foe.kind === 'boss' ? 100 : 10;
      s.gold += Math.round((foe.kind === 'boss' ? 30 : 4) + s.wave * (foe.kind === 'boss' ? 4 : 0.7));
      event ??= 'kill';
      return false;
    }
    if (foe.far < LENGTH) return true;
    s.lives -= foe.kind === 'boss' ? 5 : 1;
    event = 'leak';
    return false;
  });
  return s.lives <= 0 ? 'lost' : event;
}
