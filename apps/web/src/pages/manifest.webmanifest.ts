import type { APIRoute } from 'astro';
import { site } from '../config/site.ts';

export const GET: APIRoute = () =>
  new Response(JSON.stringify({
    name: site.name,
    short_name: site.name,
    start_url: '/',
    display: 'standalone',
    background_color: '#0d3b42',
    theme_color: '#0d3b42',
    icons: [
      ...[192, 512].map((n) => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
  }), { headers: { 'Content-Type': 'application/manifest+json' } });
