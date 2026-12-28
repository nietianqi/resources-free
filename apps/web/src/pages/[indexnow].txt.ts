import type { APIRoute } from 'astro';
import { loadEnv } from 'vite';

/** IndexNow checks that this file exists before it accepts addresses from "pnpm indexnow". */
const key = (process.env.INDEXNOW_KEY ?? loadEnv('production', process.cwd(), '').INDEXNOW_KEY ?? '').trim();
if (key && !/^[a-zA-Z0-9-]{8,128}$/.test(key)) throw new Error('INDEXNOW_KEY needs 8 to 128 letters, digits or hyphens');

export const getStaticPaths = () => (key ? [{ params: { indexnow: key } }] : []);
export const GET: APIRoute = () => new Response(key);
