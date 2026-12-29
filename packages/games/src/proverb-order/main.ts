import { desk } from '../desk/desk.ts';
import { box, lives, tap, text } from '../desk/part.ts';
import { act, done, HEARTS, make, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { say: 'Tap the words in the right order.', next: 'Next saying', solved: 'Sayings', was: 'The saying was:' },
  zh: { say: '按正确的顺序点字。', next: '下一句', solved: '已完成', was: '原句是：' },
  ja: { say: '正しい順番にタップしましょう。', next: '次のことわざ', solved: 'できた数', was: '正解：' },
  es: { say: 'Toca las palabras en el orden correcto.', next: 'Otro refrán', solved: 'Refranes', was: 'El refrán era:' },
  pt: { say: 'Toque nas palavras na ordem certa.', next: 'Outro ditado', solved: 'Ditados', was: 'O ditado era:' },
};
const game = desk<State>({
  width: 360, height: 480, make, act, css: style, words,
  stats: (s, w) => [['solved', s.solved, w.solved]],
  detail: (s, w) => `${w.was} ${s.parts.join(s.parts.some((p) => p.length > 1) && /^[\u0000-\u024f\s]+$/.test(s.parts.join(' ')) ? ' ' : '')}`,
  key: (s, key) => (done(s) && (key === 'Enter' || key === ' ') ? 'next' : undefined),
  view: (s, w) => [
    lives(s.hearts, HEARTS),
    text('note', done(s) ? '' : w.say),
    box(`paper${done(s) ? ' full' : ''}`, [...s.used.map((i) => text('piece', s.mix[i])), ...(done(s) ? [] : [text('piece gap', '…')])]),
    done(s) ? tap('next', w.next, 'go') : box('mix', s.mix.map((p, i) => tap(`w${i}`, p, `tile${s.wrong === i ? ' bad' : ''}`, { off: s.used.includes(i) || s.over }))),
  ],
});

export default game.default;
export const { css } = game;
