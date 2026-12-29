import { desk } from '../desk/desk.ts';
import { box, clock, lives, pad, tap, text } from '../desk/part.ts';
import { act, HEARTS, make, tick, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { look: 'Remember this number.', type: 'Which number was it?', good: 'Correct! Now one digit more.', bad: 'Not quite. The same length again.', next: 'Next number', erase: 'Erase', digits: 'Longest number' },
  zh: { look: '记住这个数。', type: '刚才的数是多少？', good: '答对了！下一个多一位。', bad: '不对，再来一次同样长度。', next: '下一个数', erase: '删除', digits: '最长位数' },
  ja: { look: 'この数を覚えましょう。', type: '数を入力してください。', good: '正解！次は1けた増えます。', bad: 'ちがいます。同じけた数でもう一度。', next: '次の数', erase: '消す', digits: '最長けた数' },
  es: { look: 'Recuerda este número.', type: '¿Qué número era?', good: '¡Correcto! Ahora una cifra más.', bad: 'No era ese. Otra vez el mismo largo.', next: 'Otro número', erase: 'Borrar', digits: 'Número más largo' },
  pt: { look: 'Memorize este número.', type: 'Qual era o número?', good: 'Certo! Agora um algarismo a mais.', bad: 'Não era esse. De novo com o mesmo tamanho.', next: 'Outro número', erase: 'Apagar', digits: 'Número mais longo' },
};
const game = desk<State>({
  width: 360, height: 440, make, act, tick, css: style, words, timed: true,
  detail: (s, w) => `${s.digits} · ${w.digits}: ${s.score}`,
  key: (s, key) => (s.phase === 'seen' ? (key === 'Enter' || key === ' ' ? 'next' : undefined) : /^\d$/.test(key) ? `n${key}` : key === 'Backspace' ? 'back' : undefined),
  view(s, w) {
    const small = s.digits.length > 11 ? ' tiny' : s.digits.length > 8 ? ' small' : '';
    return [
      lives(s.hearts, HEARTS),
      text('note', s.phase === 'show' ? w.look : s.phase === 'type' ? w.type : s.good ? w.good : w.bad),
      box(`screen${small}${s.phase === 'seen' ? (s.good ? ' right' : ' wrong') : ''}`, s.phase === 'show' ? [text('digits', s.digits), clock(s.wait / s.time)]
        : s.phase === 'type' ? [text('digits', s.typed.padEnd(s.digits.length, '·'))]
          : [text('digits', s.digits), text('typed', s.good ? '✓' : s.typed)]),
      s.phase === 'seen' ? tap('next', w.next, 'go', { off: s.over }) : pad([tap('back', '⌫', 'key wide', { label: w.erase })]),
    ];
  },
});

export default game.default;
export const { css } = game;
