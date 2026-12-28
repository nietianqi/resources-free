// Tells Bing and other IndexNow engines which pages changed: pnpm indexnow 2026-12-28
// Run it after a release. It reads the live sitemap and sends every address changed on or after that day.
import { fileURLToPath } from 'node:url';

try {
  process.loadEnvFile(fileURLToPath(new URL('../apps/web/.env', import.meta.url)));
} catch { /* the values may come from the shell instead */ }
const { SITE_URL, INDEXNOW_KEY: key } = process.env;
const since = process.argv[2];
if (!SITE_URL || !key || !/^\d{4}-\d\d-\d\d$/.test(since ?? '')) {
  console.error('Usage: pnpm indexnow YYYY-MM-DD, with SITE_URL and INDEXNOW_KEY set in apps/web/.env');
  process.exit(1);
}
const site = new URL(SITE_URL).origin;
const load = async (url) => {
  const response = await fetch(url);
  if (!response.ok) throw Error(`${url}: ${response.status}`);
  return response.text();
};
if ((await load(`${site}/${key}.txt`)).trim() !== key) throw Error('The key file on the site does not match INDEXNOW_KEY.');
const urlList = [...(await load(`${site}/sitemap.xml`)).matchAll(/<url><loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)]
  .filter(([, , changed]) => changed >= since).map(([, url]) => url);
for (let i = 0; i < urlList.length; i += 10_000) {
  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(site).host, key, urlList: urlList.slice(i, i + 10_000) }),
  });
  if (!response.ok) throw Error(`IndexNow answered ${response.status}`);
}
console.log(`${urlList.length} addresses changed since ${since} were sent.`);
