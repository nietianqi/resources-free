export const WIDTH = 360;
export const HEIGHT = 540;
export const FLOOR = 30;
export const START = 190;
const EXACT = 5;

export interface Block { x: number; width: number }
export interface State { floors: Block[]; moving: Block & { direction: 1 | -1 }; perfect: number }

export const speedAt = (floors: number): number => Math.min(430, 150 + floors * 5);
const enter = (width: number, floors: number): State['moving'] => (floors % 2 ? { x: WIDTH - width, width, direction: -1 } : { x: 0, width, direction: 1 });

export const create = (): State => ({ floors: [{ x: (WIDTH - START) / 2, width: START }], moving: enter(START, 0), perfect: 0 });

export function step(state: State, dt: number): void {
  const m = state.moving;
  m.x += m.direction * speedAt(state.floors.length) * dt;
  if (m.x <= 0 || m.x >= WIDTH - m.width) {
    m.direction = m.x <= 0 ? 1 : -1;
    m.x = Math.max(0, Math.min(WIDTH - m.width, m.x));
  }
}
/** Drops the moving block. Returns what was cut off, or null when it missed the tower. */
export function drop(state: State): { cut: Block | null; perfect: boolean } | null {
  const top = state.floors.at(-1)!;
  const m = state.moving;
  const off = m.x - top.x;
  if (Math.abs(off) <= EXACT) {
    state.perfect++;
    // From the third exact drop in a row the tower grows wider again.
    const width = state.perfect >= 3 ? Math.min(START, top.width + 12) : top.width;
    state.floors.push({ x: Math.max(0, Math.min(WIDTH - width, top.x - (width - top.width) / 2)), width });
    state.moving = enter(width, state.floors.length);
    return { cut: null, perfect: true };
  }
  const width = top.width - Math.abs(off);
  if (width <= 0) return null;
  state.perfect = 0;
  const x = Math.max(m.x, top.x);
  state.floors.push({ x, width });
  const cut = { x: off > 0 ? x + width : m.x, width: Math.abs(off) };
  state.moving = enter(width, state.floors.length);
  return { cut, perfect: false };
}
