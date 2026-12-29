import { expect, test, type FrameLocator, type Page } from '@playwright/test';

async function open(page: Page, slug: string, start = false): Promise<FrameLocator> {
  await page.goto(`/games/${slug}/`);
  await page.locator('main button.btn-sun').click();
  const game = page.frameLocator('main iframe');
  await expect(game.locator('.gp-bar')).toBeVisible();
  // Keys only reach the game once its frame has the focus.
  await expect.poll(() => game.locator('body').evaluate(() => document.hasFocus())).toBe(true);
  if (start) await game.locator('.gp-cta').click();
  return game;
}
const stat = (game: FrameLocator, name: string) => game.locator('.gp-stats div', { has: game.getByText(name, { exact: true }) }).locator('dd');

test('checkers: the computer answers a move and undo takes both back', async ({ page }) => {
  const game = await open(page, 'checkers');
  await expect(game.locator('.checkers .can')).toHaveCount(4);
  await game.locator('.checkers .can').first().click();
  await game.locator('.checkers .next').first().click();
  await expect(game.locator('.checkers .theirs.trail')).toHaveCount(1);
  await game.getByRole('button', { name: 'Undo' }).click();
  await expect(game.locator('.checkers .trail')).toHaveCount(0);
  await expect(game.locator('.checkers .can')).toHaveCount(4);
});

test('spider solitaire: a new row lands on every column, and a reload keeps the table', async ({ page }) => {
  const game = await open(page, 'spider-solitaire');
  await expect(game.locator('.spider .card:not([hidden])')).toHaveCount(54);
  await game.locator('.spider .stock').click();
  await expect(game.locator('.spider .card:not([hidden])')).toHaveCount(64);
  await expect(stat(game, 'Moves')).toHaveText('1');
  const again = await open(page, 'spider-solitaire');
  await expect(again.locator('.spider .card:not([hidden])')).toHaveCount(64);
});

test('mahjong solitaire: the hint names a pair that can be taken', async ({ page }) => {
  const game = await open(page, 'mahjong-solitaire');
  await game.getByRole('button', { name: /^Hint/ }).click();
  const pair = game.locator('.tile.shine');
  await expect(pair).toHaveCount(2);
  const names = await pair.evaluateAll((nodes) => nodes.map((n) => n.getAttribute('aria-label')));
  expect(names[0]).toBe(names[1]);
  const at = await game.locator('.tile').evaluateAll((nodes) => nodes.flatMap((n, i) => (n.classList.contains('shine') ? [i] : [])));
  for (const i of at) await game.locator('.tile').nth(i).click();
  await expect(stat(game, 'Tiles')).toHaveText('66');
});

test('pocket farm: a seed grows, is harvested and sold', async ({ page }) => {
  const game = await open(page, 'pocket-farm', true);
  await game.locator('.field').first().click();
  await expect(stat(game, 'Coins')).toHaveText('18');
  await expect(game.locator('.field.ripe')).toHaveCount(1, { timeout: 20_000 });
  await game.locator('.field').first().click();
  await game.locator('.sell').first().click();
  await expect(stat(game, 'Coins')).toHaveText('23');
});

test('pocket farm: one stroke sows every field it crosses', async ({ page }) => {
  const game = await open(page, 'pocket-farm', true);
  const [from, to] = [await game.locator('.field').nth(0).boundingBox(), await game.locator('.field').nth(3).boundingBox()];
  const middle = (box: typeof from) => [box!.x + box!.width / 2, box!.y + box!.height / 2] as const;
  await page.mouse.move(...middle(from));
  await page.mouse.down();
  await page.mouse.move(...middle(to), { steps: 24 });
  await page.mouse.up();
  await expect(game.locator('.field.young')).toHaveCount(4);
});

test('honey hive: helpers are bought with honey and are still there after a reload', async ({ page }) => {
  const game = await open(page, 'honey-hive');
  for (let i = 0; i < 16; i++) await game.locator('.hive').click();
  await game.locator('.maker').first().click();
  await expect(game.locator('.maker b').first()).toHaveText('1');
  const again = await open(page, 'honey-hive');
  await expect(again.locator('.maker b').first()).toHaveText('1');
});

test('cannon merge: buying costs gold, and dragging joins two equal cannons', async ({ page }) => {
  const game = await open(page, 'cannon-merge', true);
  const buy = game.getByRole('button', { name: /^Buy cannon/ });
  await buy.click();
  await buy.click();
  await expect(buy).toHaveText('Buy cannon 26');
  const box = (await game.locator('.gp-stage canvas').boundingBox())!;
  const at = (column: number) => [box.x + ((72 + (column + 0.5) * 74) / 440) * box.width, box.y + (121 / 390) * box.height] as const;
  await page.mouse.move(...at(0));
  await page.mouse.down();
  await page.mouse.move(...at(1), { steps: 6 });
  await page.mouse.up();

  await expect(stat(game, 'Gold')).toHaveText('17');
});

test('burger counter: a wrong burger does not count as served', async ({ page }) => {
  const game = await open(page, 'burger-counter', true);
  await page.waitForTimeout(700);
  for (const key of ['3', '3', '3', '3', 'Space']) await page.keyboard.press(key);
  await expect(stat(game, 'Served')).toHaveText('0');
  await expect(stat(game, 'Lives')).toHaveText('♥♥♥');
});

for (const slug of ['coast-road', 'bumpy-hills']) {
  test(`${slug}: the car moves and the score rises`, async ({ page }) => {
    const game = await open(page, slug, true);
    await page.keyboard.down('ArrowRight');
    await expect.poll(async () => Number((await stat(game, 'Score').textContent())!.replace(/\D/g, '')), { timeout: 20_000 }).toBeGreaterThan(5);
    await page.keyboard.up('ArrowRight');
  });
}
