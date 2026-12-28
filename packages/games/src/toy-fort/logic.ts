import type { Random } from '@gp/game-sdk';

export const ROWS = 5;
export const COLUMNS = 8;
export const CELL = 50;
export const LANE = 72;
/** Room for the marbles on the left. */
export const LEFT = 40;
export const WIDTH = LEFT + COLUMNS * CELL;
export const HEIGHT = ROWS * LANE;
export const WAVES = 10;
export const START_STARS = 125;
export type ToyKind = 'box' | 'popper' | 'wall' | 'chill' | 'boom';
export type FoeKind = 'fluff' | 'runner' | 'helmet' | 'giant';
export type Level = 'easy' | 'hard';
export const TOYS: Record<ToyKind, { cost: number; hp: number; every: number; wait: number }> = {
  box: { cost: 50, hp: 90, every: 8, wait: 4 },
  popper: { cost: 100, hp: 110, every: 1.4, wait: 4 },
  wall: { cost: 50, hp: 1200, every: 0, wait: 16 },
  chill: { cost: 150, hp: 110, every: 1.6, wait: 6 },
  boom: { cost: 125, hp: 999, every: 0.7, wait: 22 },
};
export const FOES: Record<FoeKind, { hp: number; speed: number; points: number }> = {
  fluff: { hp: 190, speed: 11, points: 10 }, runner: { hp: 120, speed: 23, points: 15 }, helmet: { hp: 420, speed: 11, points: 20 }, giant: { hp: 1150, speed: 7.5, points: 50 },
};
const DAMAGE = 20;
const BITE = 45;
export interface Toy { kind: ToyKind; row: number; column: number; hp: number; timer: number }
export interface Foe { kind: FoeKind; row: number; x: number; hp: number; full: number; slow: number; biting: boolean }
export interface Shot { row: number; x: number; chill: boolean }
export interface State {
  level: Level; stars: number; wave: number; score: number; clock: number; income: number; toys: Toy[]; foes: Foe[]; shots: Shot[];
  marbles: ('ready' | 'gone' | number)[]; queue: { at: number; kind: FoeKind; row: number }[]; waits: Record<ToyKind, number>; blasts: { x: number; row: number; age: number }[];
}
export type Event = 'shot' | 'kill' | 'boom' | 'marble' | 'wave' | 'won' | 'lost' | 'star' | null;

export const create = (level: Level): State => ({
  level, stars: START_STARS, wave: 0, score: 0, clock: 0, income: 0, toys: [], foes: [], shots: [], marbles: Array(ROWS).fill('ready'), queue: [],
  waits: { box: 0, popper: 0, wall: 0, chill: 0, boom: 0 }, blasts: [],
});
export const centre = (column: number): number => LEFT + (column + 0.5) * CELL;
export const toyAt = (s: State, row: number, column: number) => s.toys.find((toy) => toy.row === row && toy.column === column);

export function place(s: State, kind: ToyKind, row: number, column: number): boolean {
  const { cost, hp, every, wait } = TOYS[kind];
  if (row < 0 || row >= ROWS || column < 0 || column >= COLUMNS || s.stars < cost || s.waits[kind] > 0 || toyAt(s, row, column)) return false;
  s.stars -= cost;
  s.waits[kind] = wait;
  s.toys.push({ kind, row, column, hp, timer: kind === 'box' ? every * 0.6 : kind === 'boom' ? every : 0.3 });
  return true;
}

/** What comes in a wave. Waves 5 and 10 bring giants. */
export function waveOf(wave: number, level: Level): FoeKind[] {
  const list: FoeKind[] = Array(Math.round(1 + wave * (level === 'hard' ? 1.25 : 0.9))).fill('fluff');
  if (wave >= 3) list.push(...Array<FoeKind>(Math.floor(wave / 2)).fill('runner'));
  if (wave >= 4) list.push(...Array<FoeKind>(Math.floor((wave - 2) / 2)).fill('helmet'));
  if (wave % 5 === 0) list.push(...Array<FoeKind>((wave / 5) * (level === 'hard' ? 2 : 1)).fill('giant'));
  return list;
}

export function step(s: State, dt: number, random: Random): Event {
  let event: Event = null;
  s.clock += dt;
  s.income += dt;
  if (s.income >= 9) {
    s.income -= 9;
    s.stars += 25;
    event = 'star';
  }
  for (const kind of Object.keys(s.waits) as ToyKind[]) s.waits[kind] = Math.max(0, s.waits[kind] - dt);
  // The first wave leaves time to build. After that the next one follows a cleared field, or 32 seconds at the latest.
  const calm = !s.queue.length && !s.foes.length;
  if (s.wave < WAVES && s.clock >= (s.wave ? (calm ? 4 : 32) : 16)) {
    s.wave++;
    s.clock = 0;
    waveOf(s.wave, s.level).forEach((kind, i) => s.queue.push({ at: i * Math.max(1.1, 3.4 - s.wave * 0.2) + (kind === 'giant' ? 3 : 0), kind, row: Math.floor(random() * ROWS) }));
    event = 'wave';
  } else if (s.wave === WAVES && calm) return 'won';
  s.queue = s.queue.filter((item) => {
    item.at -= dt;
    if (item.at > 0) return true;
    const hp = FOES[item.kind].hp * (s.level === 'hard' ? 1.25 : 1);
    s.foes.push({ kind: item.kind, row: item.row, x: WIDTH + 14, hp, full: hp, slow: 0, biting: false });
    return false;
  });
  for (const toy of s.toys) {
    if (!TOYS[toy.kind].every) continue;
    toy.timer -= dt;
    if (toy.timer > 0) continue;
    const x = centre(toy.column);
    if (toy.kind === 'box') {
      s.stars += 25;
      event ??= 'star';
    } else if (toy.kind === 'boom') {
      for (const foe of s.foes) if (Math.abs(foe.row - toy.row) <= 1 && Math.abs(foe.x - x) < CELL * 1.6) foe.hp -= 900;
      s.blasts.push({ x, row: toy.row, age: 0 });
      toy.hp = 0;
      event = 'boom';
    } else {
      if (!s.foes.some((foe) => foe.row === toy.row && foe.x > x && foe.x < WIDTH + 5)) {
        toy.timer = 0;
        continue;
      }
      s.shots.push({ row: toy.row, x: x + 16, chill: toy.kind === 'chill' });
      event ??= 'shot';
    }
    toy.timer = TOYS[toy.kind].every;
  }
  for (const foe of s.foes) {
    foe.slow = Math.max(0, foe.slow - dt);
    const toy = s.toys.find((other) => other.row === foe.row && other.hp > 0 && Math.abs(centre(other.column) - foe.x) < 24 && other.kind !== 'boom');
    foe.biting = !!toy;
    if (toy) toy.hp -= BITE * (foe.kind === 'giant' ? 4 : 1) * (foe.slow ? 0.5 : 1) * dt;
    else foe.x -= FOES[foe.kind].speed * (foe.slow ? 0.5 : 1) * dt;
  }
  s.shots = s.shots.filter((shot) => {
    shot.x += 230 * dt;
    const foe = s.foes.filter((other) => other.row === shot.row && other.hp > 0 && Math.abs(other.x - shot.x) < 13).sort((a, b) => a.x - b.x)[0];
    if (!foe) return shot.x < WIDTH + 10;
    foe.hp -= DAMAGE;
    if (shot.chill) foe.slow = 3;
    return false;
  });
  // One marble per lane rolls when a foe gets past everything, and clears its lane once.
  s.marbles.forEach((marble, row) => {
    if (marble === 'ready' && s.foes.some((foe) => foe.row === row && foe.x < LEFT - 6)) {
      s.marbles[row] = 14;
      event = 'marble';
    }
    if (typeof marble !== 'number') return;
    const x = marble + 260 * dt;
    for (const foe of s.foes) if (foe.row === row && Math.abs(foe.x - x) < 22) foe.hp = 0;
    s.marbles[row] = x > WIDTH + 20 ? 'gone' : x;
  });
  s.toys = s.toys.filter((toy) => toy.hp > 0);
  s.foes = s.foes.filter((foe) => {
    if (foe.hp > 0) return true;
    s.score += FOES[foe.kind].points;
    if (event !== 'boom' && event !== 'marble') event = 'kill';
    return false;
  });
  for (const blast of s.blasts) blast.age += dt;
  s.blasts = s.blasts.filter((blast) => blast.age < 0.4);
  return s.foes.some((foe) => foe.x < -12) ? 'lost' : event;
}
export const bonus = (s: State): number => s.marbles.filter((m) => m === 'ready').length * 100;
