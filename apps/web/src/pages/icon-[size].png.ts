import { readFile } from 'node:fs/promises';
import type { APIRoute } from 'astro';
import sharp from 'sharp';

/** Google Search does not list SVG among its icon formats, and phones want PNG for the home screen. */
export const getStaticPaths = () => [96, 180, 192, 512].map((size) => ({ params: { size: String(size) } }));
export const GET: APIRoute = async ({ params }) => {
  const size = Number(params.size);
  const svg = await readFile('public/favicon.svg');
  const icon = sharp(svg, { density: (72 * size) / 32 }).resize(size, size);
  // iOS paints transparent corners black.
  if (size === 180) icon.flatten({ background: '#0d3b42' });
  return new Response(new Uint8Array(await icon.png().toBuffer()), { headers: { 'Content-Type': 'image/png' } });
};
