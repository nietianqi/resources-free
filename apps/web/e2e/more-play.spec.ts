import { expect, test, type FrameLocator, type Page } from '@playwright/test';
import * as pouring from '../../../packages/games/src/color-pour/logic.ts';
import * as crates from '../../../packages/games/src/crate-keeper/logic.ts';
import { LEVELS } from '../../../packages/games/src/crate-keeper/levels.ts';
import * as picture from '../../../packages/games/src/picture-logic/logic.ts';
import * as triple from '../../../packages/games/src/triple-tiles/logic.ts';

const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
});
test.afterEach(async ({ page }, info) => {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${info.project.name}-play-${info.title.split(':')[0].replaceAll(' ', '-')}.png` });
  expect(errors).toEqual([]);
});

async function open(page: Page, slug: string, press = false): Promise<FrameLocator> {
  await page.goto(`/games/${slug}/`);
  await page.locator('main button.btn-sun').click();
  const game = page.frameLocator('main iframe');
  await expect(game.locator('.gp-bar')).toBeVisible();
  // Keys only reach the game once its frame has the focus.
  await expect.poll(() => game.locator('body').evaluate(() => document.hasFocus())).toBe(true);
  if (press) await game.locator('.gp-cta').click();
  return game;
}
const stat = (game: FrameLocator, name: string) => game.locator('.gp-stats div', { has: game.getByText(name, { exact: true }) }).locator('dd');
const number = async (game: FrameLocator, name: string) => Number((await stat(game, name).textContent())!.replace(/\D/g, ''));

test('klondike: turning a card, undo and a reload keep the table', async ({ page }) => {
  let game = await open(page, 'klondike-solitaire');
  await expect(game.locator('.klondike .card')).toHaveCount(52);
  const stock = game.locator('.stock');
  await expect(stock).toHaveAttribute('aria-label', /24$/);
  await stock.click();
  await stock.click();
  await expect(stock).toHaveAttribute('aria-label', /22$/);
  await game.getByRole('button', { name: 'Undo' }).click();
  await expect(stock).toHaveAttribute('aria-label', /23$/);
  game = await open(page, 'klondike-solitaire');
  await expect(game.locator('.stock')).toHaveAttribute('aria-label', /23$/);
});

test('color pour: the first level can be solved', async ({ page }) => {
  const game = await open(page, 'color-pour');
  const tubes = game.locator('.tubes button');
  for (const [from, to] of pouring.solve(pouring.makeLevel(1))!) {
    await tubes.nth(from).click();
    await tubes.nth(to).click();
  }
  await game.getByRole('button', { name: 'Next' }).click();
  await expect(stat(game, 'Level')).toHaveText('2');
  await expect(stat(game, 'Best')).toHaveText('1');
});

test('picture logic: the clues lead to the finished grid', async ({ page }) => {
  const game = await open(page, 'picture-logic');
  const read = (selector: string) => game.locator(selector).evaluateAll((heads) => heads.map((head) => [...head.children].map((s) => Number(s.textContent))));
  const solution = picture.solve({ rows: await read('.nono .row'), columns: await read('.nono .col') })!;
  await game.locator('[data-i="0"]').click({ button: 'right' });
  await expect(game.locator('[data-i="0"]')).toHaveAttribute('aria-label', /×/);
  await game.locator('[data-i="0"]').click({ button: 'right' });
  for (const [i, full] of solution.entries()) if (full) await game.locator(`[data-i="${i}"]`).click();
  await expect(game.locator('.gp-overlay h2')).toHaveText('New best');
});

test('crate keeper: arrow keys solve the first yard and undo works', async ({ page }) => {
  const { level, position } = crates.parse(LEVELS[0]);
  type Path = { at: crates.Position; keys: string[] };
  const queue: Path[] = [{ at: position, keys: [] }];
  const seen = new Set<string>();
  let keys: string[] = [];
  for (const { at, keys: path } of queue) {
    if (crates.isSolved(level, at)) {
      keys = path;
      break;
    }
    for (const direction of ['up', 'down', 'left', 'right'] as const) {
      const next = crates.step(level, at, direction)?.position;
      if (!next || seen.has(JSON.stringify(next))) continue;
      seen.add(JSON.stringify(next));
      queue.push({ at: next, keys: [...path, `Arrow${direction[0].toUpperCase()}${direction.slice(1)}`] });
    }
  }
  const game = await open(page, 'crate-keeper');
  await page.keyboard.press(keys[0]);
  await game.getByRole('button', { name: 'Undo' }).click();
  for (const key of keys) {
    await page.keyboard.press(key);
    await page.waitForTimeout(130);
  }
  await game.getByRole('button', { name: 'Next' }).click();
  await expect(stat(game, 'Level')).toHaveText('2/24');
});

test('reversi: the computer answers a move', async ({ page }) => {
  const game = await open(page, 'reversi');
  await game.locator('.reversi button').nth(19).click();
  await expect(game.locator('.reversi [aria-label$="○"]')).not.toHaveCount(1);
  const discs = async () => game.locator('.reversi [aria-label$="○"], .reversi [aria-label$="●"]').count();
  await expect.poll(discs).toBe(6);
  await game.getByRole('button', { name: 'Undo' }).click();
  expect(await discs()).toBe(4);
});

test('four in a row: keys drop discs and the computer answers', async ({ page }) => {
  const game = await open(page, 'four-in-a-row');
  const discs = () => game.locator('.four button').evaluateAll((columns) => columns.map((c) => c.getAttribute('aria-label')!.replace(/[^●○]/g, '')).join(''));
  await page.keyboard.press('4');
  await expect.poll(async () => (await discs()).length).toBe(2);
  await game.locator('.four button').nth(0).click();
  await expect.poll(async () => (await discs()).length).toBe(4);
});

test('block fit: pieces can be placed by pressing and by dragging', async ({ page }) => {
  // Always deal squares: some random pieces cannot start in the corner.
  await page.addInitScript(() => { Math.random = () => 0.4; });
  const game = await open(page, 'block-fit');
  await game.locator('.hand button').nth(0).click();
  await game.locator('.blocks .grid > *').nth(0).click();
  const first = await number(game, 'Score');
  expect(first).toBeGreaterThan(0);
  const piece = (await game.locator('.hand button').nth(1).boundingBox())!;
  const board = (await game.locator('.blocks .grid').boundingBox())!;
  await page.mouse.move(piece.x + piece.width / 2, piece.y + piece.height / 2);
  await page.mouse.down();
  await page.mouse.move(board.x + board.width * 0.7, board.y + board.height * 0.7, { steps: 6 });
  await page.mouse.up();
  await expect.poll(() => number(game, 'Score')).toBeGreaterThan(first);
});

test('triple tiles: the first level can be cleared', async ({ page }) => {
  const game = await open(page, 'triple-tiles');
  for (const id of triple.makeLevel(1).order) await game.locator('.pile button').nth(id).click();
  await game.getByRole('button', { name: 'Next' }).click();
  await expect(stat(game, 'Level')).toHaveText('2');
});

test('bubble pop: shooting works with the mouse and the keyboard', async ({ page }) => {
  // The same bubbles every time, so the shots below always hit something.
  await page.addInitScript(() => {
    let seed = 7;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  });
  const game = await open(page, 'bubble-pop', true);
  const box = (await game.locator('canvas').boundingBox())!;
  for (let i = 0; i < 20 && !(await number(game, 'Score')); i++) {
    if (i % 3 === 2) await page.keyboard.press('Space');
    else await page.mouse.click(box.x + box.width * (0.15 + 0.7 * ((i * 0.37) % 1)), box.y + box.height * 0.35);
    await page.waitForTimeout(700);
  }
  expect(await number(game, 'Score')).toBeGreaterThan(0);
});

test('star patrol: the ship shoots by itself and can be paused', async ({ page }) => {
  const game = await open(page, 'star-patrol', true);
  await expect(async () => {
    await page.keyboard.down('ArrowLeft');
    await page.waitForTimeout(450);
    await page.keyboard.up('ArrowLeft');
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(450);
    await page.keyboard.up('ArrowRight');
    expect(await number(game, 'Score')).toBeGreaterThan(0);
  }).toPass({ timeout: 25_000 });
  await game.getByRole('button', { name: 'Pause' }).click();
  await expect(game.locator('.gp-overlay')).toBeVisible();
});

test('river road: tapping moves ahead and being idle ends the run', async ({ page }) => {
  const game = await open(page, 'river-road', true);
  await game.locator('canvas').click();
  await page.keyboard.press('ArrowUp');
  await expect(stat(game, 'Score')).toHaveText('2');
  await expect(game.locator('.gp-overlay')).toBeVisible({ timeout: 25_000 });
});

test('sky stack: dropping a floor scores until the tower is missed', async ({ page }) => {
  const game = await open(page, 'sky-stack', true);
  await page.waitForTimeout(430);
  await page.keyboard.press('Space');
  await expect(stat(game, 'Score')).toHaveText('1');
  for (let i = 0; i < 30 && !(await game.locator('.gp-overlay').isVisible()); i++) {
    await game.locator('canvas').click({ timeout: 1500 }).catch(() => {});
    await page.waitForTimeout(150);
  }
  await expect(game.locator('.gp-overlay')).toBeVisible();
});

test('highway dash: the car drives, steers and can brake', async ({ page }) => {
  const game = await open(page, 'highway-dash', true);
  await expect.poll(() => number(game, 'Score')).toBeGreaterThan(20);
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(300);
  await page.keyboard.up('ArrowRight');
  const fast = await number(game, 'Speed');
  await page.keyboard.down('Space');
  await expect.poll(() => number(game, 'Speed')).toBeLessThan(Math.min(fast, 75));
  await page.keyboard.up('Space');
});

test('crystal defense: towers cost gold and stop the first wave', async ({ page }) => {
  const game = await open(page, 'crystal-defense', true);
  const box = (await game.locator('canvas').boundingBox())!;
  const cell = (x: number, y: number) => page.mouse.click(box.x + (box.width * (x + 0.5)) / 12, box.y + (box.height * (y + 0.5)) / 8);
  await cell(4, 2);
  await expect(stat(game, 'Gold')).toHaveText('110');
  await cell(4, 1); // the path cannot be built on
  await expect(stat(game, 'Gold')).toHaveText('110');
  await cell(6, 2);
  await expect(stat(game, 'Gold')).toHaveText('60');
  await cell(4, 2);
  await expect(game.getByRole('button', { name: /^Sell/ })).toBeVisible();
  await game.getByRole('button', { name: 'Speed' }).click();
  await game.getByRole('button', { name: 'Next wave' }).click();
  await expect(stat(game, 'Wave')).toHaveText('1/20');
  await expect(game.getByRole('button', { name: 'Next wave' })).toBeEnabled({ timeout: 25_000 });
  await expect(stat(game, 'Lives')).toHaveText('15');
  expect(await number(game, 'Score')).toBeGreaterThan(50);
});

test('corner cafe: a day can be planned, played and is kept', async ({ page }) => {
  let game = await open(page, 'corner-cafe');
  await game.getByRole('button', { name: 'Cups to make +' }).click();
  await expect(game.locator('.cafe output').nth(1)).toHaveText('40');
  await game.getByRole('button', { name: 'Open the café' }).click();
  await expect(game.getByText('Cups sold')).toBeVisible();
  await expect(stat(game, 'Day')).toHaveText('2/14');
  game = await open(page, 'corner-cafe');
  await expect(stat(game, 'Day')).toHaveText('2/14');
  for (let day = 2; day <= 14; day++) {
    const next = game.getByRole('button', { name: 'Plan the next day' });
    if (await next.isVisible()) await next.click();
    while (await game.locator('.cafe .short').isVisible()) await game.getByRole('button', { name: 'Cups to make −' }).click();
    await game.getByRole('button', { name: 'Open the café' }).click();
  }
  await expect(game.locator('.gp-overlay')).toContainText('Cash');
});
