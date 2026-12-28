import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { coverSvg, games } from '@gp/games/catalog';

/** Share images. Social networks do not accept SVG, so the covers are turned into PNG at build time. */
const cover = (slug: string, width: number, height: number) =>
  sharp(Buffer.from(coverSvg(slug)), { density: 144 }).resize(width, height, { fit: 'cover' }).png({ palette: true }).toBuffer();

async function collage(): Promise<Buffer> {
  const picks = games.slice(0, 6);
  const tiles = await Promise.all(picks.map(async (game, i) => ({ input: await cover(game.slug, 392, 307), left: (i % 3) * 404, top: Math.floor(i / 3) * 323 })));
  return sharp({ create: { width: 1200, height: 630, channels: 3, background: '#0d3b42' } }).composite(tiles).png({ palette: true }).toBuffer();
}

export const getStaticPaths = () => ['site', ...games.map((game) => game.slug)].map((slug) => ({ params: { slug } }));
export const GET: APIRoute = async ({ params }) => {
  const image = params.slug === 'site' ? await collage() : await cover(params.slug!, 1200, 630);
  return new Response(new Uint8Array(image), { headers: { 'Content-Type': 'image/png' } });
};
