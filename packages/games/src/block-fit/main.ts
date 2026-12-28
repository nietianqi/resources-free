import { h, type GameMain } from '@gp/game-sdk';
import { cellsOf, deal, fits, hasRoom, PIECES, place, SIZE, type Board, type Piece } from './logic.ts';
import css from './style.css?inline';

interface Save { board: Board; hand: (Piece | null)[]; score: number; combo: number }
const isSave = (value: unknown): value is Save => {
  const s = value as Save | null;
  return !!s && Array.isArray(s.board) && s.board.length === SIZE * SIZE && s.board.every((v) => Number.isInteger(v) && v >= 0 && v < 7) &&
    Array.isArray(s.hand) && s.hand.length === 3 && s.hand.every((p) => !p || (!!PIECES[p.shape] && p.colour > 0 && p.colour < 7)) && Number.isFinite(s.score) && Number.isFinite(s.combo);
};

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const fresh = (): Save => {
    const board: Board = Array(SIZE * SIZE).fill(0);
    return { board, hand: deal(board, Math.random), score: 0, combo: 0 };
  };
  let state = isSave(client.save) ? client.save : fresh();
  let picked = -1;
  let over = false;
  const cells = state.board.map((_, i) => h('button', { type: 'button', tabindex: -1, onclick: () => tapCell(i) }));
  const grid = h('div', { class: 'grid' }, ...cells);
  const hand = h('div', { class: 'hand' });
  shell.stage.append(h('div', { class: 'blocks' }, grid, hand));

  const draw = (piece: Piece) => {
    const rows = PIECES[piece.shape];
    return h('div', { class: 'piece', style: `--pw:${rows[0].length};--ph:${rows.length}` },
      ...cellsOf(piece.shape).map(([x, y]) => h('i', { class: `c${piece.colour}`, style: `left:calc(var(--k) * ${x});top:calc(var(--k) * ${y})` })));
  };
  const render = () => {
    cells.forEach((cell, i) => {
      cell.className = state.board[i] ? `c${state.board[i]}` : '';
      cell.setAttribute('aria-label', `${Math.floor(i / SIZE) + 1}-${(i % SIZE) + 1}: ${state.board[i] ? '■' : '–'}`);
    });
    hand.replaceChildren(...state.hand.map((piece, i) => {
      const node = h('button', { type: 'button', 'aria-label': piece ? PIECES[piece.shape].join(' / ') : '–', 'aria-pressed': String(i === picked), disabled: !piece, class: piece && !hasRoom(state.board, piece.shape) ? 'stuck' : '' });
      if (piece) node.append(draw(piece));
      node.addEventListener('pointerdown', (event) => grab(event, i, node));
      node.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        picked = picked === i ? -1 : i;
        render();
        cells[0].focus();
      });
      return node;
    }));
    shell.stat('score', state.score);
    shell.stat('best', Math.max(state.score, client.bests.classic ?? 0));
  };
  const preview = (piece: Piece | null, x = 0, y = 0) => {
    const ok = piece && fits(state.board, piece.shape, x, y);
    const on = new Set(ok ? cellsOf(piece.shape).map(([dx, dy]) => (y + dy) * SIZE + x + dx) : []);
    cells.forEach((cell, i) => cell.classList.toggle('ghost', on.has(i)));
  };
  const drop = (i: number, x: number, y: number): boolean => {
    const piece = state.hand[i];
    if (!piece || over || shell.blocked || !fits(state.board, piece.shape, x, y)) return false;
    const result = place(state.board, piece, x, y, state.combo);
    state.board = result.board;
    state.combo = result.combo;
    state.score += result.points;
    state.hand[i] = null;
    if (state.hand.every((p) => !p)) state.hand = deal(state.board, Math.random);
    picked = -1;
    shell.sound(result.cleared.length > SIZE ? 'bonus' : result.cleared.length ? 'score' : 'tap');
    render();
    for (const cell of result.cleared) {
      cells[cell].classList.add('flash');
      setTimeout(() => cells[cell].classList.remove('flash'), 260);
    }
    if (state.hand.some((p) => p && hasRoom(state.board, p.shape))) client.store(state);
    else finish();
    return true;
  };
  const finish = () => {
    over = true;
    const { score } = state;
    const isBest = client.submitScore(score);
    client.over(false);
    client.store(null);
    setTimeout(() => {
      if (!over) return;
      shell.sound('lose');
      shell.show({ title: t(isBest ? 'newBest' : 'lose'), detail: `${t('score')}: ${score}`, actions: [{ label: 'again', run: start }] });
    }, 700);
  };
  /** Second way to play, without dragging: choose a piece, then the cell for its top left corner. */
  const tapCell = (cell: number) => {
    if (picked < 0) return;
    const piece = state.hand[picked];
    if (!piece) return;
    // The first filled cell of the top row lands on the pressed cell.
    const [dx, dy] = cellsOf(piece.shape)[0];
    if (!drop(picked, (cell % SIZE) - dx, Math.floor(cell / SIZE) - dy)) shell.sound('bad');
  };
  const grab = (event: PointerEvent, i: number, node: HTMLElement) => {
    const piece = state.hand[i];
    if (!piece || over || shell.blocked || event.button) return;
    event.preventDefault();
    const rows = PIECES[piece.shape];
    const from = { x: event.clientX, y: event.clientY };
    // Fingers hide what is under them, so the piece floats above a touch.
    const lift = event.pointerType === 'touch' ? 60 : 0;
    let float: HTMLElement | null = null;
    let spot = { x: -1, y: -1 };
    const move = (e: PointerEvent) => {
      if (!float && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 6) return;
      const box = grid.getBoundingClientRect();
      const unit = box.width / SIZE;
      if (!float) {
        float = draw(piece);
        float.classList.add('float');
        float.style.setProperty('--k', `${unit}px`);
        document.body.append(float);
        node.classList.add('away');
      }
      const left = e.clientX - (rows[0].length * unit) / 2;
      const top = e.clientY - (rows.length * unit) / 2 - lift;
      float.style.transform = `translate(${left}px, ${top}px)`;
      spot = { x: Math.round((left - box.left) / unit), y: Math.round((top - box.top) / unit) };
      preview(piece, spot.x, spot.y);
    };
    const up = (e: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      preview(null);
      if (!float) picked = picked === i ? -1 : i;
      else {
        float.remove();
        if (e.type === 'pointerup' && drop(i, spot.x, spot.y)) return;
      }
      render();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  const start = () => {
    shell.hide();
    state = fresh();
    picked = -1;
    over = false;
    client.start();
    client.store(state);
    render();
  };
  grid.addEventListener('keydown', (event) => {
    const i = cells.indexOf(event.target as HTMLButtonElement);
    const step = { ArrowUp: -SIZE, ArrowDown: SIZE, ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (i < 0 || !step) return;
    event.preventDefault();
    cells[i + step]?.focus();
  });
  shell.button('newGame', 'restart', start);
  client.start();
  render();
};
export { css };
export default main;
