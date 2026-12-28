import { formatTime, h, localized, type GameMain } from '@gp/game-sdk';
import { gridKeys } from '../grid-keys.ts';
import { create, CROPS, deliver, fieldPrice, FIELDS, harvest, KINDS, openField, plant, sell, step, type Crop, type State } from './logic.ts';
import css from './style.css?inline';

const WORDS = {
  en: { coins: 'Coins', radish: 'Radish', carrot: 'Carrot', corn: 'Corn', pumpkin: 'Pumpkin', orders: 'Orders', deliver: 'Deliver', sell: 'Sell', open: 'Buy field', start: 'Plant, harvest and fill orders for five minutes.', over: 'The season is over' },
  zh: { coins: '金币', radish: '萝卜', carrot: '胡萝卜', corn: '玉米', pumpkin: '南瓜', orders: '订单', deliver: '交货', sell: '卖出', open: '买地', start: '五分钟内播种、收获、完成订单。', over: '本季结束' },
  ja: { coins: 'コイン', radish: 'ラディッシュ', carrot: 'ニンジン', corn: 'トウモロコシ', pumpkin: 'カボチャ', orders: '注文', deliver: '納品', sell: '売る', open: '畑を買う', start: '5分間で種まき、収穫、注文の納品をしましょう。', over: '季節が終わりました' },
  es: { coins: 'Monedas', radish: 'Rábano', carrot: 'Zanahoria', corn: 'Maíz', pumpkin: 'Calabaza', orders: 'Pedidos', deliver: 'Entregar', sell: 'Vender', open: 'Comprar parcela', start: 'Siembra, cosecha y cumple pedidos durante cinco minutos.', over: 'Terminó la temporada' },
  pt: { coins: 'Moedas', radish: 'Rabanete', carrot: 'Cenoura', corn: 'Milho', pumpkin: 'Abóbora', orders: 'Pedidos', deliver: 'Entregar', sell: 'Vender', open: 'Comprar canteiro', start: 'Plante, colha e atenda pedidos por cinco minutos.', over: 'Fim da temporada' },
};
const ART: Record<Crop, string> = {
  radish: '<path d="M24 17C20 7 14 6 11 7c1 5 5 9 11 11zm0 0c2-10 9-12 13-11-1 6-5 10-11 12z" fill="#4cae6a"/><path d="M24 16c9 0 13 6 12 12-1 8-8 11-12 17-4-6-11-9-12-17-1-6 3-12 12-12z" fill="#e0457b"/><path d="M24 45c-2-4-4-6-6-8h12c-2 2-4 4-6 8z" fill="#fff"/>',
  carrot: '<path d="M24 16c-6-3-9-8-8-12 5 1 7 5 8 9 0-5 2-9 6-11 3 5 0 11-6 14z" fill="#4cae6a"/><path d="M14 18c4-4 16-4 20 0 1 9-5 20-10 28-5-8-11-19-10-28z" fill="#ef8d22"/><path d="M16 25h8m1 6h7m-12 6h6" stroke="#c96a0c" stroke-width="2.5" stroke-linecap="round"/>',
  corn: '<ellipse cx="24" cy="21" rx="9" ry="18" fill="#ffd23f"/><path d="M18 9v26M24 4v34M30 9v26M16 14h16M15 21h18M16 28h16" stroke="#e0a800" stroke-width="1.8"/><path d="M24 46C10 42 9 28 11 19c5 5 10 14 13 27zm0 0c14-4 15-18 13-27-5 5-10 14-13 27z" fill="#4cae6a"/>',
  pumpkin: '<path d="M22 14c0-5 2-8 6-10l3 3c-3 2-4 4-4 8z" fill="#5b7d3a"/><ellipse cx="14" cy="28" rx="11" ry="14" fill="#e5761a"/><ellipse cx="34" cy="28" rx="11" ry="14" fill="#e5761a"/><ellipse cx="24" cy="28" rx="10" ry="15" fill="#f58f2f"/>',
};
const picture = (inner: string, name = '') => {
  const node = h('span', { class: `art ${name}` });
  node.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${inner}</svg>`;
  return node;
};

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const words = localized(client.locale, WORDS);
  let s: State = create(Math.random);
  let seed: Crop = 'radish';
  let playing = false;
  let shown: string[] = [];

  const fields = Array.from({ length: FIELDS }, (_, i) => h('button', { type: 'button', tabindex: i ? -1 : 0, onclick: () => work(i, true) }));
  const farm = h('div', { class: 'fields' }, ...fields);
  gridKeys(farm, () => fields, () => 4);
  const orders = h('div', { class: 'orders', role: 'group', 'aria-label': words.orders });
  const seeds = KINDS.map((crop) => {
    const count = h('em', {});
    const pick = h('button', { type: 'button', class: 'seed', 'aria-label': `${words[crop]} −${CROPS[crop].seed}, ${CROPS[crop].seconds} s, +${CROPS[crop].price}`, onclick: () => {
      seed = crop;
      shell.sound('tap');
      render();
    } }, picture(ART[crop]), h('b', {}, `−${CROPS[crop].seed}`), h('small', {}, `${CROPS[crop].seconds} s`));
    const trade = h('button', { type: 'button', class: 'sell', onclick: () => {
      if (!playing || shell.blocked) return;
      shell.sound(sell(s, crop) ? 'score' : 'bad');
      render();
    } }, `${words.sell} `, count);
    return { crop, pick, trade, count, node: h('div', { class: 'crop' }, pick, trade) };
  });
  shell.stage.append(h('div', { class: 'farm' }, orders, farm, h('div', { class: 'seeds' }, ...seeds.map((x) => x.node))));

  const work = (i: number, loud: boolean) => {
    if (!playing || shell.blocked) return;
    if (i >= s.open) {
      if (loud) shell.sound(i === s.open && openField(s) ? 'bonus' : 'bad');
    } else if (s.fields[i]) {
      if (harvest(s, i)) shell.sound('score');
    } else if (plant(s, i, seed)) shell.sound('move');
    else if (loud) shell.sound('bad');
    render();
  };
  // One stroke of the finger or mouse works all the fields it crosses.
  let stroke = false;
  farm.addEventListener('pointerdown', (event) => {
    stroke = true;
    (event.target as Element).releasePointerCapture?.(event.pointerId);
  });
  farm.addEventListener('pointermove', (event) => {
    if (!stroke) return;
    const i = fields.indexOf(document.elementFromPoint(event.clientX, event.clientY)?.closest('button') as HTMLButtonElement);
    if (i < 0 || i === crossed) return;
    // A press that stays on one field is a click. The first field is worked once the stroke leaves it.
    if (first >= 0) work(first, false);
    first = crossed < 0 ? i : -1;
    if (crossed >= 0) work(i, false);
    crossed = i;
  });
  let crossed = -1;
  let first = -1;
  const lift = () => {
    stroke = false;
    crossed = first = -1;
  };
  window.addEventListener('pointerup', lift);
  window.addEventListener('pointercancel', lift);

  const stats = () => {
    shell.stat('time', formatTime(Math.ceil(s.time)));
    shell.stat('coins', s.coins, words.coins);
    shell.stat('best', client.bests.classic ?? '–');
  };
  const render = () => {
    fields.forEach((node, i) => {
      const field = s.fields[i];
      const grown = field ? 1 - field.left / CROPS[field.crop].seconds : 0;
      const stage = !field ? 0 : grown >= 1 ? 3 : grown > 0.5 ? 2 : 1;
      const state = i > s.open ? 'locked' : i === s.open ? `sale ${s.coins < fieldPrice(s) ? 'poor' : ''} ${fieldPrice(s)}` : `${field?.crop ?? 'bare'} ${stage}`;
      if (shown[i] !== state) {
        shown[i] = state;
        node.className = `field ${i > s.open ? 'locked' : i === s.open ? `sale ${s.coins < fieldPrice(s) ? 'poor' : ''}` : ['bare', 'young', 'half', 'ripe'][stage]}`;
        node.replaceChildren(...(i === s.open ? [h('b', {}, `−${fieldPrice(s)}`), h('small', {}, words.open)]
          : stage === 1 ? [picture('<path d="M24 40V24M24 28c-7 0-11-4-11-10 7 0 11 4 11 10zm0-3c0-6 4-10 11-10 0 6-4 10-11 10z" fill="#4cae6a" stroke="#4cae6a" stroke-width="3"/>'), h('i')]
            : stage ? [picture(ART[field!.crop]), ...(stage === 2 ? [h('i')] : [])] : []));
        node.setAttribute('aria-label', i > s.open ? `${i + 1}` : i === s.open ? `${words.open} −${fieldPrice(s)}` : field ? `${words[field.crop]} ${stage === 3 ? '✓' : `${Math.floor(grown * 100)}%`}` : `${i + 1}`);
        node.disabled = i > s.open;
      }
      node.style.setProperty('--grown', `${grown * 100}%`);
    });
    seeds.forEach(({ crop, pick, trade, count }) => {
      pick.setAttribute('aria-pressed', String(crop === seed));
      pick.classList.toggle('poor', s.coins < CROPS[crop].seed);
      count.textContent = String(s.barn[crop]);
      trade.disabled = !s.barn[crop];
      trade.setAttribute('aria-label', `${words.sell} ${s.barn[crop]} ${words[crop]} +${s.barn[crop] * CROPS[crop].price}`);
    });
    const text = JSON.stringify([s.orders, s.orders.map((order) => Math.min(order.count, s.barn[order.crop]))]);
    if (orders.dataset.text !== text) {
      orders.dataset.text = text;
      orders.replaceChildren(...s.orders.map((order, i) => {
        const have = Math.min(order.count, s.barn[order.crop]);
        return h('button', { type: 'button', class: `order ${have === order.count ? 'ready' : ''}`, 'aria-label': `${words.deliver}: ${words[order.crop]} ${have}/${order.count}, +${order.pay}`, onclick: () => {
          if (!playing || shell.blocked) return;
          shell.sound(deliver(s, i, Math.random) ? 'bonus' : 'bad');
          render();
        } }, picture(ART[order.crop]), h('span', {}, `${have}/${order.count}`), h('b', {}, `+${order.pay}`));
      }));
    }
    stats();
  };
  const start = () => {
    shell.hide();
    s = create(Math.random);
    seed = 'radish';
    shown = [];
    playing = true;
    client.start();
    render();
  };
  const finish = () => {
    playing = false;
    const isBest = client.submitScore(s.coins);
    client.over(true);
    shell.sound('win');
    render();
    shell.show({ title: isBest ? t('newBest') : words.over, detail: `${words.coins}: ${s.coins}`, actions: [{ label: 'again', run: start }] });
  };
  const pause = () => {
    if (!playing || shell.blocked) return;
    shell.show({ title: t('paused'), actions: [{ label: 'resume', run: () => shell.hide() }, { label: 'newGame', run: start }] });
  };
  shell.button('newGame', 'restart', start);
  shell.button('pause', 'pause', pause);
  client.on('pause', pause);
  document.addEventListener('visibilitychange', () => document.hidden && pause());
  window.addEventListener('keydown', (event) => {
    const i = Number(/^Digit([1-4])$/.exec(event.code)?.[1]) - 1;
    if (Number.isNaN(i)) return;
    seed = KINDS[i];
    render();
  });
  let last = performance.now();
  setInterval(() => {
    const now = performance.now();
    const dt = Math.min(0.5, (now - last) / 1000);
    last = now;
    if (!playing || shell.blocked) return;
    if (step(s, dt)) finish();
    else render();
  }, 100);
  render();
  shell.show({ title: shell.title, detail: words.start, actions: [{ label: 'play', run: start }] });
};
export { css };
export default main;
