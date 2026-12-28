import type { Random } from '@gp/game-sdk';

export type Level = 'easy' | 'medium' | 'hard';
/** Colors to choose from, holes in the code, tries, and whether a color may appear twice. */
export const LEVELS: Record<Level, { colors: number; holes: number; tries: number; twice: boolean }> = {
  easy: { colors: 6, holes: 4, tries: 10, twice: false },
  medium: { colors: 6, holes: 4, tries: 8, twice: true },
  hard: { colors: 8, holes: 5, tries: 10, twice: true },
};
export function makeCode(level: Level, random: Random): number[] {
  const { colors, holes, twice } = LEVELS[level];
  const left = Array.from({ length: colors }, (_, i) => i);
  return Array.from({ length: holes }, () => {
    const at = Math.floor(random() * left.length);
    return twice ? left[at] : left.splice(at, 1)[0];
  });
}
/** exact: right color in the right hole. near: right color in another hole. Each peg counts once. */
export function check(code: number[], guess: number[]): { exact: number; near: number } {
  const exact = code.filter((color, i) => guess[i] === color).length;
  const count = (list: number[], color: number) => list.filter((c) => c === color).length;
  const shared = [...new Set(code)].reduce((sum, color) => sum + Math.min(count(code, color), count(guess, color)), 0);
  return { exact, near: shared - exact };
}
/** How many codes still fit everything that is known. */
export function fitting(level: Level, tries: { guess: number[]; exact: number; near: number }[]): number {
  const { colors, holes, twice } = LEVELS[level];
  let total = 0;
  const code: number[] = [];
  const go = () => {
    if (code.length === holes) {
      if (tries.every((row) => { const r = check(code, row.guess); return r.exact === row.exact && r.near === row.near; })) total++;
      return;
    }
    for (let color = 0; color < colors; color++) {
      if (!twice && code.includes(color)) continue;
      code.push(color);
      go();
      code.pop();
    }
  };
  go();
  return total;
}
