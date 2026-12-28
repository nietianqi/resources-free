import type { Card } from './card.ts';

type Taste = Pick<Card, 'slug' | 'category' | 'tags' | 'rank'>;

/** Rare tags say more about a game than common ones. */
export function tagWeights(pool: Taste[]): Map<string, number> {
  const seen = new Map<string, number>();
  for (const game of pool) for (const tag of game.tags) seen.set(tag, (seen.get(tag) ?? 0) + 1);
  return new Map([...seen].map(([tag, n]) => [tag, Math.log(1 + pool.length / n)]));
}

function rankBy<T extends Taste>(pool: T[], skip: Set<string>, score: (game: T) => number, count: number): T[] {
  return pool
    .filter((game) => !skip.has(game.slug))
    .map((game) => ({ game, value: score(game) + 1 / (game.rank + 1) }))
    .sort((a, b) => b.value - a.value || a.game.rank - b.game.rank)
    .slice(0, count)
    .map(({ game }) => game);
}

/** Games similar to one game: shared tags and the same category, with editors' rank as tie-breaker. */
export function related<T extends Taste>(game: Taste, pool: T[], count: number, weights = tagWeights(pool)): T[] {
  return rankBy(pool, new Set([game.slug]), (other) =>
    (other.category === game.category ? 1.5 : 0) +
    other.tags.reduce((sum, tag) => sum + (game.tags.includes(tag) ? weights.get(tag)! : 0), 0), count);
}

export interface Play { slug: string; plays: number; lastPlayed: number }

/** Suggestions from this browser's own history. Recent and frequent games count more. */
export function forPlayer<T extends Taste>(history: Play[], pool: T[], count: number, now = Date.now()): T[] {
  const bySlug = new Map(pool.map((game) => [game.slug, game]));
  const weights = tagWeights(pool);
  const tags = new Map<string, number>();
  const categories = new Map<string, number>();
  for (const { slug, plays, lastPlayed } of history) {
    const game = bySlug.get(slug);
    if (!game) continue;
    const days = Math.max(0, now - lastPlayed) / 86_400_000;
    const interest = Math.log2(1 + plays) * 0.5 ** (days / 14);
    categories.set(game.category, (categories.get(game.category) ?? 0) + interest);
    for (const tag of game.tags) tags.set(tag, (tags.get(tag) ?? 0) + interest * weights.get(tag)!);
  }
  return rankBy(pool, new Set(history.map((h) => h.slug)), (game) =>
    (categories.get(game.category) ?? 0) + game.tags.reduce((sum, tag) => sum + (tags.get(tag) ?? 0), 0), count);
}
