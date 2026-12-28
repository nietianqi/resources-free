import { formatTime, h, localized, type GameMain } from '@gp/game-sdk';
import { face, label } from './faces.ts';
import { alive, create, isFree, isTiles, pairOf, reshuffle, SIZE, take, type Level, type Tile } from './logic.ts';
import css from './style.css?inline';

const LEVELS: Level[] = ['easy', 'medium', 'hard'];
const PENALTY = 30;
const WORDS = {
  en: { left: 'Tiles', pairs: 'Pairs', shuffle: 'Shuffle', stuck: 'No pair is free' }, zh: { left: '剩余', pairs: '可消', shuffle: '洗牌', stuck: '没有可消的牌了' },
  ja: { left: '残り', pairs: '取れる組', shuffle: 'まぜる', stuck: '取れる組がありません' }, es: { left: 'Fichas', pairs: 'Parejas', shuffle: 'Mezclar', stuck: 'No queda ninguna pareja libre' }, pt: { left: 'Peças', pairs: 'Pares', shuffle: 'Embaralhar', stuck: 'Nenhum par está livre' },
};
interface Save { level: Level; tiles: Tile[]; seconds: number }

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const words = localized(client.locale, WORDS);
  const saved = client.save as Save | null;
  const kept = !!saved && LEVELS.includes(saved.level) && isTiles(saved.tiles, saved.level);
  let level: Level = kept ? saved.level : 'easy';
  let tiles: Tile[] = kept ? saved.tiles : create(level, Math.random);
  let seconds = kept ? Number(saved.seconds) || 0 : 0;
  let past: [number, number][] = [];
  let chosen: Tile | null = null;
  let over = false;
  let round = 0;
  let nodes: HTMLButtonElement[] = [];
  const board = h('div', { class: 'mahjong' });
  shell.stage.append(board);

  const layout = () => {
    const [columns, rows] = SIZE[level];
    // Tiles are 1 wide and 1.3 tall. Each layer sits a little higher and further left.
    const w = Math.min((shell.stage.clientWidth - 4) / (columns + 0.4), (shell.stage.clientHeight - 4) / (rows * 1.3 + 0.5), 76);
    board.style.cssText = `width:${w * (columns + 0.4)}px;height:${w * (rows * 1.3 + 0.5)}px;--w:${w}px`;
    tiles.forEach((tile, i) => {
      nodes[i].style.left = `${w * (tile.x / 2 + 0.3 - tile.z * 0.1)}px`;
      nodes[i].style.top = `${w * ((tile.y / 2) * 1.3 + 0.34 - tile.z * 0.1)}px`;
      nodes[i].style.zIndex = String(tile.z * 1000 + tile.y * 20 + tile.x);
    });
  };
  const showTime = () => {
    shell.stat('time', formatTime(seconds));
    const best = client.bests[level];
    shell.stat('best', best === undefined ? '–' : formatTime(best));
  };
  const render = () => {
    const rest = alive(tiles);
    const kinds = new Map<number, number>();
    tiles.forEach((tile, i) => {
      const open = !tile.gone && isFree(tile, rest);
      if (open) kinds.set(tile.kind, (kinds.get(tile.kind) ?? 0) + 1);
      nodes[i].className = `tile ${open ? 'open' : ''} ${tile === chosen ? 'chosen' : ''} ${tile.gone ? 'gone' : ''}`;
      nodes[i].disabled = !open;
      nodes[i].setAttribute('aria-pressed', String(tile === chosen));
    });
    shell.stat('left', rest.length, words.left);
    shell.stat('pairs', [...kinds.values()].reduce((sum, n) => sum + Math.floor(n / 2), 0), words.pairs);
    undo.disabled = !past.length || over;
    showTime();
  };
  const draw = () => {
    nodes = tiles.map((tile) => {
      const node = h('button', { type: 'button', 'aria-label': label(tile.kind), onclick: () => press(tile) });
      node.innerHTML = `<svg viewBox="0 0 60 78" aria-hidden="true">${face(tile.kind)}</svg>`;
      return node;
    });
    board.replaceChildren(...nodes);
    layout();
    render();
  };
  const persist = () => client.store(over ? null : { level, tiles, seconds });
  const mix = () => {
    if (over || alive(tiles).length < 2) return;
    reshuffle(tiles, level, Math.random);
    seconds += PENALTY;
    past = [];
    chosen = null;
    shell.hide();
    shell.sound('move');
    persist();
    draw();
  };
  const press = (tile: Tile) => {
    if (over || shell.blocked) return;
    if (!chosen || chosen === tile) {
      chosen = chosen ? null : tile;
      shell.sound('tap');
      return render();
    }
    const other = chosen;
    if (!take(tiles, other, tile)) {
      chosen = tile;
      shell.sound('tap');
      return render();
    }
    chosen = null;
    past.push([tiles.indexOf(other), tiles.indexOf(tile)]);
    shell.sound('score');
    if (!alive(tiles).length) finish();
    persist();
    render();
    if (!over && !pairOf(tiles)) {
      const current = round;
      setTimeout(() => {
        if (current === round && !over && !pairOf(tiles)) shell.show({ title: words.stuck, detail: `${words.shuffle}: +${PENALTY} s`, actions: [{ label: 'resume', run: mix }, { label: 'undo', run: () => (shell.hide(), back()) }] });
      }, 500);
    }
  };
  const back = () => {
    const pair = past.pop();
    if (!pair || over) return;
    for (const i of pair) tiles[i].gone = false;
    chosen = null;
    persist();
    render();
  };
  const finish = () => {
    over = true;
    const isBest = client.submitScore(seconds, level);
    client.over(true, level);
    shell.sound('win');
    const current = round;
    setTimeout(() => {
      if (current === round) shell.show({ title: t(isBest ? 'newBest' : 'win'), detail: `${t('time')}: ${formatTime(seconds)}`, actions: [{ label: 'again', run: start }] });
    }, 600);
  };
  const start = () => {
    round++;
    shell.hide();
    tiles = create(level, Math.random);
    seconds = 0;
    past = [];
    chosen = null;
    over = false;
    client.start();
    persist();
    draw();
  };
  shell.button('newGame', 'restart', start);
  const undo = shell.button('undo', 'undo', () => !shell.blocked && back());
  shell.tools.append(
    h('button', { type: 'button', class: 'gp-tool', onclick: () => {
      const pair = !over && !shell.blocked && pairOf(tiles);
      if (!pair) return;
      seconds += 10;
      showTime();
      for (const tile of pair) {
        const node = nodes[tiles.indexOf(tile)];
        node.classList.remove('shine');
        void node.offsetWidth;
        node.classList.add('shine');
      }
    } }, `${t('hint')} +10 s`),
    h('button', { type: 'button', class: 'gp-tool', onclick: () => !shell.blocked && mix() }, `${words.shuffle} +${PENALTY} s`),
  );
  shell.select('difficulty', LEVELS.map((value) => ({ value, text: t(value) })), level, (value) => {
    level = value as Level;
    start();
  });
  setInterval(() => {
    if (over || shell.blocked || document.hidden) return;
    seconds++;
    showTime();
    if (seconds % 10 === 0) persist();
  }, 1000);
  new ResizeObserver(layout).observe(shell.stage);
  client.start();
  draw();
};
export { css };
export default main;
