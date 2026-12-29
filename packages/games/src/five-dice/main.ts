import { desk } from '../desk/desk.ts';
import { art, box, die, dots, row, tap, text, type Part } from '../desk/part.ts';
import { act, make, points, ROUNDS, upper, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { roll: 'Roll', left: 'rolls left', keep: 'Tap dice to keep them, then roll again or fill a line.', bonus: 'Bonus 35 from 63', c6: '3 alike', c7: '4 alike', c8: 'Full house', c9: '4 in a row', c10: '5 in a row', c11: '5 alike', c12: 'Any dice' },
  zh: { roll: '掷骰子', left: '次机会', keep: '点骰子可以保留，再掷一次或选一行计分。', bonus: '满 63 分加 35', c6: '三个相同', c7: '四个相同', c8: '葫芦', c9: '四连顺', c10: '五连顺', c11: '五个相同', c12: '任意点数' },
  ja: { roll: '振る', left: '回残り', keep: '残すサイコロをタップ。もう一度振るか、欄を選びます。', bonus: '63点で35点追加', c6: '同じ目3つ', c7: '同じ目4つ', c8: 'フルハウス', c9: '4つ続き', c10: '5つ続き', c11: '同じ目5つ', c12: '目の合計' },
  es: { roll: 'Tirar', left: 'tiros quedan', keep: 'Toca los dados que guardas; tira otra vez o llena una línea.', bonus: '35 extra desde 63', c6: '3 iguales', c7: '4 iguales', c8: 'Full', c9: '4 seguidos', c10: '5 seguidos', c11: '5 iguales', c12: 'Suma libre' },
  pt: { roll: 'Rolar', left: 'jogadas restantes', keep: 'Toque nos dados que quer guardar; role de novo ou preencha uma linha.', bonus: '35 extras a partir de 63', c6: '3 iguais', c7: '4 iguais', c8: 'Full house', c9: '4 seguidos', c10: '5 seguidos', c11: '5 iguais', c12: 'Soma livre' },
};
const game = desk<State>({
  width: 360, height: 560, make, act, css: style, words,
  stats: (s) => [['level', `${Math.min(ROUNDS, s.card.filter((v) => v >= 0).length + 1)}/${ROUNDS}`]],
  key: (s, key) => (key === ' ' || key === 'Enter' ? 'roll' : /^[1-5]$/.test(key) ? `d${Number(key) - 1}` : undefined),
  view(s, w) {
    const rolled = s.left < 3;
    const line = (i: number): Part => {
      const set = s.card[i] >= 0;
      const now = rolled ? points(s.dice, i) : 0;
      return tap(`c${i}`, '', `line${set ? ' set' : rolled && now ? ' can' : ''}`, { off: set || !rolled, label: `${i < 6 ? i + 1 : w[`c${i}`]}: ${set ? s.card[i] : now}` });
    };
    const fill = (i: number): Part => ({ ...line(i), t: undefined, kids: [i < 6 ? art('mini', '0 0 100 100', dots(i + 1)) : text('name', w[`c${i}`]), text('value', s.card[i] >= 0 ? s.card[i] : rolled ? points(s.dice, i) : '')] });
    return [
      row(...s.dice.map((d, i) => die(d, { act: `d${i}`, c: `die${s.keep[i] ? ' keep' : ''}`, off: !rolled || !s.left }))),
      text('note', rolled ? w.keep : `3 ${w.left}`),
      tap('roll', `${w.roll} (${s.left})`, 'go', { off: !s.left }),
      box('card', [box('half', [...Array.from({ length: 6 }, (_, i) => fill(i)), text('bonus', `${w.bonus}: ${upper(s.card)}`)]), box('half', Array.from({ length: 7 }, (_, i) => fill(i + 6)))]),
    ];
  },
});

export default game.default;
export const { css } = game;
