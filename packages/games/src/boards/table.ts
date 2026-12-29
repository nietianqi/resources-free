import { h, localized, type GameMain, type GameModule } from '@gp/game-sdk';
import { choose, type Duel, type Level, type Move, type Position, type Side } from './duel.ts';
import base from './table.css?inline';

const LEVELS: Level[] = ['easy', 'medium', 'hard'];
const WORDS = {
  en: { side: 'Who starts', first: 'You start', second: 'Computer starts', pass: 'Pass', done: 'Stop here', empty: 'empty', row: 'row', column: 'column' },
  zh: { side: '谁先走', first: '你先走', second: '电脑先走', pass: '停一手', done: '停在这里', empty: '空', row: '行', column: '列' },
  ja: { side: '先手', first: 'あなたが先手', second: 'コンピューターが先手', pass: 'パス', done: 'ここで止まる', empty: '空き', row: '行', column: '列' },
  es: { side: 'Quién empieza', first: 'Empiezas tú', second: 'Empieza la computadora', pass: 'Pasar', done: 'Parar aquí', empty: 'vacía', row: 'fila', column: 'columna' },
  pt: { side: 'Quem começa', first: 'Você começa', second: 'O computador começa', pass: 'Passar', done: 'Parar aqui', empty: 'vazia', row: 'linha', column: 'coluna' },
};
type Lang = keyof typeof WORDS;
export interface Labels {
  /** Names of side 1 and side 2 where the sides play by different rules. */
  sides?: Record<Lang, [string, string]>;
  /** Text for the buttons of moves with a name. A name without text is shown as it is. */
  names?: Record<string, Record<Lang, string>>;
}

/** A board game for the player against the computer. */
export function duel(game: Duel, css: string, labels: Labels = {}): Required<GameModule> {
  const main: GameMain = (shell) => {
    const { t, client } = shell;
    const words = localized(client.locale, WORDS);
    const sides = labels.sides && localized(client.locale, labels.sides);
    const lang = document.documentElement.lang as Lang;
    interface Saved { v: 1; level: Level; me: Side; streak: Partial<Record<Level, number>>; p?: Position }
    const saved = client.save as Saved | null;
    const streak = Object.fromEntries(LEVELS.map((l) => [l, Number(saved?.streak?.[l]) || 0])) as Record<Level, number>;
    let level: Level = LEVELS.includes(saved?.level as Level) ? saved!.level : 'easy';
    let me: Side = saved?.me === 2 ? 2 : 1;
    let p = game.open();
    let past: Position[] = [];
    let path: number[] = [];
    let last: number[] = [];
    let busy = false;
    let over = false;
    let round = 0;
    let focus = 0;
    let rolls = 0;

    const cells = game.cells.map((cell, i) => {
      const [w, tall] = [cell.w ?? 1, cell.h ?? 1];
      const at = `left:${(cell.x / game.width) * 100}%;top:${(cell.y / game.height) * 100}%;width:${(w / game.width) * 100}%;height:${(tall / game.height) * 100}%`;
      return h('button', { type: 'button', style: at, tabindex: i ? -1 : 0, onclick: () => press(i) }, h('i'));
    });
    const art = h('div', { class: 'art', 'aria-hidden': 'true' });
    if (game.art) art.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${game.width} ${game.height}">${game.art}</svg>`;
    const board = h('div', { class: 'duel' }, art, ...cells);
    shell.stage.append(board);
    const choice = h('div', { class: 'duel-choice' });
    shell.tools.append(choice);
    new ResizeObserver(() => {
      const unit = Math.min(shell.stage.clientWidth / game.width, shell.stage.clientHeight / game.height, 110);
      board.style.cssText = `width:${unit * game.width}px;height:${unit * game.height}px;--u:${unit}px`;
    }).observe(shell.stage);
    // Arrow keys go to the closest cell in that direction, on boards of any shape.
    board.addEventListener('keydown', (event) => {
      const way = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[event.key];
      if (!way) return;
      event.preventDefault();
      const mid = (i: number) => [game.cells[i].x + (game.cells[i].w ?? 1) / 2, game.cells[i].y + (game.cells[i].h ?? 1) / 2];
      const [x, y] = mid(focus);
      let best = Infinity;
      let to = focus;
      cells.forEach((_, i) => {
        const [a, b] = mid(i);
        const along = (a - x) * way[0] + (b - y) * way[1];
        const aside = Math.abs((a - x) * way[1]) + Math.abs((b - y) * way[0]);
        if (along > 0.05 && along + aside * 3 < best && aside <= along * 2) [best, to] = [along + aside * 3, i];
      });
      cells[focus].tabIndex = -1;
      focus = to;
      cells[focus].tabIndex = 0;
      cells[focus].focus();
    });

    const mine = () => !busy && !over && p.turn === me;
    const fits = (): Move[] => (mine() ? game.moves(p).filter((move) => path.every((cell, i) => move.path[i] === cell)) : []);
    const store = () => client.store({ v: 1, level, me, streak, p: over || (!past.length && !rolls) ? undefined : p } satisfies Saved);
    const render = () => {
      const moves = fits();
      const nexts = new Set(moves.map((move) => move.path[path.length]));
      cells.forEach((node, i) => {
        const look = game.look(p, i);
        node.className = `${game.cells[i].kind ?? 'spot'} ${look.c} ${nexts.has(i) ? (path.length || !/\bs[12]\b/.test(look.c) ? 'next' : 'can') : ''} ${path.includes(i) ? 'held' : ''} ${last.includes(i) ? 'last' : ''}`;
        const text = look.t ?? '';
        const pile = look.pile ?? 1;
        while (node.children.length < pile) node.append(h('i'));
        while (node.children.length > Math.max(pile, 1)) node.lastElementChild!.remove();
        if (node.lastElementChild!.textContent !== text || pile > 1) [...node.children].forEach((one, k) => (one.textContent = k === pile - 1 ? text : ''));
        node.disabled = !!look.off;
        const owner = /\bs1\b/.test(look.c) ? 1 : /\bs2\b/.test(look.c) ? 2 : 0;
        node.setAttribute('aria-label', `${words.row} ${Math.floor(game.cells[i].y) + 1}, ${words.column} ${Math.floor(game.cells[i].x) + 1}: ${owner ? t(owner === me ? 'you' : 'computer') : words.empty} ${text}`);
      });
      const named = moves.filter((move) => move.path.length === path.length && (path.length || move.name));
      choice.replaceChildren(...(named.length > 1 || (named.length && (!path.length || moves.length > 1)) ? named.map((move) => {
        const name = move.name ?? '';
        return h('button', { type: 'button', class: 'gp-tool', onclick: () => go(move) }, name === 'pass' ? words.pass : !name ? words.done : labels.names?.[name]?.[lang] ?? labels.names?.[name]?.en ?? name);
      }) : []));
      const tell = (side: Side) => game.tally?.(p, side);
      const them = me === 1 ? 2 : 1;
      if (game.tally) {
        shell.stat('you', tell(me)!);
        shell.stat('computer', tell(them)!);
      }
      shell.stat('streak', streak[level]);
      undo.disabled = busy || over || !past.length;
    };
    const finish = (won: Side | 0) => {
      over = true;
      busy = false;
      const result = won === 0 ? 'draw' : won === me ? 'win' : 'lose';
      if (result === 'win') client.submitScore(++streak[level], level);
      else if (result === 'lose') streak[level] = 0;
      store();
      client.over(result === 'win', level);
      shell.sound(result === 'win' ? 'win' : 'lose');
      render();
      const current = round;
      const detail = game.tally ? `${t('you')} ${game.tally(p, me)} : ${game.tally(p, me === 1 ? 2 : 1)} ${t('computer')}` : undefined;
      setTimeout(() => {
        if (current === round) shell.show({ title: t(result), detail, actions: [{ label: 'again', run: start }] });
      }, 1100);
    };
    /** Goes on after a move: the end, the computer or the player. */
    const turn = () => {
      const won = game.result(p);
      if (won !== null) return finish(won);
      if (game.chance?.(p, Math.random)) {
        // New dice cannot be taken back.
        past = [];
        if (rolls++) shell.sound('tap');
      }
      const moves = game.moves(p);
      if (!moves.length) return finish(p.turn === 1 ? 2 : 1);
      if (!over) store();
      if (p.turn === me) {
        busy = false;
        // Without any other move the turn passes by itself.
        render();
        if (moves.length === 1 && !moves[0].path.length) {
          const current = round;
          busy = true;
          setTimeout(() => {
            if (current !== round) return;
            p = game.play(p, moves[0]);
            turn();
          }, game.chance ? 1100 : 300);
          return;
        }
        return shell.say(t('yourTurn'));
      }
      busy = true;
      render();
      shell.say(t('thinking'));
      const current = round;
      setTimeout(() => {
        if (current !== round) return;
        const move = choose(game, p, level, Math.random);
        shell.sound(move.take?.length ? 'hit' : 'move');
        last = move.path.length ? [...new Set(move.path)] : last;
        p = game.play(p, move);
        turn();
      }, game.pace ?? 480);
    };
    const go = (move: Move) => {
      if (shell.blocked) return;
      past.push(p);
      shell.sound(move.take?.length ? 'score' : 'tap');
      p = game.play(p, move);
      last = [...new Set(move.path)];
      path = [];
      turn();
    };
    const press = (cell: number) => {
      cells[focus].tabIndex = -1;
      focus = cell;
      cells[cell].tabIndex = 0;
      if (shell.blocked || !mine()) return;
      if (path.length) {
        let list = fits().filter((move) => move.path[path.length] === cell);
        // The last square of a longer jump works too when there is only one way to get there.
        if (!list.length) {
          const far = fits().filter((move) => move.path.at(-1) === cell);
          if (far.length === 1) return go(far[0]);
        }
        if (list.length) {
          path = [...path, cell];
          while (list.length === 1 && path.length < list[0].path.length && list[0].take?.length) path = list[0].path;
          list = list.filter((move) => move.path.length === path.length);
          if (list.length === 1 && fits().length === 1) return go(list[0]);
          shell.sound('tap');
          return render();
        }
        const again = path[0] === cell;
        path = [];
        if (again) return render();
      }
      const starts = fits().filter((move) => move.path[0] === cell);
      if (!starts.length) {
        shell.sound('bad');
        return render();
      }
      path = [cell];
      if (starts.length === 1 && starts[0].path.length === 1) return go(starts[0]);
      shell.sound('tap');
      render();
    };
    const start = () => {
      round++;
      shell.hide();
      p = game.open();
      past = [];
      path = [];
      last = [];
      busy = over = false;
      client.start();
      board.dataset.me = String(me);
      turn();
    };
    shell.button('newGame', 'restart', start);
    const undo = shell.button('undo', 'undo', () => {
      if (busy || over || !past.length || shell.blocked) return;
      p = past.pop()!;
      path = [];
      last = [];
      render();
    });
    shell.select('difficulty', LEVELS.map((value) => ({ value, text: t(value) })), level, (value) => {
      level = value as Level;
      start();
    });
    const who = h('select', { class: 'gp-tool', 'aria-label': words.side }, ...([1, 2] as Side[]).map((side) => h('option', { value: String(side), selected: side === me }, sides ? sides[side - 1] : side === 1 ? words.first : words.second))) as HTMLSelectElement;
    who.onchange = () => {
      me = Number(who.value) as Side;
      start();
    };
    shell.tools.append(who);
    if (saved?.v === 1 && saved.p && saved.p.b?.length === p.b.length) {
      const old = saved.p;
      client.start();
      board.dataset.me = String(me);
      p = old;
      past = [];
      turn();
    } else start();
  };
  return { default: main, css: base + css };
}
