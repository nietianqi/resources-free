export const COLUMNS = 12;
export const ROWS = 8;
export type MapName = 'easy' | 'hard';
/** Corners of the path, in cells. It starts and ends outside the board. */
export const PATHS: Record<MapName, [number, number][]> = {
  easy: [[-1, 1], [9, 1], [9, 3], [2, 3], [2, 6], [12, 6]],
  hard: [[-1, 4], [3, 4], [3, 1], [8, 1], [8, 6], [12, 6]],
};
export type TowerKind = 'bolt' | 'cannon' | 'frost';
export const TOWERS: Record<TowerKind, { cost: number; range: number; reload: number; damage: number }> = {
  bolt: { cost: 50, range: 2.4, reload: 0.5, damage: 9 },
  cannon: { cost: 90, range: 2.1, reload: 1.5, damage: 26 },
  frost: { cost: 70, range: 2, reload: 0.9, damage: 5 },
};
export const WAVES = 20;
export type FoeKind = 'scout' | 'walker' | 'brute';
const FOES: Record<FoeKind, { hp: number; speed: number; gold: number }> = {
  scout: { hp: 20, speed: 1.9, gold: 5 },
  walker: { hp: 36, speed: 1.15, gold: 6 },
  brute: { hp: 150, speed: 0.75, gold: 18 },
};
export interface Tower { id: number; kind: TowerKind; x: number; y: number; level: number; wait: number; aim: number }
export interface Foe { id: number; kind: FoeKind; hp: number; full: number; far: number; slow: number }
export interface Flash { kind: TowerKind; x: number; y: number; toX: number; toY: number; age: number }
export interface State {
  map: MapName; gold: number; lives: number; wave: number; score: number;
  towers: Tower[]; foes: Foe[]; queue: { kind: FoeKind; wait: number }[]; flashes: Flash[]; ids: number;
}
export const create = (map: MapName): State => ({ map, gold: 160, lives: 15, wave: 0, score: 0, towers: [], foes: [], queue: [], flashes: [], ids: 0 });

/** Position on the path after `far` cells. Null once the end is reached. */
export function along(map: MapName, far: number): { x: number; y: number } | null {
  const points = PATHS[map];
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const length = Math.abs(bx - ax) + Math.abs(by - ay);
    if (far <= length) return { x: ax + ((bx - ax) * far) / length, y: ay + ((by - ay) * far) / length };
    far -= length;
  }
  return null;
}
export const pathCells = (map: MapName): Set<number> => {
  const cells = new Set<number>();
  for (let far = 0; ; far++) {
    const at = along(map, far);
    if (!at) return cells;
    if (at.x >= 0 && at.x < COLUMNS) cells.add(at.y * COLUMNS + at.x);
  }
};

export function waveOf(n: number): { kind: FoeKind; wait: number }[] {
  const list: { kind: FoeKind; wait: number }[] = [];
  const add = (kind: FoeKind, count: number, wait: number) => {
    for (let i = 0; i < count; i++) list.push({ kind, wait: i ? wait : 1.2 });
  };
  add('walker', 5 + Math.floor(n * 0.7), 0.85);
  if (n % 3 === 2) add('scout', 5 + Math.floor(n * 0.8), 0.42);
  if (n >= 5 && n % 2) add('brute', 1 + Math.floor(n / 5), 1.7);
  return list;
}
export const strength = (wave: number): number => 1 + (wave - 1) * 0.2 + (wave - 1) ** 2 * 0.027;

export const stats = (tower: Pick<Tower, 'kind' | 'level'>) => {
  const base = TOWERS[tower.kind];
  return { range: base.range + (tower.level - 1) * 0.3, reload: base.reload * 0.92 ** (tower.level - 1), damage: base.damage * 1.75 ** (tower.level - 1) };
};
export const upgradeCost = (tower: Tower): number | null => (tower.level >= 4 ? null : Math.round(TOWERS[tower.kind].cost * (0.5 + tower.level * 0.45)));
export function worth(tower: Tower): number {
  let paid = TOWERS[tower.kind].cost;
  for (let level = 1; level < tower.level; level++) paid += upgradeCost({ ...tower, level })!;
  return Math.floor(paid * 0.7);
}
export function build(s: State, kind: TowerKind, x: number, y: number): boolean {
  const { cost } = TOWERS[kind];
  if (s.gold < cost || x < 0 || y < 0 || x >= COLUMNS || y >= ROWS || pathCells(s.map).has(y * COLUMNS + x) || s.towers.some((t) => t.x === x && t.y === y)) return false;
  s.gold -= cost;
  s.towers.push({ id: ++s.ids, kind, x, y, level: 1, wait: 0, aim: 0 });
  return true;
}
export function upgrade(s: State, tower: Tower): boolean {
  const cost = upgradeCost(tower);
  if (cost === null || s.gold < cost) return false;
  s.gold -= cost;
  tower.level++;
  return true;
}
export function sell(s: State, tower: Tower): void {
  s.gold += worth(tower);
  s.towers = s.towers.filter((t) => t !== tower);
}
export const isQuiet = (s: State): boolean => !s.foes.length && !s.queue.length;
export function callWave(s: State): boolean {
  if (!isQuiet(s) || s.wave >= WAVES) return false;
  s.queue = waveOf(++s.wave);
  return true;
}

export type Outcome = '' | 'leak' | 'lost' | 'cleared' | 'won';
export function step(s: State, dt: number): { outcome: Outcome; kills: number } {
  let outcome: Outcome = '';
  let kills = 0;
  if (isQuiet(s)) return { outcome, kills };
  if (s.queue.length && (s.queue[0].wait -= dt) <= 0) {
    const { kind } = s.queue.shift()!;
    const hp = FOES[kind].hp * strength(s.wave);
    s.foes.push({ id: ++s.ids, kind, hp, full: hp, far: 0, slow: 0 });
  }
  for (const foe of s.foes) {
    foe.slow = Math.max(0, foe.slow - dt);
    foe.far += FOES[foe.kind].speed * (foe.slow ? 0.5 : 1) * dt;
    if (along(s.map, foe.far)) continue;
    foe.hp = -Infinity;
    s.lives = Math.max(0, s.lives - (foe.kind === 'brute' ? 3 : 1));
    outcome = s.lives ? 'leak' : 'lost';
  }
  s.foes = s.foes.filter((foe) => foe.hp > 0);
  for (const tower of s.towers) {
    tower.wait -= dt;
    if (tower.wait > 0) continue;
    const { range, reload, damage } = stats(tower);
    const near = s.foes.flatMap((foe) => {
      const at = along(s.map, foe.far)!;
      return foe.hp > 0 && Math.hypot(at.x - tower.x, at.y - tower.y) <= range ? [{ foe, at }] : [];
    });
    if (!near.length) continue;
    // The first in line, but frost prefers those that are not slowed yet.
    near.sort((a, b) => (tower.kind === 'frost' ? a.foe.slow - b.foe.slow : 0) || b.foe.far - a.foe.far);
    const { foe, at } = near[0];
    tower.wait = reload;
    tower.aim = Math.atan2(at.y - tower.y, at.x - tower.x);
    s.flashes.push({ kind: tower.kind, x: tower.x, y: tower.y, toX: at.x, toY: at.y, age: 0 });
    foe.hp -= damage;
    if (tower.kind === 'frost') foe.slow = 1.6 + tower.level * 0.2;
    if (tower.kind === 'cannon')
      for (const other of s.foes) {
        const there = other === foe ? null : along(s.map, other.far);
        if (there && Math.hypot(there.x - at.x, there.y - at.y) < 1.1) other.hp -= damage * 0.7;
      }
  }
  for (const foe of s.foes) {
    if (foe.hp > 0) continue;
    kills++;
    s.gold += FOES[foe.kind].gold;
    s.score += FOES[foe.kind].gold * 2;
  }
  s.foes = s.foes.filter((foe) => foe.hp > 0);
  for (const flash of s.flashes) flash.age += dt;
  s.flashes = s.flashes.filter((flash) => flash.age < 0.18);
  if (outcome !== 'lost' && isQuiet(s)) {
    s.gold += 20 + s.wave * 2;
    s.score += 50;
    if (s.wave === WAVES) s.score += s.lives * 50;
    outcome = s.wave === WAVES ? 'won' : 'cleared';
  }
  return { outcome, kills };
}
