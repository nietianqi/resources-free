import { desk } from '../desk/desk.ts';
import { box, pad, tap, text } from '../desk/part.ts';
import { act, index, make, wrong, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { say: 'Each brick is the sum of the two below it.', erase: 'Erase' },
  zh: { say: '每块砖等于下面两块之和。', erase: '删除' },
  ja: { say: 'どの石も、下の2つを足した数です。', erase: '消す' },
  es: { say: 'Cada ladrillo es la suma de los dos de abajo.', erase: 'Borrar' },
  pt: { say: 'Cada tijolo é a soma dos dois de baixo.', erase: 'Apagar' },
};
const game = desk<State>({
  width: 370, height: 520, make, act, css: style, words, levels: true, unit: 'time',
  key: (s, key) => (/^\d$/.test(key) ? `n${key}` : key === 'Backspace' ? 'back' : key === 'Tab' ? undefined : key.startsWith('Arrow') ? `b${step(s, key)}` : undefined),
  view: (s, w) => [
    text('note', w.say),
    box(`pyramid r${s.rows}`, Array.from({ length: s.rows }, (_, r) => box('course', Array.from({ length: r + 1 }, (__, i) => {
      const n = index(r, i);
      return s.given[n] ? text('brick', s.at[n]!) : tap(`b${n}`, s.at[n] ?? '', `brick open${s.pick === n && !s.over ? ' held' : ''}${wrong(s, n) ? ' wrong' : ''}`, { label: String(s.at[n] ?? '?') });
    })))),
    pad([tap('back', '⌫', 'key wide', { label: w.erase })]),
  ],
});
/** The next free brick in reading order. */
const step = (s: State, key: string): number => {
  const free = s.given.map((g, i) => (g ? -1 : i)).filter((i) => i >= 0);
  const at = free.indexOf(s.pick) + (key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1);
  return free[(at + free.length) % free.length];
};

export default game.default;
export const { css } = game;
