import { desk } from '../desk/desk.ts';
import { box, clock, row, tap, text } from '../desk/part.ts';
import { act, make, OPS, SECONDS, show, tick, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { skip: 'Show and skip', undo: 'Undo', say: 'Number, sign, number. Use all four to make 24.' },
  zh: { skip: '看答案并跳过', undo: '撤销', say: '先点数，再点符号，再点数。四个数都要用上。' },
  ja: { skip: '答えを見て次へ', undo: '戻す', say: '数、記号、数の順にタップ。4つ全部使います。' },
  es: { skip: 'Ver y saltar', undo: 'Deshacer', say: 'Número, signo, número. Usa los cuatro para llegar a 24.' },
  pt: { skip: 'Ver e pular', undo: 'Desfazer', say: 'Número, sinal, número. Use os quatro para chegar a 24.' },
};
const game = desk<State>({
  width: 360, height: 500, make, act, tick, css: style, words, timed: true, levels: true,
  key: (_, key) => (/^[1-4]$/.test(key) ? `c${Number(key) - 1}` : '+-*/'.includes(key) ? `o${'+-*/'.indexOf(key)}` : key === 'Backspace' ? 'undo' : undefined),
  view: (s, w) => [
    clock(s.left / SECONDS),
    text('note', s.seen || w.say),
    box('cards', s.now.map((v, i) => tap(`c${i}`, v ? show(v) : '', `number${s.pick === i ? ' held' : ''}${v ? '' : ' empty'}`, { off: !v || s.over }))),
    box('ops', OPS.map((op, i) => tap(`o${i}`, op, `op${s.op === op ? ' held' : ''}`, { off: s.pick < 0 || s.over }))),
    row(tap('undo', w.undo, 'soft', { off: !s.past.length || s.over }), tap('skip', w.skip, 'soft', { off: s.over })),
  ],
});

export default game.default;
export const { css } = game;
