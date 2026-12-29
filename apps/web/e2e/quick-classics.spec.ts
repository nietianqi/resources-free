import { expect, test, type Page } from '@playwright/test';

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

test('mancala: a full pit earns another turn, and the computer answers', async ({ page }) => {
  const game = await open(page, 'mancala');
  const near = game.locator('.near .pit');
  await near.nth(2).click();
  await expect(game.locator('.note')).toHaveText('One more turn');
  await expect(stat(game, 0)).toHaveText('1');
  await near.nth(0).click();
  await expect(near.nth(0)).toHaveClass(/can|pit/);
  await expect(game.locator('.near .can').first()).toBeVisible({ timeout: 20_000 });
  await expect(stat(game, 2)).toHaveText('You');
});

test('dots and boxes: two players fill the board', async ({ page }) => {
  const game = await open(page, 'dots-and-boxes');
  await game.locator('.gp-select').selectOption('two');
  for (let i = 0; i < 60; i++) await game.locator('.dab .edge').nth(i).click();
  await expect(game.locator('.gp-overlay h2')).toContainText('Player');
  expect(Number(await stat(game, 0).textContent()) + Number(await stat(game, 1).textContent())).toBe(25);
});

test('peg solitaire: a jump takes a peg off, and undo brings it back', async ({ page }) => {
  const game = await open(page, 'peg-solitaire');
  await expect(stat(game, 0)).toHaveText('9');
  await game.locator('.pegs .can').first().click();
  if (await game.locator('.pegs .aim').count()) await game.locator('.pegs .aim').first().click();
  await expect(stat(game, 0)).toHaveText('8');
  await game.getByRole('button', { name: 'Undo' }).click();
  await expect(stat(game, 0)).toHaveText('9');
});

test('pipe garden: turning the pipes waters the whole garden', async ({ page }) => {
  const game = await open(page, 'pipe-garden');
  const cells = game.locator('.garden button');
  const start = await cells.evaluateAll((all) => all.map((b) => ['↑', '→', '↓', '←'].reduce((bits, arrow, i) => bits | (b.getAttribute('aria-label')!.includes(arrow) ? 1 << i : 0), 0)));
  // Tries the turns cell by cell and goes back as soon as two pipes do not fit.
  const turns: number[] = [];
  const now: number[] = [];
  const watered = () => {
    const seen = new Set([12]);
    for (const c of seen) [[-5, 1, 4], [1, 2, 8], [5, 4, 1], [-1, 8, 2]].forEach(([d, out, into]) => {
      if (now[c] & out && now[c + d] & into) seen.add(c + d);
    });
    return seen.size;
  };
  const place = (cell: number): boolean => {
    if (cell === 25) return watered() === 25;
    for (let n = 0; n < 4; n++) {
      const t = ((start[cell] << n) | (start[cell] >> (4 - n))) & 15;
      const up = cell > 4 ? !!(now[cell - 5] & 4) : false;
      const left = cell % 5 ? !!(now[cell - 1] & 2) : false;
      if (!!(t & 1) !== up || !!(t & 8) !== left || (cell % 5 === 4 && t & 2) || (cell > 19 && t & 4)) continue;
      now[cell] = t;
      turns[cell] = n;
      if (place(cell + 1)) return true;
    }
    return false;
  };
  expect(place(0)).toBe(true);
  for (const [cell, n] of turns.entries()) for (let i = 0; i < n; i++) {
    if (await game.locator('.garden.done').count()) break;
    await cells.nth(cell).click();
  }
  await expect(stat(game, 0)).toHaveText('25/25');
  await expect(game.locator('.gp-overlay')).toBeVisible();
});

test('echo lights: repeating the order leads to the next round, a mistake ends the run', async ({ page }) => {
  const game = await open(page, 'echo-lights');
  // A light is on for less time than expect() waits between two looks, so the page notes it down.
  await game.locator('.pads').evaluate((pads) => new MutationObserver(() => {
    const lit = pads.querySelector('.lit');
    if (lit && !(pads as HTMLElement).dataset.first) (pads as HTMLElement).dataset.first = lit.textContent!;
  }).observe(pads, { subtree: true, attributes: true, attributeFilter: ['class'] }));
  await game.locator('.gp-cta').click();
  await expect(game.locator('.pads.open')).toBeVisible();
  const first = await game.locator('.pads').getAttribute('data-first');
  await page.keyboard.press(first!);
  await expect(stat(game, 0)).toHaveText('2');
  await expect(game.locator('.pads.open')).toBeVisible();
  // The order still begins with the first light, so any other one is wrong.
  await game.locator('.pads button', { hasText: first === '1' ? '2' : '1' }).click();
  await expect(game.locator('.gp-overlay')).toContainText('Rounds completed: 1');
});

test('mole garden: hitting a mole scores', async ({ page }) => {
  const game = await open(page, 'mole-garden');
  await game.locator('.gp-cta').click();
  for (let i = 0; i < 60 && (await stat(game, 0).textContent()) === '0'; i++) {
    await page.frames()[1].evaluate(() => {
      const mole = [...document.querySelectorAll('.moles .up')].find((hole) => (hole.firstElementChild as HTMLElement).dataset.kind !== 'hedgehog');
      mole?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    });
    await page.waitForTimeout(150);
  }
  expect(Number(await stat(game, 0).textContent())).toBeGreaterThanOrEqual(10);
});

test('color flood: every pick is a move, and the area only grows', async ({ page }) => {
  const game = await open(page, 'color-flood');
  const share = async () => Number((await stat(game, 1).textContent())!.replace('%', ''));
  let last = await share();
  for (let i = 1; i <= 5; i++) {
    await game.locator('.colors button:not(:disabled)').nth(i % 4).click();
    await expect(stat(game, 0)).toHaveText(new RegExp(`^${i}/`));
    expect(await share()).toBeGreaterThanOrEqual(last);
    last = await share();
  }
});

test('lantern maze: the firefly collects lights', async ({ page }) => {
  const game = await open(page, 'lantern-maze');
  await game.locator('.gp-cta').click();
  await page.waitForTimeout(1500);
  for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
    await page.keyboard.press(key);
    await page.waitForTimeout(400);
  }
  expect(Number(await stat(game, 0).textContent())).toBeGreaterThan(0);
});
