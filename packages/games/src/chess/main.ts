import { h, localized, type GameMain } from '@gp/game-sdk';
import { gridKeys } from '../grid-keys.ts';
import { chooseMove, ending, inCheck, isWhite, keyOf, legalMoves, opening, play, squareName, type Level, type Move, type Position } from './logic.ts';
import { pieceArt } from './pieces.ts';
import css from './style.css?inline';
import { texts } from './texts.ts';

const LEVELS: Level[] = ['easy', 'medium', 'hard'];
type Mode = Level | 'two';
type Kind = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
interface Game { at: Position; keys: string[]; trail: number[]; moves: number }
interface Save { streak?: Partial<Record<Level, number>>; mode?: Mode; game?: Game }

const isGame = (game: Game | undefined): game is Game => {
  const at = game?.at;
  return !!at && Array.isArray(at.board) && at.board.length === 64 && at.board.every((piece) => /^[pnbrqkPNBRQK]?$/.test(piece))
    && at.board.filter((piece) => piece === 'K').length === 1 && at.board.filter((piece) => piece === 'k').length === 1
    && typeof at.white === 'boolean' && typeof at.castling === 'string' && Number.isInteger(at.passing) && Number.isInteger(at.quiet)
    && Array.isArray(game.keys) && Array.isArray(game.trail) && Number.isInteger(game.moves);
};

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const words = localized(client.locale, texts);
  const saved = client.save as Save | null;
  const streak = Object.fromEntries(LEVELS.map((l) => [l, Number(saved?.streak?.[l]) || 0])) as Record<Level, number>;
  const fresh = (): Game => { const at = opening(); return { at, keys: [keyOf(at)], trail: [], moves: 0 }; };
  let mode: Mode = saved?.mode && [...LEVELS, 'two'].includes(saved.mode) ? saved.mode : 'easy';
  let game = isGame(saved?.game) ? saved!.game! : fresh();
  let past: Game[] = [];
  let held = -1;
  let busy = false;
  let over = false;
  let round = 0;
  const cells = Array.from({ length: 64 }, (_, i) => h('button', { type: 'button', tabindex: i === 52 ? 0 : -1, class: ((i >> 3) + i) % 2 ? 'dark' : 'light', onclick: () => press(i) }));
  const picker = h('div', { class: 'picker', role: 'group', 'aria-label': words.promote });
  picker.hidden = true;
  const board = h('div', { class: 'chess' }, ...cells);
  shell.stage.append(h('div', { class: 'table' }, board, picker));
  gridKeys(board, () => cells, () => 8);

  const mine = () => !busy && !over && (mode === 'two' || game.at.white);
  const render = () => {
    const { at, trail } = game;
    const targets = held < 0 ? [] : legalMoves(at).filter((move) => move.from === held);
    const checked = inCheck(at, at.white) ? at.board.indexOf(at.white ? 'K' : 'k') : -1;
    cells.forEach((cell, i) => {
      const piece = at.board[i];
      if (cell.dataset.piece !== piece) {
        cell.dataset.piece = piece;
        cell.innerHTML = piece ? pieceArt(piece.toLowerCase()) : '';
      }
      const target = targets.some((move) => move.to === i);
      cell.className = [((i >> 3) + i) % 2 ? 'dark' : 'light', piece ? (isWhite(piece) ? 'white' : 'black') : '', trail.includes(i) ? 'trail' : '', i === held ? 'held' : '', target ? (piece ? 'take' : 'next') : '', i === checked ? 'check' : ''].join(' ');
      cell.setAttribute('aria-label', `${squareName(i)}: ${piece ? `${isWhite(piece) ? words.white : words.black} ${words[piece.toLowerCase() as Kind]}` : '–'}${target ? ' •' : ''}`);
    });
    board.classList.toggle('mine', mine());
    if (mode === 'two') shell.stat('turn', at.white ? words.white : words.black, words.turn);
    else shell.stat('turn', checked >= 0 ? words.check : at.white ? t('you') : t('computer'), words.turn);
    shell.stat('moves', Math.ceil(game.moves / 2));
    shell.stat('streak', mode === 'two' ? '–' : streak[mode]);
    undo.disabled = busy || over || !past.length;
  };
  const persist = () => client.store({ streak, mode, game: over ? undefined : game });
  const finish = (how: NonNullable<ReturnType<typeof ending>>) => {
    over = true;
    const won = how === 'mate' && !game.at.white;
    if (mode !== 'two') {
      if (won) client.submitScore(++streak[mode], mode);
      else if (how === 'mate') streak[mode] = 0;
      client.over(won, mode);
    }
    persist();
    shell.sound(how === 'mate' && (won || mode === 'two') ? 'win' : 'lose');
    render();
    const current = round;
    const title = how !== 'mate' ? t('draw') : mode === 'two' ? words.wins.replace('{who}', game.at.white ? words.black : words.white) : t(won ? 'win' : 'lose');
    setTimeout(() => {
      if (current === round) shell.show({ title, detail: words[how], actions: [{ label: 'again', run: start }] });
    }, 900);
  };
  const make = (move: Move) => {
    const at = play(game.at, move);
    game = { at, keys: [...game.keys, keyOf(at)], trail: [move.from, move.to], moves: game.moves + 1 };
    held = -1;
    shell.sound(move.taken ? 'score' : 'move');
    const how = ending(at, game.keys);
    if (how) return finish(how);
    persist();
    if (inCheck(at, at.white)) shell.say(words.check);
    if (mode !== 'two' && !at.white) reply();
    else render();
  };
  const reply = () => {
    busy = true;
    render();
    shell.say(t('thinking'));
    const current = round;
    setTimeout(() => {
      if (current !== round) return;
      const move = chooseMove(game.at, mode as Level, Math.random, game.keys);
      busy = false;
      make(move);
      shell.say(`${t('computer')}: ${squareName(move.from)} ${squareName(move.to)}`);
    }, 350);
  };
  const press = (cell: number) => {
    if (!mine() || shell.blocked || !picker.hidden) return;
    const moves = legalMoves(game.at);
    const chosen = moves.filter((move) => move.from === held && move.to === cell);
    if (chosen.length) {
      const go = (move: Move) => {
        picker.hidden = true;
        past.push(game);
        make(move);
      };
      if (chosen.length === 1) return go(chosen[0]);
      picker.replaceChildren(...chosen.map((move) => {
        const node = h('button', { type: 'button', class: game.at.white ? 'white' : 'black', 'aria-label': words[move.promote!.toLowerCase() as Kind], onclick: () => go(move) });
        node.innerHTML = pieceArt(move.promote!.toLowerCase());
        return node;
      }));
      picker.hidden = false;
      (picker.firstElementChild as HTMLElement).focus();
      return;
    }
    const own = moves.some((move) => move.from === cell);
    shell.sound(own ? 'tap' : 'bad');
    held = own && held !== cell ? cell : -1;
    render();
  };
  const reset = () => {
    round++;
    shell.hide();
    picker.hidden = true;
    past = [];
    held = -1;
    busy = over = false;
    client.start();
  };
  const start = () => {
    reset();
    game = fresh();
    persist();
    render();
  };
  shell.button('newGame', 'restart', start);
  const undo = shell.button('undo', 'undo', () => {
    if (busy || over || !past.length || shell.blocked) return;
    picker.hidden = true;
    game = past.pop()!;
    held = -1;
    persist();
    render();
  });
  shell.select('difficulty', [...LEVELS.map((value) => ({ value: value as string, text: t(value) })), { value: 'two', text: t('twoPlayers') }], mode, (value) => {
    mode = value as Mode;
    start();
  });
  reset();
  if (mode !== 'two' && !game.at.white) reply();
  else render();
};
export { css };
export default main;
