import type { Game } from './schema.ts';

/** The first 25 games went online together and are listed as they are. Review them 90 days after launch. Never add to this list. */
const LAUNCH = new Set(['number-merge-2048', 'gem-match', 'sudoku', 'snake', 'brick-breaker', 'minesweeper', 'gomoku', 'canyon-runner', 'memory-match',
  'fifteen-puzzle', 'klondike-solitaire', 'block-fit', 'bubble-pop', 'crystal-defense', 'highway-dash', 'color-pour', 'star-patrol', 'corner-cafe',
  'river-road', 'triple-tiles', 'picture-logic', 'crate-keeper', 'reversi', 'sky-stack', 'four-in-a-row']);

/**
 * What a language version still lacks before search engines may list it. Only things a script can see:
 * a finished round, touch controls, a proofread text and a local name need a person. See the README.
 */
export function indexProblems(game: Game, screenshots: number): string[] {
  const problems: string[] = [];
  for (const [lang, text] of Object.entries(game.i18n)) {
    if (!text.index) continue;
    const lacks = (what: string) => problems.push(`${game.slug}/${lang}: ${what}`);
    if (text.shots.length !== screenshots) lacks(`${screenshots} screenshots, but ${text.shots.length} captions in "shots"`);
    if (LAUNCH.has(game.slug)) continue;
    if (!screenshots) lacks('no screenshot');
    if (!text.facts) lacks('no "facts"');
    if (!text.guide && !text.stuck) lacks('no "guide" or "stuck"');
  }
  return problems;
}
