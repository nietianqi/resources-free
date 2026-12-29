import { draughts } from '../boards/draughts.ts';

export const game = draughts({ size: 10, rows: 4, behind: 0, ways: [[-1, -1], [1, -1], [1, 1], [-1, 1]], back: true });
