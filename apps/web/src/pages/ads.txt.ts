import type { APIRoute } from 'astro';
import { loadEnv } from 'vite';

/** Built from ADSENSE_PUBLISHER_ID. Without it the file only holds a comment. */
export const GET: APIRoute = () => {
  const id = process.env.ADSENSE_PUBLISHER_ID ?? loadEnv('production', process.cwd(), '').ADSENSE_PUBLISHER_ID;
  return new Response(id ? `google.com, ${id}, DIRECT, f08c47fec0942fa0\n` : '# No ad sellers yet\n');
};
