import type { Game } from '@gp/games/schema';
import { games } from './games.ts';
import { related, tagWeights } from './recommend.ts';

// Build-time only. All languages share the same set of related slugs.
export const weights = tagWeights(games);
const cache = new Map<string, Game[]>();

export function suggestionsFor(game: Game): Game[] {
  let picks = cache.get(game.slug);
  if (!picks) {
    picks = related(game, games, 6, weights);
    cache.set(game.slug, picks);
  }
  return picks;
}
