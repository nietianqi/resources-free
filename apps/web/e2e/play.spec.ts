import { expect, test, type FrameLocator, type Page } from '@playwright/test';
import { findMove, type Grid } from '../../../packages/games/src/gem-match/logic.ts';

async function open(page: Page, slug: string): Promise<FrameLocator> {
  await page.goto(`/games/${slug}/`);
  await page.locator('main button.btn-sun').click();
  const game = page.frameLocator('main iframe');
  await expect(game.locator('.gp-bar')).toBeVisible();
  // Keys only reach the game once its frame has the focus.
  await expect.poll(() => game.locator('body').evaluate(() => document.hasFocus())).toBe(true);
  return game;
}
const stat = (game: FrameLocator, name: string) => game.locator('.gp-stats div', { has: game.getByText(name, { exact: true }) }).locator('dd');

test('pressing Play before the scripts have loaded still starts the game', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/_astro/Player*.js', async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto('/games/snake/', { waitUntil: 'commit' });
  await page.locator('[data-play]').click();
  await expect(page.locator('main iframe')).toHaveCount(0);
  release();
  await expect(page.frameLocator('main iframe').locator('.gp-bar')).toBeVisible();
});

test('gomoku: the computer answers and undo takes both stones back', async ({ page }) => {
  const game = await open(page, 'gomoku');
  await game.locator('.goban button').nth(112).click();
  await expect(game.locator('.goban .two')).toHaveCount(1);
  await game.getByRole('button', { name: 'Undo' }).click();
  await expect(game.locator('.goban .one, .goban .two')).toHaveCount(0);
});

test('gem match: a valid swap costs a move and scores', async ({ page }) => {
  const game = await open(page, 'gem-match');
  const cells = await game.locator('.gems button').evaluateAll((nodes) =>
    nodes.map((n) => [Number((n as HTMLElement).dataset.cell), Number(n.getAttribute('aria-label')!.split(': ')[1])]));
  const grid: Grid = Array(64).fill(null);
  for (const [cell, kind] of cells) grid[cell] = { id: cell, kind };
  const [a, b] = findMove(grid)!;
  await game.locator(`[data-cell="${a}"]`).click();
  await game.locator(`[data-cell="${b}"]`).click();
  await expect(stat(game, 'Moves')).toHaveText('23');
  await expect(stat(game, 'Goal')).not.toHaveText(/^0\//);
  await expect(game.locator('.gems button')).toHaveCount(64);
});

test('memory match: can be finished and keeps the result', async ({ page }) => {
  const game = await open(page, 'memory-match');
  const faces = await game.locator('.memory svg').evaluateAll((nodes) => nodes.map((n) => n.innerHTML));
  for (const [i, face] of faces.entries()) {
    const mate = faces.indexOf(face, i + 1);
    if (mate < 0) continue;
    await game.locator('.memory button').nth(i).click();
    await game.locator('.memory button').nth(mate).click();
  }
  await expect(game.locator('.gp-overlay')).toContainText('6');
  await expect(stat(game, 'Best')).toHaveText('6');
  await page.goto('/zh/my-games/');
  const results = page.locator('section').filter({ has: page.getByRole('heading', { name: '最佳成绩' }) });
  await expect(results.getByRole('link')).toContainText('简单');
  await expect(results.getByRole('link')).toContainText('步数6');
  await page.reload();
  await expect(results.getByRole('link')).toHaveAttribute('href', '/zh/games/memory-match/');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: '删除我的数据' }).click();
  await expect(results.getByRole('link')).toHaveCount(0);
});

test('sudoku: hints lead to a finished puzzle', async ({ page }) => {
  const game = await open(page, 'sudoku');
  const hint = game.getByRole('button', { name: 'Hint' });
  for (let i = 0; i < 60 && !(await game.locator('.gp-overlay').isVisible()); i++) await hint.click();
  await expect(game.locator('.gp-overlay h2')).toHaveText('New best');
  await expect(game.locator('.sudoku .bad')).toHaveCount(0);
});

test('minesweeper: the first dig opens an area and flags count down', async ({ page }) => {
  const game = await open(page, 'minesweeper');
  await game.locator('.field button').nth(40).click();
  expect(await game.locator('.field .open').count()).toBeGreaterThan(8);
  await game.locator('.field button:not(.open)').first().click({ button: 'right' });
  await expect(stat(game, 'Mines')).toHaveText('9');
});

test('fifteen puzzle: pressing a tile in line with the gap moves it', async ({ page }) => {
  const game = await open(page, 'fifteen-puzzle');
  for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowLeft']) await page.keyboard.press(key);
  expect(Number(await stat(game, 'Moves').textContent())).toBeGreaterThan(0);
});

test('snake: turns, dies at the wall and can start again', async ({ page }) => {
  const game = await open(page, 'snake');
  await game.locator('.gp-cta').click();
  await page.keyboard.press('ArrowUp');
  await expect(game.locator('.gp-overlay')).toBeVisible({ timeout: 10_000 });
  await game.locator('.gp-cta').click();
  await expect(game.locator('.gp-overlay')).toBeHidden();
});

test('brick breaker: launching the ball breaks bricks', async ({ page }) => {
  const game = await open(page, 'brick-breaker');
  await game.locator('.gp-cta').click();
  await page.keyboard.press('Space');
  await expect(stat(game, 'Score')).not.toHaveText('0', { timeout: 10_000 });
});

test('the browser tab going to the background pauses a run', async ({ page }) => {
  const game = await open(page, 'canyon-runner');
  await game.locator('.gp-cta').click();
  await page.frames()[1].evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(game.locator('.gp-overlay h2')).toHaveText('Paused');
});

const givens = (game: FrameLocator) => game.locator('.sudoku button').evaluateAll((cells) => cells.map((c) => (c.classList.contains('given') ? c.textContent : '.')).join(''));

test('daily sudoku: same puzzle for a date, apart from the free game, with a streak', async ({ page, browser }, info) => {
  await page.clock.setFixedTime(new Date('2026-12-28T23:50:00Z'));
  let game = await open(page, 'sudoku');
  const mode = () => game.getByRole('combobox');
  const hint = () => game.getByRole('button', { name: 'Hint' });
  const board = () => game.locator('.sudoku button').allTextContents();
  await hint().click();
  const free = await board();

  // Switching to the daily puzzle and back keeps the free board.
  await mode().selectOption('daily');
  const first = await givens(game);
  await hint().click();
  const daily = await board();
  await mode().selectOption('easy');
  expect(await board()).toEqual(free);

  // The home page link opens the daily puzzle with its progress, and a reload keeps it.
  await page.goto('/');
  await page.getByRole('link', { name: /Daily Sudoku/ }).click();
  await expect(page).toHaveURL('/daily-sudoku/');
  await page.locator('main button.btn-sun').click();
  game = page.frameLocator('main iframe');
  await expect(mode()).toHaveValue('daily');
  expect(await board()).toEqual(daily);

  // Another player far away gets the same puzzle for the same date.
  const other = await browser.newContext({ baseURL: info.project.use.baseURL, timezoneId: 'Pacific/Auckland' });
  const elsewhere = await other.newPage();
  await elsewhere.clock.setFixedTime(new Date('2026-12-28T00:30:00+13:00'));
  expect(await givens(await openDaily(elsewhere))).toBe(first);
  await other.close();

  const finish = async () => {
    for (let i = 0; i < 60 && !(await game.locator('.gp-overlay').isVisible()); i++) await hint().click();
    await expect(game.locator('.gp-overlay h2')).toHaveText("Today's puzzle is done");
  };
  await finish();
  await expect(game.locator('.gp-overlay p')).toContainText('Day streak: 1');

  // The result can be sent to a friend together with the address of the daily page.
  await page.frames()[1].evaluate(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text: string) => { document.body.dataset.copied = text; } }, configurable: true });
  });
  await game.getByRole('button', { name: 'Share result' }).click();
  await expect(game.locator('.gp-overlay p')).toContainText('Result copied');
  expect(await game.locator('body').getAttribute('data-copied')).toMatch(/^Daily Sudoku 2026-12-28\nTime: .+Day streak: 1\nhttp.+\/daily-sudoku\/$/);
  await game.getByRole('button', { name: 'Free play' }).click();
  expect(await board()).toEqual(free);

  // A finished day stays finished. After local midnight there is a new puzzle and the streak goes on.
  game = await openDaily(page);
  await expect(game.locator('.gp-overlay')).toContainText('Day streak: 1');
  await page.clock.setFixedTime(new Date('2026-12-29T00:05:00Z'));
  game = await openDaily(page);
  await expect(game.locator('.gp-overlay')).toHaveCount(0);
  expect(await givens(game)).not.toBe(first);
  await finish();
  await expect(game.locator('.gp-overlay p')).toContainText('Day streak: 2');
  await page.goto('/zh/my-games/');
  await expect(page.getByRole('main')).toContainText('每日一题');
});

async function openDaily(page: Page): Promise<FrameLocator> {
  await page.goto('/games/sudoku/?mode=daily');
  await page.locator('main button.btn-sun').click();
  const game = page.frameLocator('main iframe');
  await expect(game.getByRole('combobox')).toHaveValue('daily');
  return game;
}

test('sudoku: a save from before the daily puzzle still loads', async ({ page }) => {
  let game = await open(page, 'sudoku');
  await game.getByRole('button', { name: 'Hint' }).click();
  const before = await game.locator('.sudoku button').allTextContents();
  // Reduce the save to the fields the first version wrote.
  await page.goto('/my-games/');
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('player');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const store = request.result.transaction('saves', 'readwrite').objectStore('saves');
      const get = store.get('sudoku');
      get.onsuccess = () => {
        const { level, givens, solution, grid, notes, seconds } = get.result.data;
        store.put({ ...get.result, data: { givens, solution, level, grid, notes, seconds } }).onsuccess = () => {
          request.result.close();
          resolve();
        };
      };
    };
  }));
  game = await open(page, 'sudoku');
  expect(await game.locator('.sudoku button').allTextContents()).toEqual(before);
});

test('without ad settings nothing is requested from other sites', async ({ page, baseURL }) => {
  const foreign: string[] = [];
  page.on('request', (request) => !request.url().startsWith(baseURL!) && !/^(data|blob):/.test(request.url()) && foreign.push(request.url()));
  for (const path of ['/', '/games/', '/my-games/']) await page.goto(path, { waitUntil: 'networkidle' });
  await open(page, 'gem-match');
  await page.waitForTimeout(500);
  expect(foreign).toEqual([]);
});
