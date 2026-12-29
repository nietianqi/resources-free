import { draughts } from '../boards/draughts.ts';

export const game = draughts({ size: 8, rows: 2, behind: 1, ways: [[0, -1], [1, 0], [0, 1], [-1, 0]], back: false });
