import { h, localized, type GameMain } from '@gp/game-sdk';
import { buy, canOpen, create, CUPS, DAYS, FLYER_COST, FLYERS, isState, openShop, planCost, PRICES, RENT, UPGRADES, type State, type UpgradeName, type Weather } from './logic.ts';
import { texts } from './texts.ts';
import css from './style.css?inline';

const SKY: Record<Weather, string> = {
  rain: '<path d="M14 26a8 8 0 0 1 1-16 11 11 0 0 1 21 3 7 7 0 0 1-1 13z" fill="#7f93a8"/><path d="m16 31-3 7m11-7-3 7m11-7-3 7" stroke="#3b8ff0" stroke-width="3" stroke-linecap="round"/>',
  mild: '<circle cx="17" cy="16" r="9" fill="#ffc933"/><path d="M16 36a7 7 0 0 1 1-14 10 10 0 0 1 19 3 6 6 0 0 1-1 11z" fill="#a9b8c6"/>',
  sun: '<path d="M24 4v40M4 24h40M10 10l28 28M38 10 10 38" stroke="#f5a623" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="24" r="12" fill="#ffc933"/>',
};

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const words = localized(client.locale, texts);
  const say = (text: string, n: string | number, rent = '') => text.replace('{n}', String(n)).replace('{rent}', rent);
  const number = new Intl.NumberFormat(client.locale, { maximumFractionDigits: 1 });
  const money = (n: number) => number.format(n);
  let state: State = isState(client.save) ? { ...client.save, report: null } : create(Math.random);
  let over = false;
  const page = h('div', { class: 'cafe' });
  shell.stage.append(page);

  const sky = (weather: Weather) => {
    const node = h('span', { class: 'sky' });
    node.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${SKY[weather]}</svg>`;
    return node;
  };
  const stats = () => {
    shell.stat('day', `${Math.min(DAYS, state.day)}/${DAYS}`, words.day);
    shell.stat('cash', money(state.cash), words.cash);
    shell.stat('mood', `${state.mood}%`, words.mood);
    shell.stat('best', client.bests.classic ?? '–');
  };
  const chooser = (label: string, note: string, options: number[], value: number, set: (n: number) => void) => {
    const at = options.indexOf(value);
    const button = (sign: string, step: number) => h('button', {
      type: 'button', class: 'step', disabled: !options[at + step] && options[at + step] !== 0, 'aria-label': `${label} ${sign}`,
      onclick: () => {
        set(options[at + step]);
        shell.sound('tap');
        render();
        // The page is drawn anew, so the focus has to be put back.
        page.querySelector<HTMLElement>(`[aria-label="${label} ${sign}"]`)?.focus();
      },
    }, sign);
    return h('div', { class: 'line' }, h('span', {}, label, ...(note ? [h('small', {}, note)] : [])), h('div', { class: 'pick' }, button('−', -1), h('output', {}, money(value)), button('+', 1)));
  };
  const plan = () => {
    const upgrades = (Object.keys(UPGRADES) as UpgradeName[]).map((name) => {
      const mine = state.owned.includes(name);
      return h('div', { class: 'line' }, h('span', {}, words[name], h('small', {}, words[`${name}Info`])),
        h('button', { type: 'button', class: 'step buy', disabled: mine || state.cash < UPGRADES[name], onclick: () => {
          if (buy(state, name)) shell.sound('bonus');
          client.store(state);
          render();
        } }, mine ? words.owned : say(words.buy, UPGRADES[name])));
    });
    return [
      h('div', { class: 'forecast' }, sky(state.forecast), h('span', {}, h('small', {}, words.tomorrow), words[state.forecast])),
      chooser(words.price, '', PRICES, state.plan.price, (n) => (state.plan.price = n)),
      chooser(words.cups, '', CUPS, state.plan.cups, (n) => (state.plan.cups = n)),
      chooser(words.flyers, say(words.each, FLYER_COST), FLYERS, state.plan.flyers, (n) => (state.plan.flyers = n)),
      h('p', { class: canOpen(state) ? 'cost' : 'cost short' }, say(words.cost, money(planCost(state)), money(RENT))),
      ...upgrades,
      h('button', { type: 'button', class: 'gp-cta open', disabled: !canOpen(state), onclick: open }, words.open),
    ];
  };
  const report = () => {
    const r = state.report!;
    const left = Math.round(state.plan.cups - r.sold);
    const row = (label: string, value: string, name = '') => h('div', { class: `line ${name}` }, h('span', {}, label), h('b', {}, value));
    const gain = r.income - r.costs;
    return [
      h('div', { class: 'forecast' }, sky(r.weather), h('span', {}, h('small', {}, `${words.day} ${state.day - 1}`), words[r.weather])),
      row(words.wanted, String(r.wanted)),
      row(words.sold, String(r.sold)),
      row(words.income, money(r.income)),
      row(words.costs, `−${money(r.costs)}`),
      row(words.result, `${gain >= 0 ? '+' : '−'}${money(Math.abs(gain))}`, gain >= 0 ? 'good' : 'bad'),
      row(words.mood, `${r.mood >= 0 ? '+' : '−'}${Math.abs(r.mood)}`, r.mood >= 0 ? 'good' : 'bad'),
      h('p', { class: 'cost' }, r.wanted > r.sold ? words.soldOut : left > 9 ? say(words.leftOver, left) : words.perfect),
      h('button', { type: 'button', class: 'gp-cta open', onclick: () => {
        state.report = null;
        render();
        page.querySelector<HTMLElement>('.open')?.focus();
      } }, words.next),
    ];
  };
  const render = () => {
    page.replaceChildren(...(state.report && !over ? report() : plan()));
    page.scrollTop = 0;
    stats();
  };
  const open = () => {
    if (over || shell.blocked || !canOpen(state)) return;
    const { income, costs } = openShop(state, Math.random);
    shell.sound(income >= costs ? 'score' : 'bad');
    if (state.day > DAYS) return finish();
    client.store(state);
    render();
    page.querySelector<HTMLElement>('.open')?.focus();
  };
  const finish = () => {
    const score = Math.round(state.cash);
    const isBest = client.submitScore(score);
    client.over(true);
    client.store(null);
    shell.sound('win');
    render();
    over = true;
    shell.show({ title: isBest ? t('newBest') : words.season, detail: `${words.cash}: ${money(score)}`, actions: [{ label: 'again', run: start }] });
  };
  const start = () => {
    shell.hide();
    state = create(Math.random);
    over = false;
    client.start();
    client.store(state);
    render();
  };
  shell.button('newGame', 'restart', start);
  client.start();
  render();
};
export { css };
export default main;
