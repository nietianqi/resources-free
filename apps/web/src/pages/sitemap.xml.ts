import type { APIRoute } from 'astro';
import { site as config } from '../config/site.ts';
import { collectionIds } from '../i18n/collections.ts';
import { DEFAULT_LANG, LANGS, langs, path, type Lang } from '../i18n/config.ts';
import { changed, games, inCategory, indexed, isSmall, paged, usedCategories } from '../lib/games.ts';

import type { Game } from '@gp/games/schema';

interface Entry { page: string; available: Lang[]; lastmod?: string }

/** Lists only canonical pages. One file holds up to 50,000 addresses, which is enough for 1,000 games in 5 languages. */
export const GET: APIRoute = ({ site }) => {
  const latest = (list: Game[]) => list.map(changed).sort().at(-1);
  const entries: Entry[] = [
    { page: '', available: langs, lastmod: latest(games) },
    ...paged(games, config.pageSize).map((p) => ({ page: p.number === 1 ? 'games/' : `games/page/${p.number}/`, available: langs, lastmod: latest(p.items) })),
    { page: 'top/', available: langs },
    { page: 'new/', available: langs, lastmod: latest(games) },
    { page: 'daily/', available: langs },
    { page: 'daily-sudoku/', available: langs },
    { page: 'collections/', available: langs },
    ...collectionIds.map((id) => ({ page: `collections/${id}/`, available: langs })),
    ...usedCategories.filter((c) => !isSmall(c)).flatMap((c) => paged(inCategory(c), config.pageSize).map((p) => ({
      page: `category/${c}/${p.number === 1 ? '' : `${p.number}/`}`, available: langs, lastmod: latest(p.items),
    }))),
    ...games.map((game) => ({ page: `games/${game.slug}/`, available: indexed(game), lastmod: changed(game) })),
    ...['about/', 'privacy/', 'credits/'].map((page) => ({ page, available: langs })),
  ];
  const url = (lang: Lang, page: string) => new URL(path(lang, page), site).href;
  const body = entries.flatMap(({ page, available, lastmod }) => {
    if (!available.length) return [];
    const links = [...available.map((l) => [LANGS[l].hreflang, url(l, page)]), ['x-default', url(available.includes(DEFAULT_LANG) ? DEFAULT_LANG : available[0], page)]]
      .map(([hreflang, href]) => `<xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}"/>`).join('');
    return available.map((lang) => `<url><loc>${url(lang, page)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}${links}</url>`);
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
