import { getSite, isPreview, publishedEntries, validateAds } from './build-config.mjs';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

const env = { ...loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), ''), ...process.env };

validateAds(env);
// Values in process.env win over .env files, so this switches ads off everywhere in a preview build.
if (isPreview(env)) process.env.PUBLIC_ADSENSE_CLIENT = process.env.PUBLIC_H5_GAMES_ADS = '';

export default defineConfig({
  // Canonical links, hreflang and the sitemap all use this address.
  site: getSite(env),
  trailingSlash: 'always',
  output: 'static',
  integrations: [react()],
  vite: { plugins: [publishedEntries, tailwindcss()] },
});
