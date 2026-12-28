import type { Direction, Random } from '@gp/game-sdk';

export const COLUMNS = 9;
export type Kind = 'grass' | 'road' | 'river';
/** Items are cars or logs. `x` is the left edge, in cells. */
export interface Row { kind: Kind; speed: number; items: { x: number; width: number }[]; trees: number[]; colour: number }
export interface State { rows: Row[]; row: number; x: number; best: number; camera: number; time: number; dead: '' | 'car' | 'water' | 'late' }
/** Cars and logs leave on one side and come back on the other. */
export const LOOP = COLUMNS + 5;

export function makeRow(index: number, below: Row | undefined, random: Random): Row {
  const row: Row = { kind: 'grass', speed: 0, items: [], trees: [], colour: Math.floor(random() * 5) };
  if (index < 4) return row;
  const roll = random();
  const hard = Math.min(1, index / 120);
  // Water never fills more than two rows in a row, and grass comes back often enough to rest.
  row.kind = roll < 0.3 - hard * 0.1 ? 'grass' : roll < 0.7 ? 'road' : 'river';
  if (row.kind === 'grass') {
    // The middle stays open, so there is always a way through.
    row.trees = [0, 1, 2, 6, 7, 8].filter(() => random() < 0.35);
    return row;
  }
  const side = below && below.kind === row.kind ? -Math.sign(below.speed) : random() < 0.5 ? -1 : 1;
  const river = row.kind === 'river';
  row.speed = side * (river ? 0.8 + random() * 0.7 + hard * 0.5 : 1.3 + random() * 1.6 + hard * 1.4);
  const count = river ? 3 : 2 + Math.floor(random() * (1.3 + hard));
  const start = random() * LOOP;
  for (let i = 0; i < count; i++) {
    const width = river ? 2.4 + random() * 1.1 : random() < 0.2 ? 2 : 1.2;
    row.items.push({ x: (start + (i * LOOP) / count + random() * 0.8) % LOOP, width });
  }
  return row;
}

export function create(random: Random): State {
  const state: State = { rows: [], row: 1, x: 4, best: 0, camera: 0, time: 0, dead: '' };
  grow(state, random);
  return state;
}
function grow(state: State, random: Random) {
  while (state.rows.length < state.row + 18) state.rows.push(makeRow(state.rows.length, state.rows.at(-1), random));
}
/** Where an item is drawn, with room to enter and leave on both sides. */
export const itemX = (x: number): number => x - 4;

export function hop(state: State, direction: Direction, random: Random): boolean {
  if (state.dead) return false;
  let { row, x } = state;
  if (direction === 'up') row++;
  else if (direction === 'down') row--;
  else x += direction === 'left' ? -1 : 1;
  if (row < 0 || row < state.camera - 0.2) return false;
  const target = state.rows[row];
  // Only logs carry the player to places between two cells.
  if (target.kind !== 'river') x = Math.round(x);
  if (x < -0.4 || x > COLUMNS - 0.6 || target.trees.includes(x)) return false;
  state.row = row;
  state.x = Math.max(0, Math.min(COLUMNS - 1, x));
  state.best = Math.max(state.best, row - 1);
  grow(state, random);
  return true;
}
const onLog = (row: Row, x: number) => row.items.some((log) => x + 0.5 > itemX(log.x) + 0.05 && x + 0.5 < itemX(log.x) + log.width - 0.05);

export function step(state: State, dt: number): void {
  if (state.dead) return;
  state.time += dt;
  for (const row of state.rows) for (const item of row.items) item.x = (item.x + row.speed * dt + LOOP) % LOOP;
  const here = state.rows[state.row];
  if (here.kind === 'river') {
    if (!onLog(here, state.x)) state.dead = 'water';
    state.x += here.speed * dt;
    if (state.x < -0.7 || state.x > COLUMNS - 0.3) state.dead = 'water';
  } else if (here.kind === 'road' && here.items.some((car) => state.x + 0.78 > itemX(car.x) && state.x + 0.22 < itemX(car.x) + car.width)) state.dead = 'car';
  // The view moves on slowly by itself and quickly when the player is far ahead.
  const creep = state.best > 0 ? 0.28 + Math.min(0.5, state.best / 200) : 0;
  state.camera += Math.max(creep, (state.row - 4 - state.camera) * 3) * dt;
  if (state.row < state.camera - 0.8) state.dead = 'late';
}
