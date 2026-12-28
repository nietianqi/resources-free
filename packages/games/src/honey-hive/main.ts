import { h, localized, type GameMain } from '@gp/game-sdk';
import { away, BLOOM_SECONDS, buy, create, factor, gain, income, isState, levelOf, MAKERS, need, priceOf, tapValue, type State } from './logic.ts';
import { texts } from './texts.ts';
import css from './style.css?inline';

const ICONS = [
  '<ellipse cx="17" cy="13" rx="8" ry="6" fill="#d8efff"/><ellipse cx="27" cy="12" rx="8" ry="6" fill="#d8efff"/><ellipse cx="22" cy="24" rx="13" ry="10" fill="#ffc933"/><path d="M18 15v18M25 14v20" stroke="#3a2618" stroke-width="4"/><circle cx="33" cy="22" r="2" fill="#3a2618"/>',
  '<path d="M22 24v16" stroke="#3f9a54" stroke-width="4"/><g fill="#f0598c"><circle cx="22" cy="10" r="7"/><circle cx="12" cy="17" r="7"/><circle cx="32" cy="17" r="7"/><circle cx="16" cy="27" r="7"/><circle cx="28" cy="27" r="7"/></g><circle cx="22" cy="19" r="6" fill="#ffd75f"/>',
  '<path d="M5 14 22 4l17 10z" fill="#7a4a24"/><path d="M8 14h28v24H8z" fill="#c98b4a"/><path d="M8 22h28M8 30h28" stroke="#9a6430" stroke-width="2"/><rect x="16" y="32" width="12" height="4" rx="2" fill="#3a2618"/>',
  '<path d="M19 24h6v16h-6z" fill="#8a5a34"/><circle cx="22" cy="17" r="14" fill="#4cae6a"/><g fill="#e5383b"><circle cx="15" cy="15" r="3"/><circle cx="25" cy="10" r="3"/><circle cx="28" cy="20" r="3"/><circle cx="19" cy="24" r="3"/></g>',
  '<path d="M20 3h4v14h-4z" fill="#6b7280"/><path d="M10 3h24v5H10z" fill="#4b5563"/><path d="M8 17h28v18a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill="#a9712f"/><path d="M8 22h28M8 32h28" stroke="#4b5563" stroke-width="3"/><path d="M36 30h5v6" fill="none" stroke="#ffb52e" stroke-width="3"/>',
  '<path d="M7 18h30v21H7z" fill="#f4e3c3"/><path d="M5 8h34l3 11H2z" fill="#d1495b"/><path d="M12 8 10 19h7l1-11zm14 0 1 11h7L32 8z" fill="#fff"/><path d="M12 25h9v14h-9z" fill="#7a4a24"/><path d="M25 25h9v7h-9z" fill="#8ec9e8"/>',
  '<path d="M0 40 14 12l12 28z" fill="#4c9a72"/><path d="M14 40 30 8l14 32z" fill="#67b98a"/><g fill="#f0598c"><circle cx="8" cy="36" r="3"/><circle cx="24" cy="33" r="3"/><circle cx="36" cy="36" r="3"/></g><g fill="#ffd75f"><circle cx="16" cy="37" r="3"/><circle cx="30" cy="38" r="3"/></g>',
];
const HIVE = '<path d="M100 14c30 0 46 14 50 30 18 4 28 18 28 34 14 6 20 18 20 32 0 18-14 30-34 32-10 14-34 22-64 22s-54-8-64-22C16 140 2 128 2 110c0-14 6-26 20-32 0-16 10-30 28-34 4-16 20-30 50-30z" fill="#f0a526"/><path d="M52 44c26 10 70 10 96 0M24 78c36 14 116 14 152 0M10 126c44 18 136 18 180 0" fill="none" stroke="#c97d12" stroke-width="7" stroke-linecap="round"/><ellipse cx="100" cy="112" rx="23" ry="19" fill="#5a3210"/><path d="M78 26c10-7 26-8 36-5" stroke="#ffd98a" stroke-width="8" stroke-linecap="round" fill="none"/>';

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const words = localized(client.locale, texts);
  const short = new Intl.NumberFormat(client.locale, { notation: 'compact', maximumFractionDigits: 2 });
  const plain = new Intl.NumberFormat(client.locale, { maximumFractionDigits: 1 });
  const num = (n: number) => (n < 10_000 ? plain.format(n < 100 ? Math.floor(n * 10) / 10 : Math.floor(n)) : short.format(n));
  let s: State = isState(client.save) ? { ...client.save, owned: [...client.save.owned] } : create(Date.now());
  let level = levelOf(s);
  let bloom = 25;

  const amount = h('strong', {});
  const rate = h('span', {});
  const bar = h('i');
  const goal = h('small', {});
  const hive = h('button', { type: 'button', class: 'hive', 'aria-label': words.tap, onclick: (event) => {
    if (shell.blocked) return;
    const value = tapValue(s);
    gain(s, value);
    shell.sound('tap');
    pop(`+${num(value)}`, event as MouseEvent);
    render();
  } });
  hive.innerHTML = `<svg viewBox="0 0 200 170" aria-hidden="true">${HIVE}</svg>`;
  const flower = h('button', { type: 'button', class: 'bloom', hidden: true, 'aria-label': words.bloom, onclick: (event) => {
    const value = Math.max(20, income(s) * BLOOM_SECONDS);
    gain(s, value);
    shell.sound('bonus');
    pop(`+${num(value)}`, event as MouseEvent);
    flower.hidden = true;
    bloom = 45 + Math.random() * 45;
    render();
  } });
  flower.innerHTML = '<svg viewBox="0 0 44 44" aria-hidden="true"><g fill="#ffb300"><circle cx="22" cy="9" r="8"/><circle cx="10" cy="18" r="8"/><circle cx="34" cy="18" r="8"/><circle cx="14" cy="32" r="8"/><circle cx="30" cy="32" r="8"/></g><circle cx="22" cy="22" r="8" fill="#fff3c4"/></svg>';
  const yard = h('div', { class: 'yard' }, h('div', { class: 'honey' }, amount, rate), hive, flower, h('div', { class: 'goal' }, h('div', {}, bar), goal));
  const rows = MAKERS.map((maker, i) => {
    const icon = h('span', { class: 'icon' });
    icon.innerHTML = `<svg viewBox="0 0 44 44" aria-hidden="true">${ICONS[i]}</svg>`;
    const count = h('b', {});
    const note = h('small', {});
    const price = h('em', {});
    const node = h('button', { type: 'button', class: 'maker', onclick: () => {
      if (shell.blocked) return;
      if (!buy(s, i)) return shell.sound('bad');
      shell.sound('move');
      store();
      render();
    } }, icon, h('span', { class: 'name' }, words[maker.id], note), price, count);
    return { node, count, note, price };
  });
  const list = h('div', { class: 'makers' }, ...rows.map((row) => row.node));
  shell.stage.append(h('div', { class: 'apiary' }, yard, list));

  const pop = (text: string, event: MouseEvent) => {
    const box = yard.getBoundingClientRect();
    const node = h('span', { class: 'pop', 'aria-hidden': 'true' }, text);
    // A key press has no position, so its number rises from the middle.
    node.style.left = `${event.detail ? event.clientX - box.left : box.width / 2}px`;
    node.style.top = `${event.detail ? event.clientY - box.top : box.height / 2}px`;
    yard.append(node);
    setTimeout(() => node.remove(), 800);
  };
  const store = () => {
    s.at = Date.now();
    client.store(s);
  };
  const render = () => {
    const now = levelOf(s);
    if (now > level) {
      level = now;
      client.submitScore(level);
      shell.sound('win');
      shell.say(`${t('level')} ${level}`);
      store();
    }
    shell.stat('level', level);
    shell.stat('best', Math.max(level, client.bests.classic ?? 0));
    amount.textContent = num(s.honey);
    rate.textContent = words.perSecond.replace('{n}', num(income(s)));
    goal.textContent = words.next.replace('{n}', String(level + 1)).replace('{total}', num(need(level + 1)));
    bar.style.width = `${Math.min(100, (100 * (s.total - need(level))) / (need(level + 1) - need(level)))}%`;
    rows.forEach((row, i) => {
      // A new kind shows up once half its price has ever been made.
      row.node.hidden = i > 0 && !s.owned[i] && s.total < MAKERS[i].cost / 2;
      row.node.classList.toggle('poor', s.honey < priceOf(s, i));
      row.count.textContent = String(s.owned[i]);
      row.price.textContent = num(priceOf(s, i));
      row.note.textContent = words.makes.replace('{n}', num(MAKERS[i].income * factor(s.owned[i])));
    });
  };
  const greet = () => {
    const honey = away(s, Date.now());
    if (honey >= 1) shell.show({ title: words.away, detail: `+${num(honey)} ${words.honey}`, actions: [{ label: 'resume', run: () => shell.hide() }] });
  };
  shell.button('newGame', 'restart', () => {
    const erase = () => {
      s = create(Date.now());
      level = 1;
      bloom = 25;
      flower.hidden = true;
      shell.hide();
      client.start();
      store();
      render();
    };
    if (!s.total) return;
    shell.show({ title: words.restart, detail: words.lose, actions: [{ label: 'resume', run: () => shell.hide() }, { label: 'newGame', run: erase }] });
  });
  let last = performance.now();
  let sinceSave = 0;
  setInterval(() => {
    const now = performance.now();
    const seconds = (now - last) / 1000;
    last = now;
    if (document.hidden) return;
    gain(s, income(s) * Math.min(1, seconds));
    sinceSave += seconds;
    if (sinceSave > 8) {
      sinceSave = 0;
      store();
    }
    if (flower.hidden && (bloom -= seconds) <= 0) {
      flower.style.left = `${8 + Math.random() * 68}%`;
      flower.style.top = `${22 + Math.random() * 45}%`;
      flower.hidden = false;
      bloom = 12;
    } else if (!flower.hidden && (bloom -= seconds) <= 0) {
      flower.hidden = true;
      bloom = 45 + Math.random() * 45;
    }
    render();
  }, 200);
  // A hidden page counts as away, the same as a closed one.
  document.addEventListener('visibilitychange', () => {
    last = performance.now();
    if (document.hidden) store();
    else if (!shell.blocked) greet();
    render();
  });
  client.start();
  render();
  greet();
  render();
};
export { css };
export default main;
