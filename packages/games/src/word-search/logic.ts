import type { Random } from '@gp/game-sdk';

export type Level = 'easy' | 'medium' | 'hard';
/** Grid size, number of words, and the directions words may run in (row step, column step). */
export const LEVELS: Record<Level, { size: number; words: number; steps: [number, number][] }> = {
  easy: { size: 8, words: 6, steps: [[0, 1], [1, 0]] },
  medium: { size: 10, words: 8, steps: [[0, 1], [1, 0], [1, 1], [-1, 1]] },
  hard: { size: 12, words: 10, steps: [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]] },
};
export interface Puzzle { size: number; letters: string[]; words: { word: string; cells: number[] }[] }

export const line = (size: number, from: number, [dr, dc]: readonly [number, number], length: number): number[] | null => {
  const row = Math.floor(from / size) + dr * (length - 1);
  const col = (from % size) + dc * (length - 1);
  return row < 0 || row >= size || col < 0 || col >= size ? null : Array.from({ length }, (_, i) => from + i * (dr * size + dc));
};
/** The cells between two cells on one straight line, both included. */
export function between(size: number, a: number, b: number): number[] | null {
  const dr = Math.floor(b / size) - Math.floor(a / size);
  const dc = (b % size) - (a % size);
  const length = Math.max(Math.abs(dr), Math.abs(dc));
  if (dr && dc && Math.abs(dr) !== Math.abs(dc)) return null;
  return line(size, a, [Math.sign(dr), Math.sign(dc)], length + 1);
}
export function makePuzzle(list: string[], level: Level, random: Random): Puzzle {
  const { size, words: wanted, steps } = LEVELS[level];
  const fits = list.filter((word) => [...word].length <= size);
  for (;;) {
    const letters = Array<string>(size * size).fill('');
    const words: Puzzle['words'] = [];
    const pool = fits.map((word) => ({ word, at: random() })).sort((a, b) => a.at - b.at).map(({ word }) => word);
    for (const word of pool) {
      if (words.length === wanted) break;
      // A word inside another one could be found in two places.
      if (words.some((other) => other.word.includes(word) || word.includes(other.word))) continue;
      const chars = [...word];
      for (let tries = 0; tries < 150; tries++) {
        const cells = line(size, Math.floor(random() * size * size), steps[Math.floor(random() * steps.length)], chars.length);
        if (!cells || cells.some((cell, i) => letters[cell] && letters[cell] !== chars[i])) continue;
        cells.forEach((cell, i) => (letters[cell] = chars[i]));
        words.push({ word, cells });
        break;
      }
    }
    if (words.length < wanted) continue;
    // Filling with letters of the hidden words keeps the gaps from giving themselves away.
    const source = words.flatMap(({ word }) => [...word]);
    const filled = letters.map((letter) => letter || source[Math.floor(random() * source.length)]);
    if (words.every(({ word }) => places(filled, size, word) === 1)) return { size, letters: filled, words };
  }
}
/** In how many places a word can be read. A word that reads the same backwards counts once. */
export function places(letters: string[], size: number, word: string): number {
  const chars = [...word];
  const found = new Set<string>();
  for (let from = 0; from < size * size; from++) for (const step of LEVELS.hard.steps) {
    const cells = line(size, from, step, chars.length);
    if (cells?.every((cell, i) => letters[cell] === chars[i])) found.add([...cells].sort((a, b) => a - b).join());
  }
  return found.size;
}
