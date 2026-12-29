import { desk } from '../desk/desk.ts';
import { box, tap, text } from '../desk/part.ts';
import { act, make, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { find: 'Find', slips: 'Wrong taps' },
  zh: { find: '请找', slips: '点错' },
  ja: { find: 'さがす数', slips: 'まちがい' },
  es: { find: 'Busca', slips: 'Errores' },
  pt: { find: 'Ache', slips: 'Erros' },
};
const game = desk<State>({
  width: 360, height: 460, make, act, css: style, words, levels: true, unit: 'time', timed: true, fast: true,
  stats: (s, w) => [['slips', s.slips, w.slips]],
  view: (s, w) => [
    box('find', [text('note', w.find), text('big', Math.min(s.next, s.list.length))]),
    box(`grid s${s.size}`, s.list.map((n, i) => tap(`g${i}`, n, `num k${(n * 7) % 5}${n < s.next ? ' gone' : ''}${s.wrong === i ? ' bad' : ''}`, { off: s.over }))),
  ],
});

export default game.default;
export const { css } = game;
