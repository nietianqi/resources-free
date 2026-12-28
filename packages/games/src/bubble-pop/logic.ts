import type { Random } from '@gp/game-sdk';

export const COLUMNS = 10;
export const R = 18;
export const ROW = R * Math.sqrt(3);
export const WIDTH = COLUMNS * 2 * R + R;
/** A bubble that settles in this row ends the game. */
export const LAST_ROW = 13;
export const SHOOTER = { x: WIDTH / 2, y: ROW * LAST_ROW + 70 };
export const HEIGHT = SHOOTER.y + 34;
/** Shots without a pop before a new row comes down. */
export const PATIENCE = 5;

export interface State {
  /** rows[r][c] is a colour, or null. */
  rows: (number | null)[][];
  /** Which rows are set half a bubble to the right. Flips whenever a row is added on top. */
  shift: 0 | 1;
  current: number;
  next: number;
  misses: number;
  score: number;
  shots: number;
}
export const coloursAt = (shots: number): number => Math.min(6, 4 + Math.floor(shots / 40));
const colour = (n: number, random: Random) => Math.floor(random() * n);

export const centre = (shift: number, row: number, column: number) => ({
  x: R + column * 2 * R + ((row + shift) % 2 ? R : 0),
  y: R + row * ROW,
});
export function neighbours(shift: number, row: number, column: number): [number, number][] {
  const side = (row + shift) % 2 ? 1 : -1;
  return ([[row, column - 1], [row, column + 1], [row - 1, column], [row - 1, column + side], [row + 1, column], [row + 1, column + side]] as [number, number][])
    .filter(([r, c]) => r >= 0 && c >= 0 && c < COLUMNS);
}
const present = (state: State): number[] => [...new Set(state.rows.flat().filter((v) => v !== null))];
/** Only colours that are still on the board, so no shot is useless. */
export function pickColour(state: State, random: Random): number {
  const list = present(state);
  return list.length ? list[Math.floor(random() * list.length)] : colour(4, random);
}
const newRow = (n: number, random: Random) => Array.from({ length: COLUMNS }, () => colour(n, random));

export function create(random: Random): State {
  const state: State = { rows: Array.from({ length: 6 }, () => newRow(4, random)), shift: 0, current: 0, next: 0, misses: 0, score: 0, shots: 0 };
  state.current = pickColour(state, random);
  state.next = pickColour(state, random);
  return state;
}

/** Follows a shot to the free cell it will settle in. Angle 0 points straight up. */
export function trace(state: State, angle: number): { path: { x: number; y: number }[]; row: number; column: number } {
  let { x, y } = SHOOTER;
  let dx = Math.sin(angle) * 3;
  const dy = -Math.cos(angle) * 3;
  const path = [{ x, y }];
  const hits = () => {
    if (y <= R) return true;
    const near = Math.round((y - R) / ROW);
    for (let r = Math.max(0, near - 1); r <= near + 1; r++)
      for (let c = 0; c < COLUMNS; c++) {
        if (state.rows[r]?.[c] == null) continue;
        const at = centre(state.shift, r, c);
        if (Math.hypot(at.x - x, at.y - y) < R * 1.72) return true;
      }
    return false;
  };
  while (!hits()) {
    x += dx;
    y += dy;
    if (x < R || x > WIDTH - R) {
      x = x < R ? 2 * R - x : 2 * (WIDTH - R) - x;
      dx = -dx;
    }
    path.push({ x, y });
  }
  let best = { row: 0, column: 0, far: Infinity };
  for (let row = 0; row <= LAST_ROW + 1; row++)
    for (let column = 0; column < COLUMNS; column++) {
      if (state.rows[row]?.[column] != null) continue;
      if (row > 0 && !neighbours(state.shift, row, column).some(([r, c]) => state.rows[r]?.[c] != null)) continue;
      const at = centre(state.shift, row, column);
      const far = Math.hypot(at.x - x, at.y - y);
      if (far < best.far) best = { row, column, far };
    }
  path.push(centre(state.shift, best.row, best.column));
  return { path, row: best.row, column: best.column };
}

function group(state: State, start: [number, number][], same: boolean): [number, number][] {
  const list = [...start];
  const seen = new Set(list.map(String));
  for (const [r, c] of list)
    for (const next of neighbours(state.shift, r, c)) {
      const value = state.rows[next[0]]?.[next[1]];
      if (value == null || seen.has(String(next)) || (same && value !== state.rows[r][c])) continue;
      seen.add(String(next));
      list.push(next);
    }
  return list;
}

export interface Landed { popped: { row: number; column: number; colour: number }[]; fell: { row: number; column: number; colour: number }[]; lost: boolean; rowAdded: boolean }

export function settle(state: State, row: number, column: number, random: Random): Landed {
  while (state.rows.length <= row) state.rows.push(Array(COLUMNS).fill(null));
  state.rows[row][column] = state.current;
  state.shots++;
  const remove = (cells: [number, number][]) => cells.map(([r, c]) => {
    const bubble = { row: r, column: c, colour: state.rows[r][c]! };
    state.rows[r][c] = null;
    return bubble;
  });
  const same = group(state, [[row, column]], true);
  let popped: Landed['popped'] = [];
  let fell: Landed['fell'] = [];
  let rowAdded = false;
  if (same.length >= 3) {
    popped = remove(same);
    const held = new Set(group(state, state.rows[0].flatMap((v, c) => (v === null ? [] : [[0, c] as [number, number]])), false).map(String));
    fell = remove(state.rows.flatMap((line, r) => line.flatMap((v, c) => (v === null || held.has(`${r},${c}`) ? [] : [[r, c] as [number, number]]))));
    state.score += popped.length * 10 + fell.length * 20;
    state.misses = 0;
  } else if (++state.misses >= PATIENCE) {
    state.misses = 0;
    addRow(state, random);
    rowAdded = true;
  }
  while (state.rows.length && state.rows.at(-1)!.every((v) => v === null)) state.rows.pop();
  // The board never runs dry.
  if (state.rows.length < 3) {
    state.score += state.rows.length ? 0 : 200;
    for (let i = 0; i < 3; i++) addRow(state, random);
    rowAdded = true;
  }
  state.current = state.next;
  state.next = pickColour(state, random);
  if (!present(state).includes(state.current)) state.current = pickColour(state, random);
  return { popped, fell, lost: state.rows.length > LAST_ROW, rowAdded };
}
function addRow(state: State, random: Random) {
  state.rows.unshift(newRow(coloursAt(state.shots), random));
  state.shift = state.shift ? 0 : 1;
}
