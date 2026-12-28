import { h, onDirection, type GameMain } from '@gp/game-sdk';
import { create, isSolved, press, push, type Puzzle } from './logic.ts';
import css from './style.css?inline';

const isPuzzle = (value: unknown): value is Puzzle & { moves: number } => {
  const p = value as (Puzzle & { moves: number }) | null;
  return !!p && [3, 4, 5].includes(p.size) && Number.isFinite(p.moves) && Array.isArray(p.tiles) &&
    [...p.tiles].sort((a, b) => a - b).every((v, i) => v === i) && p.tiles.length === p.size ** 2;
};

const main: GameMain = (shell) => {
  const { t, client } = shell;
  let moves = 0;
  let puzzle: Puzzle;
  let nodes: HTMLButtonElement[] = [];
  const board = h('div', { class: 'slide' });
  shell.stage.append(board);
  const mode = () => `${puzzle.size}x${puzzle.size}`;

  const render = () => {
    puzzle.tiles.forEach((value, i) => {
      if (!value) return;
      const node = nodes[value - 1];
      node.style.cssText = `--x:${i % puzzle.size};--y:${Math.floor(i / puzzle.size)}`;
      node.classList.toggle('home', value === i + 1);
    });
    shell.stat('moves', moves);
    shell.stat('best', client.bests[mode()] ?? '–');
  };
  const after = (moved: number) => {
    if (!moved) return;
    moves += moved;
    shell.sound('move');
    render();
    client.store({ ...puzzle, moves });
    if (!isSolved(puzzle)) return;
    const isBest = client.submitScore(moves, mode());
    client.over(true, mode());
    client.store(null);
    shell.sound('win');
    render();
    shell.show({ title: t(isBest ? 'newBest' : 'win'), detail: `${t('moves')}: ${moves}`, actions: [{ label: 'again', run: () => start(puzzle.size) }] });
  };
  const build = () => {
    board.style.setProperty('--n', String(puzzle.size));
    nodes = Array.from({ length: puzzle.size ** 2 - 1 }, (_, i) =>
      h('button', {
        type: 'button',
        onclick: () => {
          if (!shell.blocked) after(press(puzzle, puzzle.tiles.indexOf(i + 1)));
        },
      }, h('span', {}, String(i + 1))));
    board.replaceChildren(...nodes);
    render();
  };
  const start = (size: number) => {
    shell.hide();
    puzzle = create(size, Math.random);
    moves = 0;
    client.start();
    build();
  };

  onDirection(shell.stage, (direction) => {
    if (!shell.blocked) after(push(puzzle, direction));
  });
  shell.button('newGame', 'restart', () => start(puzzle.size));
  const saved = client.save;
  if (isPuzzle(saved)) {
    puzzle = { size: saved.size, tiles: saved.tiles };
    moves = saved.moves;
    client.start();
    build();
  } else start(4);
  shell.select('difficulty', [3, 4, 5].map((n) => ({ value: String(n), text: `${n} × ${n}` })), String(puzzle!.size), (value) => start(Number(value)));
};
export { css };
export default main;
