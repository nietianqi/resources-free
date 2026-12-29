import { seeded, type Random } from '@gp/game-sdk';
import { expect, it } from 'vitest';
import * as binary from './binary-grid/logic.ts';
import * as cageMath from './cage-math/logic.ts';
import * as futoshiki from './futoshiki/logic.ts';
import * as fleet from './hidden-fleet/logic.ts';
import * as hitori from './hitori/logic.ts';
import * as jigsaw from './jigsaw-sudoku/logic.ts';
import * as kakuro from './kakuro/logic.ts';
import * as killer from './killer-sudoku/logic.ts';
import * as lamps from './lamp-room/logic.ts';
import * as mosaic from './mosaic/logic.ts';
import * as blocks from './number-blocks/logic.ts';
import * as path from './number-path/logic.ts';
import * as nurikabe from './nurikabe/logic.ts';
import { cellsOfRegions, solutions, withGiven, type Model } from './puzzle/solver.ts';
import type { Level, Puzzle } from './puzzle/types.ts';
import * as skyline from './skyline/logic.ts';
import * as stars from './star-battle/logic.ts';
import * as tents from './tents-and-trees/logic.ts';
import * as thermometers from './thermometers/logic.ts';
import * as tanks from './water-tanks/logic.ts';

type Make = (level: Level, random: Random) => Puzzle;
const numbers = (list: (number | null)[] | undefined) => list as number[];
const models: Record<string, [Make, (p: Puzzle, level: Level) => Model]> = {
  'killer sudoku': [killer.make, (p, level) => killer.model(level, p.region!, cellsOfRegions(p.region!).map((cells) => Number(p.corner![cells[0]])))],
  'jigsaw sudoku': [jigsaw.make, (p) => jigsaw.model(p.w, p.region!)],
  'cage math': [cageMath.make, (p) => cageMath.model(p.w, p.region!, p.corner!)],
  futoshiki: [futoshiki.make, (p) => futoshiki.model(p.w, p.less!)],
  skyline: [skyline.make, (p) => skyline.model(p.w, [...p.top!, ...p.left!, ...p.right!, ...p.bottom!])],
  kakuro: [kakuro.make, (p) => {
    const black = p.wall!.map((w) => w !== null);
    const runs = kakuro.runsOf(p.w, black);
    return kakuro.model(black, runs, runs.map((run) => Number(p.wall![run.head]!.split('\\')[run.down ? 0 : 1])));
  }],
  'binary grid': [binary.make, (p) => binary.model(p.w)],
  'lamp room': [lamps.make, (p) => lamps.model(p.w, p.wall!)],
  'tents and trees': [tents.make, (p) => tents.model(p.w, p.wall!.flatMap((w, i) => (w ? [i] : [])), numbers(p.top), numbers(p.left))],
  'star battle': [stars.make, (p, level) => stars.model(p.w, stars.LEVELS[level].stars, p.region!)],
  hitori: [hitori.make, (p) => hitori.model(p.w, p.clue!.map(Number))],
  nurikabe: [nurikabe.make, (p) => nurikabe.model(p.w, p.clue!)],
  'hidden fleet': [fleet.make, (p, level) => fleet.model(p.w, fleet.LEVELS[level].ships, numbers(p.top), numbers(p.left))],
  mosaic: [mosaic.make, (p) => mosaic.model(p.w, p.clue!)],
  'water tanks': [tanks.make, (p) => tanks.model(p.w, p.region!, numbers(p.top), numbers(p.left))],
  'number blocks': [blocks.make, (p) => blocks.model(p.w, p.region!)],
  thermometers: [thermometers.make, (p) => thermometers.model(p.w, (p as thermometers.Thermometers).tubes, numbers(p.top), numbers(p.left))],
};
for (const [name, [make, model]] of Object.entries(models)) it(`${name}: the board as shown has only the stored answer`, () => {
  for (const level of ['easy', 'medium', 'hard'] as const) for (const seed of [1, 2, 3]) {
    const p = make(level, seeded(seed));
    const found = solutions(withGiven(model(p, level), p.given), 2, undefined, 200_000);
    expect(found?.length, `${level} ${seed}`).toBe(1);
    found![0].forEach((v, i) => p.wall?.[i] == null && expect(v).toBe(p.solution[i]));
    p.given.forEach((v, i) => v >= 0 && expect(v).toBe(p.solution[i]));
  }
});
it('number path: one path, every step to a neighbor', () => {
  for (const level of ['easy', 'medium', 'hard'] as const) {
    const p = path.make(level, seeded(4));
    expect(path.countPaths(p.w, p.given, 2, 1_000_000)).toBe(1);
    for (let v = 1; v < p.w * p.h; v++) {
      const [a, b] = [p.solution.indexOf(v), p.solution.indexOf(v + 1)];
      expect(Math.max(Math.abs((a % p.w) - (b % p.w)), Math.abs(Math.floor(a / p.w) - Math.floor(b / p.w)))).toBe(1);
    }
  }
});
it('keeps the numbers named in the texts', () => {
  const given = (p: Puzzle) => p.given.filter((v) => v >= 0).length;
  for (const seed of [1, 2, 3, 4]) {
    expect((['easy', 'medium', 'hard'] as const).map((level) => given(jigsaw.make(level, seeded(seed))))).toEqual([14, 16, 26]);
    expect((['easy', 'medium', 'hard'] as const).map((level) => given(binary.make(level, seeded(seed))))).toEqual([14, 20, 28]);
    for (const [level, n] of [['easy', 7], ['medium', 9], ['hard', 9]] as const) expect(given(blocks.make(level, seeded(seed)))).toBeGreaterThanOrEqual(n);
    for (const [level, n] of [['easy', 9], ['medium', 11], ['hard', 13]] as const) expect(given(path.make(level, seeded(seed)))).toBeGreaterThanOrEqual(n);
  }
});
