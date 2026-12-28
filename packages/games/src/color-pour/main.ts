import { h, type GameMain } from '@gp/game-sdk';
import { isDone, isSolved, isTubes, makeLevel, pour, SIZE, type Tube } from './logic.ts';
import css from './style.css?inline';

const COLOURS = ['#ef4f5f', '#3f8cff', '#ffc933', '#37b86b', '#a065e8', '#ff8a3d', '#4fd3d8', '#f58ac4', '#8b5a3c', '#9aa9b8'];
// A sign on every colour, for players who cannot tell all of them apart.
const SIGNS = ['●', '▲', '■', '◆', '★', '✚', '▼', '♥', '♣', '○'];

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const saved = client.save as { level?: number; tubes?: unknown } | null;
  let level = Math.min(9999, Math.max(1, Math.floor(Number(saved?.level) || (client.bests.classic ?? 0) + 1)));
  let tubes: Tube[] = isTubes(saved?.tubes, level) ? saved!.tubes as Tube[] : makeLevel(level);
  let past: string[] = [];
  let picked = -1;
  let done = false;
  const board = h('div', { class: 'tubes' });
  shell.stage.append(board);

  const render = () => {
    board.style.setProperty('--n', String(Math.ceil(tubes.length / 2)));
    tubes.forEach((tube, i) => {
      const node = (board.children[i] ?? board.appendChild(h('button', { type: 'button', onclick: () => press(i) }))) as HTMLButtonElement;
      node.className = `${i === picked ? 'on' : ''} ${isDone(tube) ? 'done' : ''}`;
      node.setAttribute('aria-label', `${i + 1}: ${tube.map((c) => SIGNS[c]).join(' ') || '–'}`);
      node.setAttribute('aria-pressed', String(i === picked));
      node.replaceChildren(h('span', { class: 'glass' }, ...tube.map((c) => h('i', { style: `background:${COLOURS[c]}` }, SIGNS[c]))));
    });
    while (board.children.length > tubes.length) board.lastChild!.remove();
    shell.stat('level', level);
    shell.stat('best', client.bests.classic ?? '–');
    undo.disabled = !past.length || done;
  };
  const press = (i: number) => {
    if (done || shell.blocked) return;
    if (picked < 0) {
      if (tubes[i].length && !isDone(tubes[i])) {
        picked = i;
        shell.sound('tap');
      }
    } else if (picked === i) picked = -1;
    else {
      const before = JSON.stringify(tubes);
      if (pour(tubes[picked], tubes[i])) {
        past.push(before);
        picked = -1;
        shell.sound(isDone(tubes[i]) ? 'score' : 'move');
        client.store({ level, tubes });
        if (isSolved(tubes)) finish();
      } else picked = tubes[i].length && !isDone(tubes[i]) ? i : -1;
    }
    render();
  };
  const finish = () => {
    done = true;
    client.submitScore(level);
    client.over(true);
    client.store({ level: level + 1 });
    shell.sound('win');
    setTimeout(() => shell.show({ title: `${t('level')} ${level}`, detail: t('win'), actions: [{ label: 'next', run: () => load(level + 1) }] }), 450);
  };
  const load = (next: number) => {
    level = next;
    tubes = makeLevel(level);
    past = [];
    picked = -1;
    done = false;
    client.start();
    client.store({ level, tubes });
    render();
  };
  shell.button('restart', 'restart', () => {
    if (!done && !shell.blocked) load(level);
  });
  const undo = shell.button('undo', 'undo', () => {
    if (!past.length || done) return;
    tubes = JSON.parse(past.pop()!);
    picked = -1;
    client.store({ level, tubes });
    render();
  });
  board.style.setProperty('--size', String(SIZE));
  client.start();
  render();
};
export { css };
export default main;
