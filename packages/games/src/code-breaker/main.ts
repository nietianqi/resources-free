import { h, localized, type GameMain } from '@gp/game-sdk';
import { check, fitting, LEVELS, makeCode, type Level } from './logic.ts';
import css from './style.css?inline';

const WORDS = {
  en: { exact: 'right color, right place', near: 'right color, wrong place', left: 'Codes left', check: 'Check', tries: 'Tries', code: 'The code was' },
  zh: { exact: '颜色和位置都对', near: '颜色对，位置不对', left: '剩余可能', check: '验证', tries: '次数', code: '密码是' },
  ja: { exact: '色も場所も正しい', near: '色だけ正しい', left: '残りの候補', check: '判定', tries: '回数', code: '正解' },
  es: { exact: 'color y lugar correctos', near: 'color correcto, otro lugar', left: 'Códigos posibles', check: 'Probar', tries: 'Intentos', code: 'El código era' },
  pt: { exact: 'cor e lugar certos', near: 'cor certa, lugar errado', left: 'Códigos possíveis', check: 'Testar', tries: 'Tentativas', code: 'O código era' },
};
interface Row { guess: number[]; exact: number; near: number }

const main: GameMain = (shell) => {
  const { t, client } = shell;
  const words = localized(client.locale, WORDS);
  let level: Level = 'easy';
  let code: number[] = [];
  let rows: Row[] = [];
  let draft: (number | null)[] = [];
  let slot = 0;
  let over = false;
  let round = 0;
  const board = h('div', { class: 'rows' });
  const palette = h('div', { class: 'palette' });
  shell.stage.append(h('div', { class: 'breaker' }, board, palette));

  const peg = (color: number | null) => h('span', { class: color === null ? 'peg' : `peg c${color}` }, color === null ? '' : String(color + 1));
  const marks = (row: Row, holes: number) => h('span', { class: holes > 4 ? 'marks five' : 'marks', role: 'img', 'aria-label': `${row.exact} ${words.exact}, ${row.near} ${words.near}` },
    ...Array.from({ length: holes }, (_, i) => h('i', { class: i < row.exact ? 'exact' : i < row.exact + row.near ? 'near' : '' })));
  const render = () => {
    const { holes, tries, colors, twice } = LEVELS[level];
    board.replaceChildren(...Array.from({ length: tries }, (_, i) => {
      const row = rows[i];
      const now = i === rows.length && !over;
      const pegs = Array.from({ length: holes }, (_, at) => {
        if (!now) return peg(row ? row.guess[at] : null);
        const color = draft[at];
        const node = h('button', { type: 'button', class: `${color === null ? 'peg' : `peg c${color}`}${at === slot ? ' slot' : ''}`, 'aria-label': `${at + 1}: ${color === null ? '–' : color + 1}`, onclick: () => pick(at) }, color === null ? '' : String(color + 1));
        return node;
      });
      return h('div', { class: now ? 'row now' : 'row' }, h('b', {}, String(i + 1)), ...pegs, row ? marks(row, holes) : h('span', { class: 'marks' }, ...Array.from({ length: holes }, () => h('i'))));
    }));
    palette.replaceChildren(...Array.from({ length: colors }, (_, color) => {
      const node = h('button', { type: 'button', class: `peg c${color}`, 'aria-label': String(color + 1), onclick: () => put(color) }, String(color + 1));
      node.disabled = over || (!twice && draft.includes(color));
      return node;
    }));
    confirm.disabled = over || draft.includes(null);
    shell.stat('tries', `${Math.min(tries, rows.length + (over ? 0 : 1))}/${tries}`, words.tries);
    shell.stat('left', over && rows.at(-1)?.exact === holes ? 1 : fitting(level, rows), words.left);
    shell.stat('best', client.bests[level] ?? '–');
  };
  const pick = (at: number) => {
    if (over || shell.blocked) return;
    if (slot === at) draft[at] = null;
    slot = at;
    shell.sound('tap');
    render();
  };
  const put = (color: number) => {
    if (over || shell.blocked || (!LEVELS[level].twice && draft.includes(color))) return;
    draft[slot] = color;
    const next = draft.indexOf(null);
    if (next >= 0) slot = next;
    shell.sound('tap');
    render();
  };
  const submit = () => {
    if (over || shell.blocked || draft.includes(null)) return shell.sound('bad');
    const { holes, tries } = LEVELS[level];
    const guess = draft as number[];
    const row = { guess, ...check(code, guess) };
    rows.push(row);
    draft = Array(holes).fill(null);
    slot = 0;
    shell.say(`${row.exact} ${words.exact}, ${row.near} ${words.near}`);
    const won = row.exact === holes;
    if (!won && rows.length < tries) {
      shell.sound(row.exact + row.near ? 'score' : 'move');
      return render();
    }
    over = true;
    const isBest = won && client.submitScore(rows.length, level);
    client.over(won, level);
    shell.sound(won ? 'win' : 'lose');
    render();
    const current = round;
    setTimeout(() => {
      if (current === round) shell.show({ title: t(isBest ? 'newBest' : won ? 'win' : 'lose'), detail: won ? `${words.tries}: ${rows.length}` : `${words.code} ${code.map((c) => c + 1).join(' ')}`, actions: [{ label: 'again', run: start }] });
    }, 800);
  };
  const start = () => {
    round++;
    shell.hide();
    code = makeCode(level, Math.random);
    rows = [];
    draft = Array(LEVELS[level].holes).fill(null);
    slot = 0;
    over = false;
    client.start();
    render();
  };
  const confirm = h('button', { type: 'button', class: 'gp-tool check', onclick: submit }, words.check);
  shell.tools.append(confirm);
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || shell.blocked || event.target instanceof HTMLSelectElement) return;
    const digit = Number(event.key);
    if (digit >= 1 && digit <= LEVELS[level].colors) put(digit - 1);
    else if (event.key === 'Backspace') {
      const last = draft[slot] !== null ? slot : draft.findLastIndex((c) => c !== null);
      if (last < 0) return;
      draft[last] = null;
      slot = last;
      render();
    } else if (event.key === 'Enter' && !(event.target instanceof HTMLButtonElement)) submit();
    else return;
    event.preventDefault();
  });
  shell.button('newGame', 'restart', start);
  shell.select('difficulty', (Object.keys(LEVELS) as Level[]).map((value) => ({ value, text: t(value) })), level, (value) => {
    level = value as Level;
    start();
  });
  start();
};
export { css };
export default main;
