import { expect, test, type Page } from '@playwright/test';
import { goalsFor } from '../src/lib/challenges.ts';

async function open(page: Page, slug: string) {
  await page.goto(`/games/${slug}/`);
  await page.locator('main button.btn-sun').click();
  const game = page.frameLocator('main iframe');
  await expect(game.locator('.gp-bar')).toBeVisible();
  // Keys only reach the game once its frame has the focus.
  await expect.poll(() => game.locator('body').evaluate(() => document.hasFocus())).toBe(true);
  return game;
}
type Game = Awaited<ReturnType<typeof open>>;
const stat = (game: Game, at: number) => game.locator('.gp-stats dd').nth(at);

test('chess: two players reach checkmate, and a half-played game survives a reload', async ({ page }) => {
  let game = await open(page, 'chess');
  const square = (name: string) => game.locator('.chess button').nth('abcdefgh'.indexOf(name[0]) + 8 * (8 - Number(name[1])));
  const move = async (text: string) => {
    await square(text.slice(0, 2)).click();
    await square(text.slice(2)).click();
  };
  await game.locator('.gp-select').selectOption('two');
  for (const text of ['f2f3', 'e7e5', 'g2g4']) await move(text);
  const board = await game.locator('.chess button').evaluateAll((all) => all.map((b) => b.getAttribute('aria-label')).join());
  game = await open(page, 'chess');
  await expect(game.locator('.gp-select')).toHaveValue('two');
  expect(await game.locator('.chess button').evaluateAll((all) => all.map((b) => b.getAttribute('aria-label')).join())).toBe(board);
  await move('d8h4');
  await expect(game.locator('.gp-overlay h2')).toHaveText(/Black/);
});

test('chess: the computer answers', async ({ page }) => {
  const game = await open(page, 'chess');
  await game.locator('.gp-select').selectOption('hard');
  await game.locator('.chess button').nth(52).click();
  await game.locator('.chess button').nth(36).click();
  await expect(stat(game, 0)).toHaveText('You', { timeout: 10_000 });
  await expect(stat(game, 1)).toHaveText('1');
});

test('tic-tac-toe: two players share the screen', async ({ page }) => {
  const game = await open(page, 'tic-tac-toe');
  await game.locator('.gp-select').selectOption('two');
  for (const cell of [0, 3, 1, 4, 2]) await game.locator('.ttt button').nth(cell).click();
  await expect(game.locator('.gp-overlay h2')).toContainText('Player 1');
  await expect(stat(game, 0)).toHaveText('1');
});

test('code breaker: reasoning from the clues finds the code', async ({ page }) => {
  const game = await open(page, 'code-breaker');
  const all: number[][] = [];
  for (let n = 0; n < 1296; n++) {
    const code = [n % 6, Math.floor(n / 6) % 6, Math.floor(n / 36) % 6, Math.floor(n / 216)];
    if (new Set(code).size === 4) all.push(code);
  }
  let left = all;
  for (let row = 0; row < 10 && left.length; row++) {
    const guess = left[0];
    for (const color of guess) await page.keyboard.press(String(color + 1));
    await page.keyboard.press('Enter');
    const marks = game.locator('.row').nth(row).locator('.marks');
    const exact = await marks.locator('.exact').count();
    const near = await marks.locator('.near').count();
    if (exact === 4) break;
    left = left.filter((code) => {
      const e = code.filter((c, i) => c === guess[i]).length;
      return e === exact && code.filter((c) => guess.includes(c)).length - e === near;
    });
    await expect(stat(game, 1)).toHaveText(String(left.length));
  }
  await expect(game.locator('.gp-overlay')).toBeVisible();
  await expect(stat(game, 2)).not.toHaveText('–');
});

test('sea battle: a game runs to its end', async ({ page }) => {
  const game = await open(page, 'sea-battle');
  const cells = game.locator('.battle button');
  for (let i = 0; i < 100; i++) {
    if (await game.locator('.gp-overlay').isVisible()) break;
    await expect(game.locator('.battle:not(.wait), .gp-overlay:not([hidden])').first()).toBeVisible({ timeout: 30_000 });
    const next = await cells.evaluateAll((all) => all.findIndex((b) => !b.className.trim()));
    if (next < 0) break;
    await cells.nth(next).click({ timeout: 3000 }).catch(() => {});
  }
  await expect(game.locator('.gp-overlay')).toBeVisible();
});

test('word search: finding every word wins', async ({ page }) => {
  const game = await open(page, 'word-search');
  const letters = await game.locator('.letters button').allTextContents();
  const words = await game.locator('.words li').allTextContents();
  expect([letters.length, words.length]).toEqual([64, 6]);
  const box = (await game.locator('.letters').boundingBox())!;
  const spot = (cell: number): [number, number] => [box.x + ((cell % 8) + 0.5) * box.width / 8, box.y + (Math.floor(cell / 8) + 0.5) * box.height / 8];
  for (const [i, word] of words.entries()) {
    const [from, to] = [1, 8].flatMap((step) => letters.flatMap((_, cell) => {
      const end = cell + step * (word.length - 1);
      const fits = step === 1 ? Math.floor(cell / 8) === Math.floor(end / 8) : end < 64;
      return fits && [...word].every((c, n) => letters[cell + step * n] === c) ? [cell, end] : [];
    }));
    // Half of the words are dragged, the others tapped at both ends.
    if (i % 2) {
      await page.mouse.move(...spot(from));
      await page.mouse.down();
      await page.mouse.move(...spot(to), { steps: 5 });
      await page.mouse.up();
    } else {
      await page.mouse.click(...spot(to));
      await page.mouse.click(...spot(from));
    }
    await expect(stat(game, 1)).toHaveText(`${i + 1}/6`);
  }
  await expect(game.locator('.gp-overlay')).toBeVisible();
});

test('freecell: following the hints wins the deal', async ({ page }) => {
  const game = await open(page, 'freecell');
  // Tapping the marked card plays the hint.
  for (let i = 0; i < 200 && !(await game.locator('.gp-overlay').isVisible()); i++) {
    await page.frames()[1].evaluate(() => {
      document.querySelectorAll('.shine').forEach((node) => node.classList.remove('shine'));
      const hint = [...document.querySelectorAll<HTMLButtonElement>('.gp-tool')].at(-1)!;
      hint.click();
      document.querySelector<HTMLButtonElement>('.card.shine')?.click();
    });
    await page.waitForTimeout(20);
  }
  await expect(stat(game, 0)).toHaveText('52/52');
  await expect(game.locator('.gp-overlay')).toBeVisible();
});

test('mini golf: a pull makes a stroke', async ({ page }) => {
  const game = await open(page, 'mini-golf');
  await game.locator('.gp-cta').click();
  const box = (await game.locator('canvas').boundingBox())!;
  const at = (x: number, y: number): [number, number] => [box.x + box.width * x, box.y + box.height * y];
  await page.mouse.move(...at(0.5, 0.5));
  await page.mouse.down();
  await page.mouse.move(...at(0.5, 0.65), { steps: 4 });
  await page.mouse.up();
  await expect(stat(game, 3)).toHaveText('1');
});

test('air hockey: both players move at once', async ({ page }) => {
  const game = await open(page, 'air-hockey');
  await game.locator('.gp-select').selectOption('two');
  await game.locator('canvas').click({ position: { x: 5, y: 5 } }).catch(() => {});
  const look = () => game.locator('canvas').screenshot();
  await page.waitForTimeout(900);
  const before = await look();
  await page.keyboard.down('KeyD');
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(400);
  await page.keyboard.up('KeyD');
  await page.keyboard.up('ArrowLeft');
  expect((await look()).equals(before)).toBe(false);
});

test('daily challenges: a goal is ticked off by playing and the third one completes the day', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  const today = goalsFor(new Date().toISOString().slice(0, 10));
  await page.goto('/daily/');
  await expect(page.locator('main a[data-done]')).toHaveCount(3);
  for (const [i, goal] of today.entries()) {
    await page.goto(`/games/${goal.slug}/`);
    await expect(page.locator('[data-goal]')).toContainText('Goal of the day');
    await page.locator('main button.btn-sun').click();
    await expect(page.frameLocator('main iframe').locator('.gp-bar')).toBeVisible();
    // The game reports a result the way its own code does.
    await page.frames()[1].evaluate((g) => {
      const send = (message: object) => parent.postMessage({ ns: 'gp', v: 1, ...message }, location.origin);
      if (g.kind === 'score') send({ type: 'score', mode: 'classic', score: g.n - 1 });
      send('n' in g ? { type: 'score', mode: 'classic', score: g.n } : { type: 'over', mode: 'easy', won: true });
    }, goal);
    await expect(page.locator('[data-goal]')).toContainText(`${i + 1} of 3`);
  }
  await page.locator('[data-goal]').click();
  await expect(page).toHaveURL('/daily/');
  await expect(page.locator('main a[data-done=true]')).toHaveCount(3);
  await expect(page.locator('main dl dd').first()).toHaveText('1');
  await expect(page.locator('main [role=status]')).toContainText('All three done');
  expect(problems).toEqual([]);
});

test.describe('an English browser in Japan', () => {
  test.use({ timezoneId: 'Asia/Tokyo' });
  test('stays English, is offered Japanese, and can refuse for good', async ({ page }) => {
    await page.goto('/games/snake/');
    await expect(page).toHaveURL('/games/snake/');
    const bar = page.locator('#lang-hint');
    await expect(bar.locator('a')).toHaveCount(2);
    await expect(bar.locator('a').first()).toHaveAttribute('href', '/ja/games/snake/');
    await bar.getByText('Stay in English').click();
    await expect(bar).toBeHidden();
    await page.goto('/');
    await expect(bar).toBeHidden();
  });
});
test('a second language in the browser is offered, not forced', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'languages', { get: () => ['en-US', 'zh-CN'] }));
  await page.goto('/top/');
  await expect(page).toHaveURL('/top/');
  await page.locator('#lang-hint a[data-lang=zh]').click();
  await expect(page).toHaveURL('/zh/top/');
  await page.goto('/');
  await expect(page).toHaveURL('/zh/');
});
