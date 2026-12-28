import { h, type GameMain } from '@gp/game-sdk';
import { adjacent, create, findMove, goalFor, MOVES, points, refill, runs, SIZE, swapped, type Grid } from './logic.ts';
import css from './style.css?inline';

/** Each kind has its own silhouette, so the board does not rely on colour alone. */
const SHAPES = [
  '<circle cx="20" cy="20" r="13" fill="#ff5f6d"/><circle cx="16" cy="15" r="4" fill="#ffb3ba"/>',
  '<rect x="8" y="8" width="24" height="24" rx="5" fill="#ffc933"/><rect x="12" y="12" width="9" height="5" rx="2.5" fill="#fff0b8"/>',
  '<path d="M20 5 35 20 20 35 5 20z" fill="#3fc6f0" stroke="#3fc6f0" stroke-width="2" stroke-linejoin="round"/><path d="M20 10 12 18h16z" fill="#bff0ff"/>',
  '<path d="M20 7 34 31H6z" fill="#5fd17a" stroke="#5fd17a" stroke-width="4" stroke-linejoin="round"/><path d="m20 13-6 10h6z" fill="#c4f5ce"/>',
  '<path d="m20 5 4.6 9.6 10.4 1.5-7.5 7.4 1.8 10.5L20 29l-9.3 5 1.8-10.5L5 16.1l10.4-1.5z" fill="#ff9a3d"/><path d="m20 11-3 6-5 1z" fill="#ffdcb8"/>',
  '<path d="M13 7h14l8 13-8 13H13L5 20z" fill="#c07bf2"/><path d="M15 11h9l-3 5h-9z" fill="#ecd3ff"/>',
];
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const main: GameMain = (shell) => {
  const { t, client } = shell;
  let grid: Grid = [];
  let level = 1;
  let score = 0;
  let levelScore = 0;
  let moves = MOVES;
  let picked = -1;
  let busy = false;
  let round = 0;
  let hintTimer = 0;
  const nodes = new Map<number, HTMLButtonElement>();
  const board = h('div', { class: 'gems' });
  shell.stage.append(board);

  const showStats = () => {
    shell.stat('level', level);
    shell.stat('moves', moves);
    shell.stat('goal', `${levelScore}/${goalFor(level)}`);
    shell.stat('best', client.bests.classic ?? 0);
  };
  const render = () => {
    const keep = new Set(grid.map((g) => g?.id));
    for (const [id, node] of nodes)
      if (!keep.has(id)) {
        node.remove();
        nodes.delete(id);
      }
    const fresh: [HTMLElement, number][] = [];
    grid.forEach((g, i) => {
      if (!g) return;
      const y = Math.floor(i / SIZE);
      let node = nodes.get(g.id);
      if (!node) {
        node = h('button', { type: 'button', tabindex: -1 });
        node.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true">${SHAPES[g.kind]}</svg>`;
        node.style.setProperty('--y', String(y - SIZE));
        nodes.set(g.id, node);
        board.append(node);
        fresh.push([node, y]);
      } else node.style.setProperty('--y', String(y));
      node.style.setProperty('--x', String(i % SIZE));
      node.dataset.cell = String(i);
      node.classList.toggle('on', i === picked);
      node.tabIndex = i === Math.max(0, picked) ? 0 : -1;
      node.setAttribute('aria-label', `${y + 1}-${(i % SIZE) + 1}: ${g.kind + 1}`);
    });
    if (fresh.length) {
      void board.offsetHeight; // commit the start position before the drop
      for (const [node, y] of fresh) node.style.setProperty('--y', String(y));
    }
  };
  const scheduleHint = () => {
    clearTimeout(hintTimer);
    hintTimer = window.setTimeout(() => {
      const move = findMove(grid);
      if (move && !busy && !shell.blocked)
        for (const cell of move) {
          const node = nodes.get(grid[cell]!.id)!;
          node.classList.add('hint');
          node.addEventListener('animationend', () => node.classList.remove('hint'), { once: true });
        }
    }, 8000);
  };
  const swap = async (a: number, b: number) => {
    if (busy || shell.blocked || !adjacent(a, b)) return;
    const current = round;
    busy = true;
    picked = -1;
    const before = grid;
    grid = swapped(grid, a, b);
    render();
    await wait(200);
    if (current !== round) return;
    if (!runs(grid).length) {
      grid = before;
      shell.sound('bad');
      render();
      busy = false;
      return;
    }
    moves--;
    for (let chain = 1; ; chain++) {
      const matches = runs(grid);
      if (!matches.length) break;
      const gained = points(matches, chain);
      score += gained;
      levelScore += gained;
      shell.sound(chain > 1 ? 'bonus' : 'score');
      showStats();
      const cells = new Set(matches.flat());
      for (const cell of cells) nodes.get(grid[cell]!.id)!.classList.add('gone');
      await wait(160);
      if (current !== round) return;
      grid = refill(grid.map((g, i) => (cells.has(i) ? null : g)), Math.random);
      render();
      await wait(230);
      if (current !== round) return;
    }
    if (!findMove(grid)) {
      grid = create(Math.random);
      render();
    }
    busy = false;
    scheduleHint();
    if (levelScore >= goalFor(level)) {
      client.submitScore(score);
      client.over(true);
      shell.sound('win');
      showStats();
      shell.show({
        title: `${t('level')} ${level}`,
        detail: `${t('score')}: ${score}`,
        actions: [{
          label: 'next',
          run: async () => {
            await client.requestAd('interstitial');
            if (current !== round) return;
            level++;
            levelScore = 0;
            moves = MOVES;
            showStats();
          },
        }],
      });
    } else if (moves <= 0) {
      const isBest = client.submitScore(score);
      client.over(false);
      shell.sound('lose');
      showStats();
      shell.show({ title: t(isBest ? 'newBest' : 'lose'), detail: `${t('score')}: ${score}`, actions: [{ label: 'again', run: start }] });
    }
  };
  const pick = (cell: number) => {
    if (busy || shell.blocked) return;
    if (picked >= 0 && adjacent(picked, cell)) return void swap(picked, cell);
    picked = picked === cell ? -1 : cell;
    shell.sound('tap');
    render();
  };
  const start = () => {
    round++;
    shell.hide();
    grid = create(Math.random);
    level = 1;
    score = levelScore = 0;
    moves = MOVES;
    picked = -1;
    busy = false;
    client.start();
    render();
    showStats();
    scheduleHint();
  };

  const cellOf = (event: Event) => {
    const cell = (event.target as HTMLElement).closest<HTMLElement>('[data-cell]')?.dataset.cell;
    return cell === undefined ? -1 : Number(cell);
  };
  const neighbour = (cell: number, dx: number, dy: number) => {
    const x = (cell % SIZE) + dx;
    const y = Math.floor(cell / SIZE) + dy;
    return x < 0 || y < 0 || x >= SIZE || y >= SIZE ? -1 : y * SIZE + x;
  };
  let drag: { cell: number; x: number; y: number } | null = null;
  let dragged = false;
  board.addEventListener('pointerdown', (event) => {
    dragged = false;
    const cell = cellOf(event);
    drag = cell < 0 ? null : { cell, x: event.clientX, y: event.clientY };
  });
  window.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < board.clientWidth / 22) return;
    const target = Math.abs(dx) > Math.abs(dy) ? neighbour(drag.cell, Math.sign(dx), 0) : neighbour(drag.cell, 0, Math.sign(dy));
    if (target >= 0) void swap(drag.cell, target);
    drag = null;
    dragged = true;
  });
  window.addEventListener('pointerup', () => (drag = null));
  window.addEventListener('pointercancel', () => (drag = null));
  board.addEventListener('click', (event) => {
    const cell = cellOf(event);
    if (cell >= 0 && !dragged) pick(cell);
    dragged = false;
  });
  board.addEventListener('keydown', (event) => {
    const cell = cellOf(event);
    const step = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[event.key];
    if (cell < 0 || !step) return;
    event.preventDefault();
    const target = neighbour(cell, step[0], step[1]);
    const gem = grid[target];
    if (!gem) return;
    if (picked === cell) void swap(cell, target);
    else nodes.get(gem.id)?.focus();
  });
  shell.button('newGame', 'restart', start);
  start();
};
export { css };
export default main;
