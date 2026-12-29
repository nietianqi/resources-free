import { desk } from '../desk/desk.ts';
import { box, clock, row, tap, text } from '../desk/part.ts';
import { act, factor, make, SECONDS, tick, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { yes: 'True', no: 'False', right: 'correct', run: 'in a row' },
  zh: { yes: '对', no: '错', right: '答对', run: '连对' },
  ja: { yes: '正しい', no: 'まちがい', right: '正解', run: '連続' },
  es: { yes: 'Verdadero', no: 'Falso', right: 'correctas', run: 'seguidas' },
  pt: { yes: 'Verdadeiro', no: 'Falso', right: 'certas', run: 'seguidas' },
};
const game = desk<State>({
  width: 360, height: 420, make, act, tick, css: style, words, timed: true, levels: true,
  detail: (s, w) => `${s.right}/${s.asked} ${w.right}`,
  key: (_, key) => (key === 'ArrowLeft' || key === 'f' ? 'no' : key === 'ArrowRight' || key === 't' ? 'yes' : undefined),
  view: (s, w) => [
    clock(s.left / SECONDS),
    text('note', `${s.run} ${w.run} · ×${factor(s)}`),
    box(`slate ${s.last}`, [text('sum', s.text), text('sum', `= ${s.shown}`)]),
    row(tap('no', w.no, 'answer no', { off: s.over }), tap('yes', w.yes, 'answer yes', { off: s.over })),
  ],
});

export default game.default;
export const { css } = game;
