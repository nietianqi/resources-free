import { h, type GameMain } from '@gp/game-sdk';
import { create, HOLES, step, tap, type Kind, type State } from './logic.ts';
import css from './style.css?inline';

const face = (body: string, extra = '') => `<svg viewBox="0 0 100 110" aria-hidden="true"><path d="M14 110V52a36 36 0 0 1 72 0v58z" fill="${body}"/>${extra}<circle cx="37" cy="46" r="5" fill="#1d1512"/><circle cx="63" cy="46" r="5" fill="#1d1512"/><circle cx="39" cy="44" r="1.700" fill="#fff"/><circle cx="65" cy="44" r="1.700" fill="#fff"/>`;
const ART: Record<Kind, string> = {
  mole: `${face('#7a5a48')}<ellipse cx="50" cy="66" rx="19" ry="13" fill="#c9a68f"/><ellipse cx="50" cy="59" rx="8" ry="6" fill="#ef8fa0"/><path d="M45 73h10v7H45z" fill="#fff"/></svg>`,
  gold: `${face('#f2b51d', '<path d="M30 22l6-16 14 11L64 6l6 16z" fill="#fff0a8" stroke="#b8860b" stroke-width="3" stroke-linejoin="round"/>')}<ellipse cx="50" cy="66" rx="19" ry="13" fill="#ffe08a"/><ellipse cx="50" cy="59" rx="8" ry="6" fill="#ef8fa0"/><path d="M45 73h10v7H45z" fill="#fff"/></svg>`,
  hedgehog: `<svg viewBox="0 0 100 110" aria-hidden="true"><path d="M8 110V60L2 52l12-6-4-14 15 1 1-15 14 8 10-13 10 13 14-8 1 15 15-1-4 14 12 6-6 8v50z" fill="#4c3b3a"/><path d="M26 110V62a24 24 0 0 1 48 0v48z" fill="#e8c9a4"/><circle cx="41" cy="58" r="4.500" fill="#1d1512"/><circle cx="59" cy="58" r="4.500" fill="#1d1512"/><circle cx="50" cy="69" r="6" fill="#1d1512"/></svg>`,
};

const main: GameMain = (shell) => {
  const { t, client } = shell;
  let s: State = create();
  let playing = false;
  let last = 0;
  const holes = Array.from({ length: HOLES }, (_, i) => h('button', { type: 'button', 'aria-label': String(i + 1), onpointerdown: (event) => { event.preventDefault(); press(i); } }, h('span', { class: 'guest' }), h('i', { class: 'soil' }), h('b')));
  shell.stage.append(h('div', { class: 'moles' }, ...holes));
  const stats = () => {
    shell.stat('score', s.score);
    shell.stat('time', Math.ceil(s.time));
    shell.stat('best', client.bests.classic ?? 0);
  };
  const render = () => {
    holes.forEach((node, i) => {
      const guest = s.guests.find((g) => g.hole === i);
      const slot = node.firstElementChild as HTMLElement;
      if (guest && slot.dataset.kind !== guest.kind) {
        slot.dataset.kind = guest.kind;
        slot.innerHTML = ART[guest.kind];
      }
      node.className = guest ? (guest.hit ? 'up hit' : guest.left < 0.12 ? '' : 'up') : '';
    });
    stats();
  };
  const press = (hole: number) => {
    if (!playing || shell.blocked) return;
    const result = tap(s, hole);
    if (!result) return shell.sound('move');
    shell.sound(result.kind === 'hedgehog' ? 'bad' : result.kind === 'gold' ? 'bonus' : 'score');
    const node = holes[hole].lastElementChild as HTMLElement;
    node.textContent = result.points > 0 ? `+${result.points}` : `−${-result.points}`;
    node.className = '';
    void node.offsetWidth;
    node.className = result.points > 0 ? 'plus' : 'minus';
    render();
  };
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!playing || shell.blocked) return;
    const over = step(s, dt, Math.random);
    render();
    if (!over) return;
    playing = false;
    const isBest = s.score > 0 && client.submitScore(s.score);
    client.over(false);
    shell.sound(isBest ? 'win' : 'lose');
    s.guests = [];
    render();
    shell.show({ title: t(isBest ? 'newBest' : 'lose'), detail: `${t('score')}: ${s.score}`, actions: [{ label: 'again', run: start }] });
  };
  const start = () => {
    shell.hide();
    s = create();
    playing = true;
    client.start();
    render();
  };
  const pause = () => {
    if (playing && !shell.blocked) shell.show({ title: t('paused'), actions: [{ label: 'resume', run: () => {} }, { label: 'newGame', run: start }] });
  };
  shell.button('pause', 'pause', pause);
  document.addEventListener('visibilitychange', () => document.hidden && pause());
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const digit = Number(event.key);
    // On a number pad 7 is at the top left, as on the screen.
    if (digit >= 1 && digit <= 9) press(event.code.startsWith('Numpad') ? [6, 7, 8, 3, 4, 5, 0, 1, 2][digit - 1] : digit - 1);
    else if ((event.key === 'Enter' || event.key === ' ') && holes.includes(event.target as HTMLButtonElement)) press(holes.indexOf(event.target as HTMLButtonElement));
  });
  render();
  shell.show({ title: shell.title, actions: [{ label: 'play', run: start }] });
  requestAnimationFrame(frame);
};
export { css };
export default main;
