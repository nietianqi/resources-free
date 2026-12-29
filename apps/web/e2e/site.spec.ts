import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const games = readdirSync(new URL('../../../packages/games/src', import.meta.url), { withFileTypes: true })
  .flatMap((d) => {
    const file = new URL(`../../../packages/games/src/${d.name}/game.json`, import.meta.url);
    if (!d.isDirectory() || !existsSync(file)) return [];
    const game = JSON.parse(readFileSync(file, 'utf8'));
    return game.status === 'published' && game.source.type === 'internal' ? [{ slug: d.name, category: game.category as string, tags: game.tags as string[], input: game.input as string[] }] : [];
  });
const slugs = games.map((game) => game.slug);
const memory = games.filter((game) => game.tags.includes('memory'));
const shot = (name: string, project: string) => (process.env.SHOTS ? { path: `${process.env.SHOTS}/${project}-${name}.png` } : null);

function watch(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  page.on('response', (response) => response.status() >= 400 && problems.push(`${response.status()} ${response.url()}`));
  return problems;
}
async function open(page: Page, slug: string, lang = '') {
  await page.goto(`${lang}/games/${slug}/`);
  await page.locator('main button.btn-sun').click();
  const game = page.frameLocator('main iframe');
  await expect(game.locator('.gp-bar')).toBeVisible();
  await expect(page.locator('main [role=status]').first()).toBeHidden();
  return game;
}

for (const slug of slugs)
  test(`${slug} starts and fits its frame`, async ({ page }, info) => {
    const problems = watch(page);
    const game = await open(page, slug);
    const cta = game.locator('.gp-overlay .gp-cta').first();
    if (await cta.isVisible()) await cta.click();
    await page.waitForTimeout(500);
    const fits = await page.frames()[1].evaluate(() => {
      const box = document.querySelector('.gp-stage')!.getBoundingClientRect();
      return [...document.querySelectorAll('.gp-stage > *, .gp-bar > *, .gp-tools > *')].every((el) => {
        const r = el.getBoundingClientRect();
        return r.left >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
      }) && box.height > 200;
    });
    expect(fits).toBe(true);
    const look = await page.frames()[1].evaluate(() => {
      const stage = document.querySelector('.gp-stage')!.getBoundingClientRect();
      const board = document.querySelector('.gp-stage > *')!.getBoundingClientRect();
      return { offset: Math.abs(stage.left + stage.right - board.left - board.right) / 2, styles: document.querySelectorAll('head style').length, bg: getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() };
    });
    expect(look.offset).toBeLessThan(2);
    // Each game brings only its own theme.
    const css = `../../packages/games/src/${slug}/style.css`;
    if (existsSync(css)) expect(look.bg).toBe(/--bg: (#\w+)/.exec(readFileSync(css, 'utf8'))![1]);
    const target = shot(slug, info.project.name);
    if (target) await page.screenshot(target);
    expect(problems).toEqual([]);
  });

for (const path of ['/', '/zh/', '/ja/games/', '/es/top/', '/ja/new/', '/pt/category/logic/', '/es/collections/', '/pt/collections/save-and-resume/', '/my-games/', '/about/', '/zh/privacy/', '/ja/credits/', '/zh/games/sudoku/', '/ja/daily-sudoku/', '/pt/daily/', '/zh/daily/', '/es/collections/two-players/', '/games/gomoku/', '/es/games/color-pour/', '/pt/games/fifteen-puzzle/', '/ja/collections/one-thumb/', '/es/collections/brain-training/', '/es/my-games/', '/ja/games/picture-logic/'])
  test(`page ${path} loads without overflow`, async ({ page }, info) => {
    const problems = watch(page);
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(await page.locator('header nav').evaluate((nav) => nav.scrollWidth - nav.clientWidth)).toBeLessThanOrEqual(0);
    const target = shot(`page${path.replaceAll('/', '_')}`, info.project.name);
    if (target) await page.screenshot({ ...target, fullPage: true });
    expect(problems).toEqual([]);
  });

test('search suggests, and the full list filters', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/_astro/SearchBox*.js', async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto('/zh/', { waitUntil: 'commit' });
  const box = page.getByRole('combobox');
  await box.click();
  await box.pressSequentially('扫雷');
  release();
  await expect(page.getByRole('option').first()).toContainText('扫雷');
  await box.press('ArrowDown');
  await box.press('Enter');
  await expect(page).toHaveURL('/zh/games/minesweeper/');

  await page.goto('/games/?q=sudko');
  await expect(page.locator('main .game-grid:visible li').first()).toContainText('Sudoku');
  await page.locator('main input[type=search]').fill('');
  await page.locator('main select').first().selectOption('arcade');
  await expect(page.locator('main .game-grid:visible li')).toHaveCount(games.filter((game) => game.category === 'arcade').length);
  await expect(page).toHaveURL('/games/?category=arcade');
  await page.locator('main input[type=search]').fill('zzzzzz');
  await expect(page.locator('main [role=status]')).toContainText('No game matches');
});

test('progress, favourites and history survive a reload, then can be deleted', async ({ page }) => {
  let game = await open(page, 'number-merge-2048');
  for (const key of ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowDown', 'ArrowLeft']) {
    await page.keyboard.press(key);
    await page.waitForTimeout(150);
  }
  const before = await game.locator('.merge').getAttribute('aria-label');
  await page.getByRole('button', { name: 'Add to favorites' }).click();
  await expect(page.getByRole('button', { name: 'Remove from favorites' })).toBeVisible();
  game = await open(page, 'number-merge-2048');
  await expect(game.locator('.merge')).toHaveAttribute('aria-label', before!);

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Keep playing' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Picked for you' })).toBeVisible();
  await page.goto('/my-games/');
  await expect(page.locator('main .game-grid')).toHaveCount(2);
  page.on('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Delete my data' }).click();
  await expect(page.locator('main .game-grid')).toHaveCount(0);
});

test('a finished run records a best score and keeps it', async ({ page }) => {
  let game = await open(page, 'canyon-runner');
  await game.locator('.gp-cta').click();
  await expect(game.locator('.gp-overlay')).toBeVisible({ timeout: 15_000 });
  const best = game.locator('.gp-stats dd').nth(1);
  const value = Number(await best.textContent());
  expect(value).toBeGreaterThan(5);
  game = await open(page, 'canyon-runner');
  await expect(game.locator('.gp-stats dd').nth(1)).toHaveText(String(value));
});

test('games speak the page language', async ({ page }) => {
  const game = await open(page, 'snake', '/ja');
  await expect(game.locator('.gp-overlay h2')).toHaveText('スネーク');
  await expect(game.locator('.gp-stats dt').first()).toHaveText('スコア');
});

test('a game that cannot load offers a retry', async ({ page }) => {
  await page.route('**/play/snake/**', (route) => route.fulfill({ contentType: 'text/html', body: '<script>parent.postMessage({ns:"gp",v:1,type:"error",message:"x"},"*")</script>' }));
  await page.goto('/games/snake/');
  await page.locator('main button.btn-sun').click();
  await expect(page.getByRole('alert')).toContainText('did not start');
  const library = await page.context().newPage();
  await library.goto('/my-games/');
  await expect(library.getByText('Nothing played yet.', { exact: false })).toBeVisible();
  await library.close();
  await page.unroute('**/play/snake/**');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.frameLocator('main iframe').locator('.gp-bar')).toBeVisible();
});

test('minesweeper page explains the reasoning in the page language', async ({ page }, info) => {
  await page.goto('/zh/games/minesweeper/');
  await expect(page.getByRole('heading', { name: '怎样推断下一个安全格' })).toBeVisible();
  await expect(page.locator('main ol.space-y-6 > li')).toHaveCount(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const target = shot('guide', info.project.name);
  if (target) await page.locator('main ol.space-y-6').screenshot(target);
});

test('typing into the list before its scripts arrive keeps the search', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/_astro/Browser.*.js', async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto('/zh/games/?from=home#main', { waitUntil: 'commit' });
  const field = page.locator('main input[type=search]');
  try {
    await field.fill('memory');
    await expect(page.locator('main select').first()).toBeDisabled();
  } finally {
    release();
  }
  await expect(page).toHaveURL('/zh/games/?from=home&q=memory#main');
  await expect(field).toHaveValue('memory');
  await expect(page.locator('main .game-grid:visible li')).toHaveCount(memory.length);
});

test('controls combine with search, survive reload and reset to the static list', async ({ page }) => {
  await page.goto('/zh/');
  await page.getByRole('navigation', { name: '分类' }).getByRole('link', { name: /全部游戏/ }).click();
  const initial = await page.locator('main .game-grid:visible li').count();
  await page.locator('main input[type=search]').fill('memory');
  await page.getByRole('combobox', { name: '操作方式' }).selectOption('keyboard');
  // Memory Match has no keyboard control.
  await expect(page.locator('main .game-grid:visible li')).toHaveCount(memory.filter((game) => game.input.includes('keyboard')).length);
  await expect(page.locator('main .game-grid:visible a[href="/zh/games/memory-match/"]')).toHaveCount(0);
  await page.getByRole('combobox', { name: '操作方式' }).selectOption('touch');
  await expect(page).toHaveURL('/zh/games/?q=memory&input=touch');
  await page.reload();
  await expect(page.locator('main .game-grid:visible a[href="/zh/games/memory-match/"]')).toBeVisible();
  await page.getByRole('button', { name: '重置筛选' }).click();
  await expect(page).toHaveURL('/zh/games/');
  await expect(page.locator('main .game-grid:visible li')).toHaveCount(initial);
});

test('SEO output is consistent', async ({ page, request }) => {
  await page.goto('/ja/games/gomoku/');
  const canonical = await page.locator('link[rel=canonical]').getAttribute('href');
  expect(new URL(canonical!).pathname).toBe('/ja/games/gomoku/');
  await expect(page.locator('link[rel=alternate][hreflang]')).toHaveCount(6);
  for (const block of await page.locator('script[type="application/ld+json"]').allTextContents()) expect(JSON.parse(block)['@context']).toBe('https://schema.org');

  const game = JSON.parse((await page.locator('script[type="application/ld+json"]').allTextContents()).find((b) => b.includes('VideoGame'))!);
  expect(game).toMatchObject({ '@type': ['VideoGame', 'WebApplication'], applicationCategory: 'GameApplication' });
  for (const url of [...game.screenshot.map((u: string) => new URL(u).pathname), '/icon-96.png', '/icon-180.png', '/icon-512.png']) expect((await request.get(url)).headers()['content-type'], url).toMatch(/image\/(webp|png)/);
  await expect(page.locator('main [data-play]').locator('..').locator('img')).toHaveAttribute('alt', /五目並べ/);

  const xml = await (await request.get('/sitemap.xml')).text();
  const paths = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  expect(new Set(paths).size).toBe(paths.length);
  // verify-dist checks every page on disk. Keep HTTP probes bounded as the catalog grows.
  // Every category has at least four games now, so search engines may list all of them.
  for (const category of ['racing', 'defense', 'simulation']) expect(paths).toContain(`/category/${category}/`);
  await page.goto('/zh/category/racing/');
  await expect(page.locator('meta[name=robots][content*=noindex]')).toHaveCount(0);
  await expect(page.locator('main .game-grid li')).toHaveCount(4);
  for (const p of paths.filter((_, i) => i % Math.ceil(paths.length / 20) === 0)) {
    const response = await request.get(p);
    expect(response.status(), p).toBe(200);
    await response.dispose();
  }
  expect((await request.get('/og/gomoku.png')).headers()['content-type']).toContain('image/png');
});

test('new games are listed by date and long categories lead to collections', async ({ page }) => {
  await page.goto('/zh/');
  await page.locator('main a[href="/zh/new/"]').click();
  await expect(page.locator('main ul > li')).toHaveCount(40);
  const dates = await page.locator('main time').evaluateAll((all) => all.map((time) => time.getAttribute('datetime')!));
  expect(dates).toEqual([...dates].sort().reverse());
  await page.goto('/zh/category/logic/');
  await page.locator('main nav a[href="/zh/collections/mental-math/"]').click();
  await expect(page.locator('main h1')).toHaveText('口算和数学游戏');
});

test('the chart names ten games and a reason for each', async ({ page }) => {
  await page.goto('/es/top/');
  await expect(page.locator('main ol > li')).toHaveCount(10);
  await expect(page.locator('main ol > li').first()).toContainText('diez segundos');
});

test.describe('language of a first visit', () => {
  test.use({ locale: 'ja-JP' });
  test('plain addresses follow the browser, a choice is kept, and language addresses stay put', async ({ page }) => {
    await page.goto('/games/snake/?from=mail#main');
    await expect(page).toHaveURL('/ja/games/snake/?from=mail#main');
    await page.goto('/zh/');
    await expect(page).toHaveURL('/zh/');
    await expect(page.locator('#lang-hint')).toBeVisible();

    await page.goto('/');
    await expect(page).toHaveURL('/ja/');
    await page.locator('header summary').click();
    await page.locator('header a[data-lang=en]').click();
    await expect(page).toHaveURL('/');
    await page.goto('about:blank');
    await page.goto('/top/');
    await expect(page).toHaveURL('/top/');
    await expect(page.locator('#lang-hint')).toBeHidden();
  });
  test('switching works when storage is blocked', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }));
    await page.goto('/ja/');
    await page.locator('header summary').click();
    await page.locator('header a[data-lang=en]').click();
    await expect(page).toHaveURL('/');
    await page.waitForTimeout(300);
    await expect(page).toHaveURL('/');
  });
});
test('browser fallback and manual switch retain filters and anchors', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'languages', { get: () => ['de-DE', 'ja-JP'] }));
  const suffix = 'games/?from=mail&input=touch&sort=name#main';
  await page.goto('/' + suffix);
  await expect(page).toHaveURL('/ja/' + suffix);
  await expect(page.locator('main select').last()).toHaveValue('name');
  await page.locator('header summary').click();
  await page.locator('header a[data-lang=zh]').click();
  await expect(page).toHaveURL('/zh/' + suffix);
  await expect(page.locator('main select').nth(1)).toHaveValue('touch');
  await page.goto('/');
  await expect(page).toHaveURL('/zh/');
});

test('collection hub and localized game aliases lead to playable games', async ({ page }) => {
  await page.goto('/ja/collections/');
  await expect(page.locator('main a[href^="/ja/collections/"]')).toHaveCount(13);
  await page.locator('main a[href="/ja/collections/vs-computer/"]').click();
  await expect(page.locator('main ul').first().locator('li')).toHaveCount(8);
  await page.goto('/ja/games/');
  await page.getByRole('searchbox').fill('ナンプレ');
  await expect(page.locator('main a[href*="/games/"]').first()).toHaveAttribute('href', '/ja/games/sudoku/');
});

test.describe('a language without a version', () => {
  test.use({ locale: 'fr-FR' });
  test('gets English', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL('/');
    await expect(page.locator('#lang-hint')).toBeHidden();
  });
});

test('collections, the surprise button and links back from a game', async ({ page }) => {
  await page.goto('/pt/');
  await page.locator('main a[href="/pt/collections/relaxing/"]').click();
  await expect(page.locator('h1')).toHaveText('Jogos relaxantes');
  await expect(page.locator('main ul').first().locator('li')).toHaveCount(6);
  await page.locator('main a[href="/pt/games/color-pour/"]').click();
  await expect(page.locator('dl a[href="/pt/collections/relaxing/"]')).toBeVisible();
  await page.locator('a[data-surprise]').click();
  await expect(page).toHaveURL(/\/pt\/games\/(?!color-pour)[a-z0-9-]+\/$/);
});

test('progress can be saved to a file and loaded in another browser', async ({ page, browser }, info) => {
  await page.goto('/games/snake/');
  await page.getByRole('button', { name: 'Add to favorites' }).click();
  await expect(page.getByRole('button', { name: 'Remove from favorites' })).toBeVisible();
  await page.goto('/my-games/');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a copy' }).click()]);
  expect(download.suggestedFilename()).toMatch(/^my-games-\d{4}-\d\d-\d\d\.json$/);
  const file = info.outputPath('copy.json');
  await download.saveAs(file);

  const other = await (await browser.newContext({ locale: 'en-US', baseURL: info.project.use.baseURL })).newPage();
  await other.goto('/my-games/');
  await expect(other.getByText('No favorites yet.')).toBeVisible();
  await other.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(other.locator('[role=status]').last()).toHaveText('This file is not a copy of your progress.');
  await other.locator('input[type=file]').setInputFiles(file);
  await expect(other.locator('[role=status]').last()).toHaveText('Your progress has been added.');
  await expect(other.locator('main a[href="/games/snake/"]').first()).toBeVisible();
  await other.context().close();
});

test('an ad place without an ad disappears and comes back with a late ad', async ({ page }) => {
  // The build has no ad account, so the markup of AdSlot is added here to check its styles.
  await page.goto('/games/snake/');
  await page.evaluate(() => document.querySelector('main')!.insertAdjacentHTML('beforeend', '<aside data-ad><p>Ad</p><ins style="display:block;min-height:280px"></ins></aside>'));
  const box = page.locator('[data-ad]');
  const status = (value: string) => box.locator('ins').evaluate((ins, v) => ins.setAttribute('data-ad-status', v), value);
  await expect(box).toBeVisible();
  await status('unfilled');
  await expect(box).toBeHidden();
  await status('filled');
  await expect(box).toBeVisible();
  await box.evaluate((el) => { el.classList.add('ad-late'); el.querySelector('ins')!.removeAttribute('data-ad-status'); });
  await expect(box).toBeHidden();
  await status('filled');
  await expect(box).toBeVisible();
});
