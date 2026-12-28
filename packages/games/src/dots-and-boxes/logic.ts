import type { Random } from '@gp/game-sdk';

export type Level = 'easy' | 'medium' | 'hard';
export type Who = 0 | 1 | 2;
export const SIZE = 5;
/** The first half of the edges lies flat: rows of 5, six rows. The others stand: rows of 6, five rows. */
export const FLAT = SIZE * (SIZE + 1);
export const EDGES = FLAT * 2;
export interface State { edges: Who[]; boxes: Who[]; turn: 1 | 2 }
export const create = (turn: 1 | 2 = 1): State => ({ edges: Array<Who>(EDGES).fill(0), boxes: Array<Who>(SIZE * SIZE).fill(0), turn });
/** Top, bottom, left and right edge of a box. */
export const sides = (box: number): number[] => {
  const row = Math.floor(box / SIZE);
  const col = box % SIZE;
  return [box, box + SIZE, FLAT + row * (SIZE + 1) + col, FLAT + row * (SIZE + 1) + col + 1];
};
const TOUCH: number[][] = Array.from({ length: EDGES }, (_, edge) => Array.from({ length: SIZE * SIZE }, (_, box) => box).filter((box) => sides(box).includes(edge)));
const count = (edges: Who[], box: number) => sides(box).filter((edge) => edges[edge]).length;
export const open = (s: State): number[] => s.edges.flatMap((who, edge) => (who ? [] : [edge]));

/** Draws a line. Whoever closes a box owns it and draws again. Returns the boxes closed. */
export function draw(s: State, edge: number): number[] {
  if (s.edges[edge]) return [];
  s.edges[edge] = s.turn;
  const closed = TOUCH[edge].filter((box) => count(s.edges, box) === 4);
  for (const box of closed) s.boxes[box] = s.turn;
  if (!closed.length) s.turn = s.turn === 1 ? 2 : 1;
  return closed;
}
export const isOver = (s: State): boolean => s.boxes.every(Boolean);
export const owned = (s: State, who: Who): number => s.boxes.filter((box) => box === who).length;
/** How many boxes the other side can take at once after this line. */
export function gives(s: State, edge: number): number {
  const next: State = { edges: [...s.edges], boxes: [...s.boxes], turn: s.turn };
  draw(next, edge);
  let taken = 0;
  for (;;) {
    const line = open(next).find((e) => TOUCH[e].some((box) => count(next.edges, box) === 3));
    if (line === undefined) return taken;
    taken += draw(next, line).length;
  }
}
/** Every level closes a box when it can. Medium avoids giving one away, hard gives away as few as possible. */
export function chooseEdge(s: State, level: Level, random: Random): number {
  const edges = open(s);
  const any = (list: number[]) => list[Math.floor(random() * list.length)];
  const closing = edges.filter((edge) => TOUCH[edge].some((box) => count(s.edges, box) === 3));
  if (closing.length) return any(closing);
  if (level === 'easy') return any(edges);
  const safe = edges.filter((edge) => TOUCH[edge].every((box) => count(s.edges, box) < 2));
  if (safe.length) return any(safe);
  if (level === 'medium') return any(edges);
  const rated = edges.map((edge) => ({ edge, cost: gives(s, edge) }));
  const low = Math.min(...rated.map((r) => r.cost));
  return any(rated.filter((r) => r.cost === low).map((r) => r.edge));
}
