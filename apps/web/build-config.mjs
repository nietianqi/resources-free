import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { normalizePath } from 'vite';

export function getSite(env) {
  const onPages = env.CF_PAGES === '1' || Boolean(env.CF_PAGES_URL);
  if (!onPages && !env.SITE_URL) return 'http://localhost:4321';
  const value = env.SITE_URL?.trim() || '';
  if (!URL.canParse(value)) throw Error('Set SITE_URL to your public HTTPS origin before deploying.');
  const url = new URL(value);
  if (url.origin === 'null' || !['http:', 'https:'].includes(url.protocol) ||
      url.href !== url.origin + '/' || (onPages && (url.protocol !== 'https:' ||
      /(^|\.)(localhost|example\.com)$|^127\.|^\[::1\]$/.test(url.hostname)))) {
    throw Error('Invalid SITE_URL. Use your public HTTPS origin without a path, query or credentials.');
  }
  return url.origin;
}

/** Cloudflare Pages builds every branch. Only the production branch may show ads. */
export const isPreview = (env) => env.CF_PAGES === '1' && env.CF_PAGES_BRANCH !== (env.PRODUCTION_BRANCH || 'main');
export const adsEnabled = (env) => Boolean(env.PUBLIC_ADSENSE_CLIENT) && !isPreview(env);

export function validateAds(env) {
  const client = env.PUBLIC_ADSENSE_CLIENT;
  const publisher = env.ADSENSE_PUBLISHER_ID;
  if (client && (!/^ca-pub-\d{16}$/.test(client) || client.slice(3) !== publisher)) {
    throw Error('PUBLIC_ADSENSE_CLIENT must be ca-pub- plus 16 digits and match ADSENSE_PUBLISHER_ID (pub- plus 16 digits).');
  }
  if (publisher && !/^pub-\d{16}$/.test(publisher)) throw Error('Invalid ADSENSE_PUBLISHER_ID');
  if (env.PUBLIC_H5_GAMES_ADS === '1' && !client) throw Error('H5 ads require PUBLIC_ADSENSE_CLIENT');
  for (const [key, id] of Object.entries(env)) {
    if (key.startsWith('PUBLIC_AD_SLOT_') && id && !/^\d+$/.test(id)) throw Error('Invalid slot ID: ' + key);
  }
}

// A runtime status check after import.meta.glob would still emit draft JS chunks.
// Production registers only approved entries. Development keeps Vite's live glob.
const source = new URL('../../packages/games/src/', import.meta.url);
const entry = normalizePath(fileURLToPath(new URL('mains.ts', source)));
export const publishedEntries = {
  name: 'nookade-published-entries',
  apply: 'build',
  enforce: 'pre',
  load(id) {
    if (normalizePath(id) !== entry) return;
    const imports = [];
    for (const dir of readdirSync(source, { withFileTypes: true })) {
      if (!dir.isDirectory() || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(dir.name)) continue;
      const manifest = fileURLToPath(new URL(dir.name + '/game.json', source));
      // Folders with shared code have no manifest.
      if (!existsSync(manifest)) continue;
      this.addWatchFile(manifest);
      const game = JSON.parse(readFileSync(manifest, 'utf8'));
      if (game.status !== 'published' || game.source?.type !== 'internal') continue;
      const path = JSON.stringify('./' + dir.name + '/main.ts');
      imports.push(path + ': () => import(' + path + ')');
    }
    return 'export const mains = {' + imports.join(',') + '};';
  },
};
