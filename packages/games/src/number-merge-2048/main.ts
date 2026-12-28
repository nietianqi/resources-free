import { h, onDirection, type Direction, type GameMain } from '@gp/game-sdk';
import { create, isBoard, isStuck, slide, spawn, SIZE, type Board, type Tile } from './logic.ts';
import css from './style.css?inline';

/** Background and text colour by power of two. Dark text on light tiles, light text on dark ones. */
const PALETTE = ['#e9e6f7', '#cfd8f5', '#a9d3f0', '#7fd1c7', '#9bd67a', '#e3d34f', '#ffbb3d', '#ff9153', '#f7657a', '#d64fa3', '#ffffff'];

const main: GameMain = (shell) => {
  const board = h('div', { class: 'merge', role: 'img' });
  for (let i = 0; i < SIZE * SIZE; i++) board.append(h('i', { style: `--x:${i % SIZE};--y:${Math.floor(i / SIZE)}` }));
  shell.stage.append(board);

  const nodes = new Map<number, HTMLElement>();
  const saved = shell.client.save;
  let state: Board = isBoard(saved) ? saved : create(Math.random);
  let previous: Board | null = null;

  const place = (tile: Tile, gone = false) => {
    let node = nodes.get(tile.id);
    if (!node) {
      node = h('b');
      nodes.set(tile.id, node);
      board.append(node);
    }
    const power = Math.log2(tile.value);
    const digits = String(tile.value).length;
    node.textContent = String(tile.value);
    node.className = gone ? 'gone' : tile.merged ? 'merged' : tile.fresh ? 'fresh' : '';
    node.style.cssText = `--x:${tile.col};--y:${tile.row};--f:${digits < 3 ? 0.44 : digits === 3 ? 0.36 : 0.28};background:${PALETTE[Math.min(power, 11) - 1]};color:#211e39`;
  };
  const render = (gone: Tile[] = []) => {
    const keep = new Set([...state.tiles, ...gone].map((t) => t.id));
    for (const [id, node] of nodes)
      if (!keep.has(id)) {
        node.remove();
        nodes.delete(id);
      }
    state.tiles.forEach((t) => place(t));
    gone.forEach((tile) => {
      place(tile, true);
      const node = nodes.get(tile.id)!;
      nodes.delete(tile.id);
      setTimeout(() => node.remove(), 120);
    });
    const rows = Array.from({ length: SIZE }, (_, r) =>
      Array.from({ length: SIZE }, (_, c) => state.tiles.find((t) => t.row === r && t.col === c)?.value ?? 0).join(' '));
    board.setAttribute('aria-label', rows.join(', '));
    shell.stat('score', state.score);
    shell.stat('best', Math.max(shell.client.bests.classic ?? 0, state.score));
    undo.disabled = previous === null;
  };
  const start = () => {
    if (state.score > 0) shell.client.submitScore(state.score);
    shell.hide();
    state = create(Math.random);
    previous = null;
    shell.client.start();
    shell.client.store(state);
    render();
  };
  const move = (direction: Direction) => {
    if (shell.blocked) return;
    const result = slide(state, direction);
    if (!result) return;
    previous = state;
    const gained = result.board.score - state.score;
    state = spawn(result.board, Math.random);
    shell.sound(gained ? 'score' : 'move');
    render(result.gone);
    shell.client.store(state);
    if (!state.won && state.tiles.some((t) => t.value >= 2048)) {
      state.won = true;
      shell.client.store(state);
      shell.client.submitScore(state.score);
      shell.client.over(true);
      shell.sound('win');
      shell.show({ title: '2048', detail: shell.t('win'), actions: [{ label: 'keepGoing', run: () => {} }, { label: 'newGame', run: start }] });
    } else if (isStuck(state)) {
      const isBest = shell.client.submitScore(state.score);
      shell.client.over(false);
      shell.client.store(null);
      shell.sound('lose');
      shell.show({ title: shell.t(isBest ? 'newBest' : 'lose'), detail: `${shell.t('score')}: ${state.score}`, actions: [{ label: 'again', run: start }] });
    }
  };

  shell.button('newGame', 'restart', start);
  const undo = shell.button('undo', 'undo', () => {
    if (!previous || shell.blocked) return;
    state = previous;
    previous = null;
    shell.client.store(state);
    render();
  });
  onDirection(shell.stage, move);
  shell.client.start();
  render();
};
export { css };
export default main;
