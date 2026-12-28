import { gameSchema, type Game } from './schema.ts';

/** Every folder with a game.json becomes a game. There is no list to maintain. */
const files = import.meta.glob<unknown>('./*/game.json', { eager: true, import: 'default' });
const covers = import.meta.glob<string>('./*/cover.svg', { eager: true, query: '?raw', import: 'default' });

const entries = new Set(Object.keys(import.meta.glob('./*/main.ts')));
const ranks = new Map<number, string>();

export const allGames: Game[] = Object.entries(files).map(([path, data]) => {
  const slug = path.split('/')[1];
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new Error(`Game folder "${slug}" must be kebab-case`);
  if (slug === 'site' || slug === 'page') throw new Error('Reserved game slug: ' + slug);
  const result = gameSchema.safeParse(data);
  if (!result.success) throw new Error(`Invalid ${slug}/game.json: ${result.error.message}`);
  if (!covers[`./${slug}/cover.svg`]) throw new Error(`Missing ${slug}/cover.svg`);
  const { status, rank, source } = result.data;
  if (source.type === 'internal' && !entries.has(`./${slug}/main.ts`)) throw new Error(`Missing ${slug}/main.ts`);
  if (status === 'published') {
    if (ranks.has(rank)) throw new Error(`Duplicate rank ${rank}: ${ranks.get(rank)} and ${slug}`);
    ranks.set(rank, slug);
  }
  return { slug, ...result.data };
});

/** Drafts are visible while developing and left out of the built site. */
export const games: Game[] = allGames
  .filter((game) => game.status === 'published' || import.meta.env.DEV)
  .sort((a, b) => a.rank - b.rank || a.slug.localeCompare(b.slug));

export const coverSvg = (slug: string): string => covers[`./${slug}/cover.svg`];
