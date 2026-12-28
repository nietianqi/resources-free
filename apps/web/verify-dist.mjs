import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';
import { adsEnabled } from './build-config.mjs';

const root = fileURLToPath(new URL('./dist/', import.meta.url));
const MAX_FILES = 20_000;
const MAX_BYTES = 25 * 1024 * 1024;
const files = new Set();
let largest = { path: '', bytes: 0 };

function scan(prefix) {
  for (const item of readdirSync(join(root, prefix), { withFileTypes: true })) {
    const path = prefix + item.name;
    if (item.isDirectory()) {
      scan(path + '/');
      continue;
    }
    files.add(path);
    const bytes = statSync(join(root, path)).size;
    if (bytes > largest.bytes) largest = { path, bytes };
  }
}

scan('');
console.log('Pages: %d / %d files. Largest: %s (%d bytes).', files.size, MAX_FILES, largest.path, largest.bytes);
if (files.size > MAX_FILES || largest.bytes > MAX_BYTES) throw Error('Cloudflare Pages Free limit exceeded.');
if (files.size >= MAX_FILES * 0.8 || largest.bytes >= MAX_BYTES * 0.8) console.warn('Approaching Pages Free limits.');

const env = { ...loadEnv('production', fileURLToPath(new URL('.', import.meta.url)), ''), ...process.env };
if (!adsEnabled(env)) {
  for (const file of files) {
    if (file.endsWith('.html') && readFileSync(join(root, file), 'utf8').includes('googlesyndication.com')) throw Error('Ad code in a build without ads: ' + file);
  }
}

const read = (path) => readFileSync(join(root, path), 'utf8');
const sitemap = read('sitemap.xml');
function alternates(markup, href) {
  const result = new Map();
  for (const [, lang, url] of markup.matchAll(/<(?:xhtml:)?link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)) {
    if (result.has(lang)) throw Error('Duplicate hreflang ' + lang + ' on ' + href);
    result.set(lang, url);
  }
  if (!result.has('x-default')) throw Error('Missing x-default on ' + href);
  return result;
}

const entries = [...sitemap.matchAll(/<url><loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)];
const locations = entries.map((m) => m[1]);
const groups = new Map(entries.map(([, href, body]) => [href, alternates(body, href)]));
const seen = new Set(locations);
if (!seen.size || seen.size !== locations.length) throw Error('Empty sitemap or duplicate URLs.');
const site = new URL(locations[0]).origin;
if (!read('robots.txt').includes('Sitemap: ' + site + '/sitemap.xml')) throw Error('robots.txt sitemap mismatch');
for (const href of locations) {
  const url = new URL(href);
  const file = url.pathname.slice(1) + 'index.html';
  if (url.origin !== site || !files.has(file)) throw Error('Broken sitemap URL: ' + href);
  const html = read(file);
  if (!html.includes('<link rel="canonical" href="' + href + '"') || html.includes('content="noindex"')) {
    throw Error('Noncanonical or noindex sitemap entry: ' + href);
  }
  const htmlGroup = alternates(html, href);
  const group = groups.get(href);
  const lang = /<html lang="([^"]+)"/.exec(html)?.[1];
  if (group.get(lang) !== href || htmlGroup.size !== group.size) throw Error('Wrong alternate group on ' + href);
  for (const [code, url] of group) {
    if (htmlGroup.get(code) !== url || groups.get(url)?.get(lang) !== href) {
      throw Error('Inconsistent hreflang ' + code + ' on ' + href);
    }
  }
}

// Every page is either listed, marked noindex, or points to another address as canonical.
const titles = new Map();
const links = new Map();
for (const file of files) {
  if (!file.endsWith('index.html')) continue;
  const html = read(file);
  const own = site + '/' + file.slice(0, -'index.html'.length);
  if (!seen.has(own)) {
    const canonical = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1];
    if (!html.includes('content="noindex"') && !seen.has(canonical)) throw Error('Missing sitemap entry or valid canonical: ' + own);
    continue;
  }
  for (const text of [/<title>([^<]+)/, /<meta name="description" content="([^"]+)/].map((pattern) => pattern.exec(html)?.[1])) {
    if (!text) throw Error('No title or description: ' + own);
    if (titles.has(text)) throw Error('Same title or description on ' + own + ' and ' + titles.get(text));
    titles.set(text, own);
  }
  for (const href of new Set([...html.matchAll(/<a [^>]*href="(\/[^"?#]*)/g)].map((m) => site + m[1]))) {
    if (href !== own) links.set(href, (links.get(href) ?? 0) + 1);
    if (!files.has(href.slice(site.length + 1) + 'index.html')) throw Error('Broken link on ' + own + ': ' + href);
  }
}
const MIN_LINKS = 3;
for (const href of seen) if (href.includes('/games/') && (links.get(href) ?? 0) < MIN_LINKS) throw Error('Fewer than ' + MIN_LINKS + ' pages link to ' + href);
if (new URL(site).hostname === 'localhost') console.warn('SITE_URL is not set, so canonical links point to localhost. Do not upload this build.');

console.log('SEO: %d canonical pages on %s verified.', locations.length, site);
