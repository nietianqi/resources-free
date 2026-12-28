export type Level = 'easy' | 'medium' | 'hard';
/** Everything a board shows. It is stored as it is, so it holds plain data only. */
export interface Puzzle {
  w: number;
  h: number;
  /** One value for each cell. Marking games use 1 for marked and 0 for not. Cells with a `wall` do not count. */
  solution: number[];
  /** Filled in at the start, or -1. */
  given: number[];
  /** Cells that are no part of the answer, with the text on them. */
  wall?: (string | null)[];
  /** Number of the area a cell belongs to. Areas get thick borders. */
  region?: number[];
  /** Small text in the corner of a cell. */
  corner?: (string | null)[];
  /** Text in the middle of a cell that can still be marked. */
  clue?: (string | null)[];
  /** Numbers at the ends of the rows and columns. */
  top?: (number | null)[];
  left?: (number | null)[];
  right?: (number | null)[];
  bottom?: (number | null)[];
  /** a < b for two neighbors. */
  less?: [number, number][];
}
