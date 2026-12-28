import type { APIRoute } from 'astro';
import { games } from '../../lib/games.ts';
import { readShot, shotsOf } from '../../lib/shots.ts';

export const getStaticPaths = () => games.flatMap((game) => shotsOf(game).map((n) => ({ params: { name: `${game.slug}-${n}` }, props: { slug: game.slug, n } })));
export const GET: APIRoute<{ slug: string; n: number }> = ({ props }) =>
  new Response(new Uint8Array(readShot(props.slug, props.n)), { headers: { 'Content-Type': 'image/webp' } });
