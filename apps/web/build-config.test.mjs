import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adsEnabled, getSite, validateAds } from './build-config.mjs';

test('local preview has a default, Pages requires a canonical production origin', () => {
  assert.equal(getSite({}), 'http://localhost:4321');
  const pages = { CF_PAGES: '1', CF_PAGES_URL: 'https://preview.pages.dev' };
  for (const SITE_URL of ['', 'https://example.com', 'https://localhost', 'http://games.example.org', 'https://games.example.org/en/']) {
    assert.throws(() => getSite({ ...pages, SITE_URL }), /SITE_URL/);
  }
  assert.equal(getSite({ ...pages, SITE_URL: 'https://games.example.org/' }), 'https://games.example.org');
});

test('ad IDs match ads.txt, and disabled or verification-only configurations work', () => {
  const valid = { PUBLIC_ADSENSE_CLIENT: 'ca-pub-1234567890123456', ADSENSE_PUBLISHER_ID: 'pub-1234567890123456' };
  validateAds({});
  validateAds(valid);
  validateAds({ ADSENSE_PUBLISHER_ID: valid.ADSENSE_PUBLISHER_ID });
  assert.throws(() => validateAds({ ...valid, ADSENSE_PUBLISHER_ID: 'pub-2234567890123456' }));
  assert.throws(() => validateAds({ PUBLIC_H5_GAMES_ADS: '1' }));
  assert.throws(() => validateAds({ ...valid, PUBLIC_AD_SLOT_LIST: 'abc' }));
});

test('ads run on the production branch only', () => {
  const PUBLIC_ADSENSE_CLIENT = 'ca-pub-1234567890123456';
  const pages = { CF_PAGES: '1', PUBLIC_ADSENSE_CLIENT };
  assert.equal(adsEnabled({}), false);
  assert.equal(adsEnabled({ PUBLIC_ADSENSE_CLIENT }), true);
  assert.equal(adsEnabled({ ...pages, CF_PAGES_BRANCH: 'main' }), true);
  assert.equal(adsEnabled({ ...pages, CF_PAGES_BRANCH: 'new-game' }), false);
  assert.equal(adsEnabled({ ...pages, CF_PAGES_BRANCH: 'live', PRODUCTION_BRANCH: 'live' }), true);
});
