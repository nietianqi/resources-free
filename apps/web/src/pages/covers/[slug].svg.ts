import type { APIRoute } from 'astro';
import { coverSvg, games } from '@gp/games/catalog';

export const getStaticPaths = () => games.map((game) => ({ params: { slug: game.slug } }));
export const GET: APIRoute = ({ params }) => new Response(coverSvg(params.slug!), { headers: { 'Content-Type': 'image/svg+xml' } });
