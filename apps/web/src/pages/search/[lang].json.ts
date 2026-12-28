import type { APIRoute } from 'astro';
import { langs, type Lang } from '../../i18n/config.ts';
import { games, toCard } from '../../lib/games.ts';

export const getStaticPaths = () => langs.map((lang) => ({ params: { lang } }));
export const GET: APIRoute = ({ params }) => Response.json(games.map((game) => toCard(game, params.lang as Lang)));
