import { h, type GameMain } from '@gp/game-sdk';
import { addToTray, COLUMNS, isFree, makeLevel, ROWS, TRAY, type Tile } from './logic.ts';
import css from './style.css?inline';

const icon = (body: string) => `<svg viewBox="0 0 40 40" aria-hidden="true">${body}</svg>`;
const PICTURES: [string, string][] = [
  ['apple', '<path d="M20 12c-9-5-15 2-13 11 2 8 7 12 13 9 6 3 11-1 13-9 2-9-4-16-13-11z" fill="#e5484d"/><path d="M20 12c0-4 2-7 6-8" stroke="#6b4423" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M22 8c4-3 8-2 9 0-3 3-7 3-9 0z" fill="#3fa65a"/>'],
  ['leaf', '<path d="M6 34C4 14 18 5 35 6c1 17-8 31-29 28z" fill="#3fa65a"/><path d="M6 35 27 14" stroke="#1f7038" stroke-width="3" stroke-linecap="round"/>'],
  ['sun', '<path d="M20 2v36M2 20h36M7 7l26 26M33 7 7 33" stroke="#f5a623" stroke-width="4" stroke-linecap="round"/><circle cx="20" cy="20" r="10" fill="#ffc933"/>'],
  ['drop', '<path d="M20 3c8 11 12 16 12 22a12 12 0 0 1-24 0c0-6 4-11 12-22z" fill="#3b8ff0"/><path d="M14 26c0 4 3 7 6 7" stroke="#cfe6ff" stroke-width="3" fill="none" stroke-linecap="round"/>'],
  ['mushroom', '<path d="M14 20h12l2 15H12z" fill="#f2dfc4"/><path d="M3 22C4 9 12 4 20 4s16 5 17 18z" fill="#d8453e"/><circle cx="13" cy="14" r="3" fill="#fff"/><circle cx="24" cy="11" r="3.5" fill="#fff"/><circle cx="30" cy="18" r="2.4" fill="#fff"/>'],
  ['fish', '<path d="M4 20c7-12 19-12 25 0-6 12-18 12-25 0z" fill="#ff8a3d"/><path d="m26 20 11-9v18z" fill="#e56a1c"/><circle cx="12" cy="17" r="2.4" fill="#2b2118"/>'],
  ['flower', '<g fill="#d868c0"><circle cx="20" cy="9" r="7"/><circle cx="31" cy="17" r="7"/><circle cx="27" cy="30" r="7"/><circle cx="13" cy="30" r="7"/><circle cx="9" cy="17" r="7"/></g><circle cx="20" cy="21" r="6" fill="#ffd76a"/>'],
  ['moon', '<path d="M27 4a17 17 0 1 0 9 25A15 15 0 0 1 27 4z" fill="#6a5acd"/><circle cx="16" cy="23" r="2.5" fill="#9a8ff0"/><circle cx="20" cy="31" r="2" fill="#9a8ff0"/>'],
  ['key', '<circle cx="12" cy="20" r="7" fill="none" stroke="#b9860b" stroke-width="5"/><path d="M19 20h18v7M30 20v6" stroke="#b9860b" stroke-width="5" fill="none"/>'],
  ['shell', '<path d="M20 35 4 17C5 8 12 4 20 4s15 4 16 13z" fill="#f29ca3"/><path d="M20 34V5M20 34 11 7M20 34 29 7M20 34 5 16M20 34l15-18" stroke="#c4626d" stroke-width="2"/>'],
  ['cup', '<path d="M6 11h22v14c0 6-4 9-11 9S6 31 6 25z" fill="#1fa3a3"/><path d="M28 15c10-2 10 12 0 12" stroke="#1fa3a3" stroke-width="4" fill="none"/><path d="M13 7c0-3 3-2 3-5M20 7c0-3 3-2 3-5" stroke="#8aa" stroke-width="2.4" fill="none"/>'],
  ['gem', '<path d="M10 6h20l7 10-17 20L3 16z" fill="#33b5e5"/><path d="M3 16h34M10 6l5 10 5 20 5-20 5-10" stroke="#e4f7ff" stroke-width="2" fill="none"/>'],
];

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const saved = client.save as { level?: number; taken?: unknown } | null;
  let level = Math.min(9999, Math.max(1, Math.floor(Number(saved?.level) || (client.bests.classic ?? 0) + 1)));
  let all: Tile[] = [];
  let taken: number[] = [];
  let over = false;
  let round = 0;
  let nodes: HTMLButtonElement[] = [];
  const pile = h('div', { class: 'pile' });
  const tray = h('div', { class: 'tray' });
  shell.stage.append(h('div', { class: 'triple' }, pile, tray));
  const face = (kind: number) => {
    const node = h('span', { class: 'face' });
    node.innerHTML = icon(PICTURES[kind][1]);
    return node;
  };
  /** The tray follows from the order in which tiles were taken. */
  const trayNow = () => taken.reduce<number[]>((list, id) => addToTray(list, all[id].kind).tray, []);

  const render = () => {
    const board = all.filter((tile) => !taken.includes(tile.id));
    all.forEach((tile) => {
      const node = nodes[tile.id];
      const gone = taken.includes(tile.id);
      const free = !gone && isFree(tile, board);
      node.className = gone ? 'gone' : free ? 'free' : 'under';
      node.disabled = !free;
    });
    const held = trayNow();
    tray.replaceChildren(...Array.from({ length: TRAY }, (_, i) => h('div', { class: 'place' }, ...(held[i] === undefined ? [] : [face(held[i])]))));
    tray.classList.toggle('tight', held.length >= TRAY - 2);
    shell.stat('level', level);
    shell.stat('best', client.bests.classic ?? '–');
    undo.disabled = over || !taken.length;
  };
  const take = (tile: Tile) => {
    if (over || shell.blocked) return;
    const { tray: held, matched } = addToTray(trayNow(), tile.kind);
    taken.push(tile.id);
    shell.sound(matched ? 'score' : 'tap');
    if (taken.length === all.length) finish(true);
    else if (held.length >= TRAY) finish(false);
    else client.store({ level, taken });
    render();
  };
  const finish = (won: boolean) => {
    over = true;
    if (won) client.submitScore(level);
    client.over(won);
    client.store({ level: won ? level + 1 : level });
    shell.sound(won ? 'win' : 'lose');
    const current = round;
    setTimeout(() => {
      if (current !== round) return;
      shell.show({ title: won ? `${t('level')} ${level}` : t('lose'), detail: won ? t('win') : undefined, actions: [won ? { label: 'next', run: () => load(level + 1) } : { label: 'again', run: () => load(level) }] });
    }, 500);
  };
  const load = (next: number, replay: unknown = null) => {
    round++;
    level = next;
    all = makeLevel(level).tiles;
    taken = [];
    over = false;
    if (Array.isArray(replay)) {
      for (const id of replay) {
        const board = all.filter((tile) => !taken.includes(tile.id));
        const tile = board.find((b) => b.id === id);
        if (!tile || !isFree(tile, board) || trayNow().length >= TRAY - 1) break;
        taken.push(tile.id);
      }
    }
    nodes = all.map((tile) => h('button', {
      type: 'button', 'aria-label': PICTURES[tile.kind][0], onclick: () => take(tile),
      style: `left:calc(var(--k) * ${tile.x / 2});top:calc(var(--k) * ${tile.y / 2} - ${tile.z * 3}px);z-index:${tile.z + 1}`,
    }, face(tile.kind)));
    pile.replaceChildren(...nodes);
    client.start();
    client.store({ level, taken });
    render();
  };
  pile.style.cssText = `--w:${COLUMNS / 2};--h:${ROWS / 2}`;
  shell.button('restart', 'restart', () => {
    if (!shell.blocked) load(level);
  });
  const undo = shell.button('undo', 'undo', () => {
    if (over || !taken.length || shell.blocked) return;
    taken.pop();
    client.store({ level, taken });
    render();
  });
  load(level, saved?.taken);
};
export { css };
export default main;
