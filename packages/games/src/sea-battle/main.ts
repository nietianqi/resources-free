import { h, localized, type GameMain } from '@gp/game-sdk';
import { gridKeys } from '../grid-keys.ts';
import { allSunk, chooseShot, fire, isSunk, newSea, SIZE, type Level, type Sea } from './logic.ts';
import css from './style.css?inline';

const LEVELS: Level[] = ['easy', 'medium', 'hard'];
const WORDS = {
  en: { enemy: 'Enemy waters', mine: 'Your fleet', shuffle: 'Place anew', miss: 'miss', hit: 'hit', sunk: 'sunk', ships: 'Ships left', open: 'not tried' },
  zh: { enemy: '敌方海域', mine: '我方舰队', shuffle: '重新布阵', miss: '落空', hit: '命中', sunk: '击沉', ships: '剩余战舰', open: '未攻击' },
  ja: { enemy: '敵の海域', mine: '自分の艦隊', shuffle: '配置し直す', miss: 'はずれ', hit: '命中', sunk: '撃沈', ships: '残りの船', open: '未攻撃' },
  es: { enemy: 'Aguas enemigas', mine: 'Tu flota', shuffle: 'Colocar de nuevo', miss: 'agua', hit: 'tocado', sunk: 'hundido', ships: 'Barcos', open: 'sin probar' },
  pt: { enemy: 'Águas inimigas', mine: 'Sua frota', shuffle: 'Posicionar de novo', miss: 'água', hit: 'acertou', sunk: 'afundou', ships: 'Navios', open: 'não testada' },
};
const nameOf = (cell: number) => `${'ABCDEFGHIJ'[cell % SIZE]}${Math.floor(cell / SIZE) + 1}`;

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const words = localized(client.locale, WORDS);
  const saved = client.save as Partial<Record<Level, number>> | null;
  const streak = Object.fromEntries(LEVELS.map((l) => [l, Number(saved?.[l]) || 0])) as Record<Level, number>;
  let level: Level = 'easy';
  let theirs: Sea = newSea(Math.random);
  let mine: Sea = newSea(Math.random);
  let last = -1;
  let shots = 0;
  let busy = false;
  let over = false;
  let round = 0;
  const targets = Array.from({ length: SIZE * SIZE }, (_, i) => h('button', { type: 'button', tabindex: i ? -1 : 0, onclick: () => press(i) }));
  const own = Array.from({ length: SIZE * SIZE }, () => h('span'));
  const enemyGrid = h('div', { class: 'sea' }, ...targets);
  const ownGrid = h('div', { class: 'sea own', role: 'img' }, ...own);
  const area = h('div', { class: 'battle' },
    h('section', { class: 'big' }, h('h2', {}, words.enemy), enemyGrid),
    h('section', { class: 'small' }, h('h2', {}, words.mine), ownGrid));
  shell.stage.append(area);
  gridKeys(enemyGrid, () => targets, () => SIZE);

  /** Rounds off the ends of a ship, so that its length can be seen. */
  const shipClass = (sea: Sea, cell: number): string => {
    const ship = sea.ships.find((cells) => cells.includes(cell));
    if (!ship) return '';
    const upright = ship[1] - ship[0] === SIZE;
    const at = ship.indexOf(cell);
    return `ship ${upright ? 'up' : 'flat'}${at === 0 ? ' first' : ''}${at === ship.length - 1 ? ' last' : ''}${isSunk(sea, ship) ? ' sunk' : ''}`;
  };
  const left = (sea: Sea) => sea.ships.filter((ship) => !isSunk(sea, ship)).length;
  const render = () => {
    targets.forEach((node, i) => {
      const shot = theirs.shots.has(i);
      const ship = theirs.ships.find((cells) => cells.includes(i));
      const seen = ship && (over || isSunk(theirs, ship));
      node.className = [shot ? (ship ? 'hit' : 'miss') : '', seen ? shipClass(theirs, i) : ''].join(' ');
      node.setAttribute('aria-label', `${nameOf(i)}: ${!shot ? words.open : ship ? (isSunk(theirs, ship) ? words.sunk : words.hit) : words.miss}`);
    });
    own.forEach((node, i) => {
      const ship = mine.ships.some((cells) => cells.includes(i));
      node.className = [shipClass(mine, i), mine.shots.has(i) ? (ship ? 'hit' : 'miss') : '', i === last ? 'last-shot' : ''].join(' ');
    });
    ownGrid.setAttribute('aria-label', `${words.mine}: ${words.ships} ${left(mine)}`);
    area.classList.toggle('wait', busy);
    shell.stat('you', `${left(mine)}/6`);
    shell.stat('computer', `${left(theirs)}/6`);
    shell.stat('streak', streak[level]);
    again.disabled = shots > 0 || busy || over;
  };
  const finish = (won: boolean) => {
    over = true;
    if (won) client.submitScore(++streak[level], level);
    else streak[level] = 0;
    client.store(streak);
    client.over(won, level);
    shell.sound(won ? 'win' : 'lose');
    render();
    const current = round;
    setTimeout(() => {
      if (current === round) shell.show({ title: t(won ? 'win' : 'lose'), detail: `${words.ships}: ${left(mine)} : ${left(theirs)}`, actions: [{ label: 'again', run: start }] });
    }, 1300);
  };
  const reply = () => {
    busy = true;
    render();
    const current = round;
    setTimeout(() => {
      if (current !== round) return;
      last = chooseShot(mine, level, Math.random);
      const result = fire(mine, last);
      shell.sound(result === 'miss' ? 'move' : 'hit');
      shell.say(`${t('computer')}: ${nameOf(last)} ${words[result]}`);
      if (allSunk(mine)) return finish(false);
      if (result !== 'miss') return reply();
      busy = false;
      render();
    }, 650);
  };
  const press = (cell: number) => {
    if (busy || over || shell.blocked) return;
    if (theirs.shots.has(cell)) return shell.sound('bad');
    shots++;
    const result = fire(theirs, cell);
    shell.sound(result === 'miss' ? 'move' : result === 'hit' ? 'score' : 'bonus');
    shell.say(`${nameOf(cell)} ${words[result]}`);
    if (allSunk(theirs)) return finish(true);
    if (result === 'miss') return reply();
    render();
  };
  const start = () => {
    round++;
    shell.hide();
    theirs = newSea(Math.random);
    mine = newSea(Math.random);
    last = -1;
    shots = 0;
    busy = over = false;
    client.start();
    render();
  };
  const again = h('button', { type: 'button', class: 'gp-tool', onclick: () => {
    if (shots || busy || over || shell.blocked) return;
    mine = newSea(Math.random);
    shell.sound('move');
    render();
  } }, words.shuffle);
  shell.tools.append(again);
  shell.button('newGame', 'restart', start);
  shell.select('difficulty', LEVELS.map((value) => ({ value, text: t(value) })), level, (value) => {
    level = value as Level;
    start();
  });
  start();
};
export { css };
export default main;
