import { h, onDirection, type Direction, type GameMain } from '@gp/game-sdk';
import { delta, isSolved, parse, route, step, type Level, type Position } from './logic.ts';
import { LEVELS } from './levels.ts';
import css from './style.css?inline';

const CRATE = '<svg viewBox="0 0 40 40"><rect x="3" y="3" width="34" height="34" rx="4" fill="#d58b3d"/><path d="M3 12h34M3 28h34M8 28 32 12" stroke="#8a5220" stroke-width="3"/><rect x="3" y="3" width="34" height="34" rx="4" fill="none" stroke="#8a5220" stroke-width="3"/></svg>';
const KEEPER = '<svg viewBox="0 0 40 40"><path d="M8 38c0-10 5-14 12-14s12 4 12 14z" fill="#2f6fd6"/><circle cx="20" cy="16" r="9" fill="#ffd9b0"/><path d="M10 14a10 10 0 0 1 20 0z" fill="#ffc933"/><path d="M8 13h24v3H8z" fill="#e0a71c"/><circle cx="17" cy="18" r="1.4" fill="#23303a"/><circle cx="23" cy="18" r="1.4" fill="#23303a"/></svg>';

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const saved = client.save as { level?: number; path?: string } | null;
  let number = Math.min(LEVELS.length, Math.max(1, Math.floor(Number(saved?.level) || (client.bests.classic ?? 0) + 1)));
  let level: Level;
  let position: Position;
  let past: Position[] = [];
  let path = '';
  let done = false;
  let round = 0;
  const board = h('div', { class: 'yard' });
  const floor = h('div', { class: 'floor' });
  const keeper = h('div', { class: 'mover' });
  keeper.innerHTML = KEEPER;
  let crates: HTMLElement[] = [];
  shell.stage.append(board);

  const put = (node: HTMLElement, cell: number) => (node.style.transform = `translate(${(cell % level.width) * 100}%, ${Math.floor(cell / level.width) * 100}%)`);
  const render = () => {
    put(keeper, position.keeper);
    position.crates.forEach((cell, i) => {
      put(crates[i], cell);
      crates[i].classList.toggle('home', level.goals.includes(cell));
    });
    shell.stat('level', `${number}/${LEVELS.length}`);
    shell.stat('moves', path.length);
    undo.disabled = !past.length || done;
  };
  const persist = () => client.store({ level: number, path });
  const go = (direction: Direction): boolean => {
    if (done || shell.blocked) return false;
    const result = step(level, position, direction);
    if (!result) return false;
    past.push(position);
    path += direction[0];
    position = result.position;
    const home = result.pushed && level.goals.includes(position.keeper + delta(level, direction));
    shell.sound(home ? 'score' : result.pushed ? 'move' : 'tap');
    if (isSolved(level, position)) finish();
    else persist();
    render();
    return true;
  };
  const finish = () => {
    done = true;
    client.submitScore(number);
    client.over(true);
    const last = number === LEVELS.length;
    client.store({ level: last ? 1 : number + 1 });
    shell.sound('win');
    const current = round;
    setTimeout(() => {
      if (current !== round) return;
      shell.show({ title: `${t('level')} ${number}`, detail: `${t('win')} · ${t('moves')}: ${path.length}`, actions: [last ? { label: 'again', run: () => load(1) } : { label: 'next', run: () => load(number + 1) }] });
    }, 450);
  };
  const load = (next: number, replay = '') => {
    round++;
    number = next;
    ({ level, position } = parse(LEVELS[number - 1]));
    past = [];
    path = '';
    done = false;
    for (const letter of replay) {
      const result = step(level, position, ({ u: 'up', d: 'down', l: 'left', r: 'right' } as Record<string, Direction>)[letter] ?? 'up');
      if (!result) break;
      past.push(position);
      position = result.position;
      path += letter;
    }
    const height = level.walls.length / level.width;
    board.style.cssText = `--w:${level.width};--h:${height}`;
    floor.replaceChildren(...level.walls.map((wall, i) =>
      h('div', { class: wall ? (hidden(i) ? '' : 'wall') : level.goals.includes(i) ? 'goal' : 'free', 'data-i': i })));
    crates = position.crates.map(() => {
      const node = h('div', { class: 'mover' });
      node.innerHTML = CRATE;
      return node;
    });
    board.replaceChildren(floor, ...crates, keeper);
    client.start();
    picker.value = String(number);
    persist();
    render();
  };
  /** Walls that touch no floor are left out, so the yard has an outline instead of a big block. */
  const hidden = (i: number) => ![-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => {
    const x = (i % level.width) + dx;
    return x >= 0 && x < level.width && level.walls[i + dy * level.width + dx] === false;
  }));

  onDirection(shell.stage, go);
  // Pressing a free cell walks there. Pressing a neighbouring crate pushes it.
  floor.addEventListener('click', (event) => {
    const target = Number((event.target as HTMLElement).dataset.i ?? -1);
    if (target < 0 || level.walls[target] || done || shell.blocked) return;
    const near = (['up', 'down', 'left', 'right'] as const).find((d) => position.keeper + delta(level, d) === target);
    if (near) return void go(near);
    const current = round;
    const walk = route(level, position, target) ?? [];
    const next = () => {
      const direction = walk.shift();
      if (direction && current === round && go(direction)) setTimeout(next, 70);
    };
    next();
  });
  shell.button('restart', 'restart', () => {
    if (!shell.blocked) load(number);
  });
  const undo = shell.button('undo', 'undo', () => {
    if (!past.length || done || shell.blocked) return;
    position = past.pop()!;
    path = path.slice(0, -1);
    persist();
    render();
  });
  const picker = shell.select('level', LEVELS.map((_, i) => ({ value: String(i + 1), text: String(i + 1) })), String(number), (value) => load(Number(value)));
  load(number, typeof saved?.path === 'string' ? saved.path : '');
};
export { css };
export default main;
