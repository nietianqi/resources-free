import { h, localized, type GameMain } from '@gp/game-sdk';
import { extend, pace, PADS, type Level } from './logic.ts';
import css from './style.css?inline';

const WORDS = {
  en: { round: 'Round', watch: 'Watch', repeat: 'Your turn', reached: 'Rounds completed' },
  zh: { round: '轮次', watch: '看清楚', repeat: '轮到你', reached: '完成轮数' },
  ja: { round: 'ラウンド', watch: 'よく見て', repeat: 'あなたの番', reached: 'クリアしたラウンド' },
  es: { round: 'Ronda', watch: 'Mira', repeat: 'Tu turno', reached: 'Rondas completadas' },
  pt: { round: 'Rodada', watch: 'Olhe', repeat: 'Sua vez', reached: 'Rodadas completas' },
};

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const words = localized(client.locale, WORDS);
  let level: Level = 'easy';
  let order: number[] = [];
  let at = 0;
  let state: 'idle' | 'show' | 'input' = 'idle';
  let game = 0;
  let pads: HTMLButtonElement[] = [];
  const sign = h('p', { class: 'sign' });
  const board = h('div', { class: 'pads' });
  shell.stage.append(h('div', { class: 'echo' }, sign, board));
  const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
  const stats = () => {
    shell.stat('round', Math.max(1, order.length), words.round);
    shell.stat('best', client.bests[level] ?? 0);
  };
  const flash = (pad: number, ms: number) => {
    const node = pads[pad];
    node.classList.add('lit');
    shell.sound(`pad${pad + 1}` as Parameters<typeof shell.sound>[0]);
    setTimeout(() => node.classList.remove('lit'), ms);
  };
  const show = async () => {
    const current = game;
    state = 'show';
    order = extend(order, PADS[level], Math.random);
    sign.textContent = words.watch;
    board.classList.remove('open');
    stats();
    await wait(700);
    for (const pad of order) {
      while (document.hidden) await wait(300);
      if (current !== game) return;
      flash(pad, pace(order.length) * 0.7);
      shell.say(String(pad + 1));
      await wait(pace(order.length));
    }
    if (current !== game) return;
    state = 'input';
    at = 0;
    sign.textContent = words.repeat;
    board.classList.add('open');
  };
  const press = (pad: number) => {
    if (state !== 'input' || shell.blocked) return;
    if (order[at] !== pad) {
      state = 'idle';
      const done = order.length - 1;
      const isBest = done > 0 && client.submitScore(done, level);
      client.over(false, level);
      shell.sound('lose');
      pads[order[at]].classList.add('missed');
      board.classList.remove('open');
      const current = game;
      setTimeout(() => {
        if (current === game) shell.show({ title: t(isBest ? 'newBest' : 'lose'), detail: `${words.reached}: ${done}`, actions: [{ label: 'again', run: start }] });
      }, 1100);
      return;
    }
    flash(pad, 220);
    if (++at === order.length) void show();
  };
  const build = () => {
    game++;
    state = 'idle';
    order = [];
    pads = Array.from({ length: PADS[level] }, (_, i) => h('button', { type: 'button', class: `c${i}`, 'aria-label': String(i + 1), onclick: () => press(i) }, String(i + 1)));
    board.className = `pads n${PADS[level]}`;
    board.replaceChildren(...pads);
    sign.textContent = '';
    stats();
  };
  const start = () => {
    build();
    shell.hide();
    client.start();
    void show();
  };
  const intro = () => {
    build();
    shell.show({ title: shell.title, actions: [{ label: 'play', run: start }] });
  };
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLSelectElement) return;
    const digit = Number(event.key);
    if (digit >= 1 && digit <= pads.length) press(digit - 1);
  });
  shell.button('newGame', 'restart', start);
  shell.select('difficulty', (Object.keys(PADS) as Level[]).map((value) => ({ value, text: t(value) })), level, (value) => {
    level = value as Level;
    intro();
  });
  intro();
};
export { css };
export default main;
