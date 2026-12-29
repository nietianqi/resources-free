import { desk } from '../desk/desk.ts';
import { box, die, row, tap, text } from '../desk/part.ts';
import { act, make, need, ROUNDS, single, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { two: 'Roll two dice', one: 'Roll one die', pick: 'Shut numbers that add up to', none: 'No numbers fit. This round brings', full: 'The box is shut! This round brings', next: 'Next round', start: 'Roll the dice.' },
  zh: { two: '掷两个骰子', one: '掷一个骰子', pick: '关上几个数，加起来等于', none: '没有合适的数，本轮得分', full: '全部关上了！本轮得分', next: '下一轮', start: '请掷骰子。' },
  ja: { two: '2つ振る', one: '1つ振る', pick: '合計がこの数になる札を閉じる：', none: '合う札がありません。この回の得点', full: '全部閉じました！この回の得点', next: '次の回へ', start: 'サイコロを振りましょう。' },
  es: { two: 'Tirar dos dados', one: 'Tirar un dado', pick: 'Cierra números que sumen', none: 'Ningún número sirve. Esta ronda da', full: '¡Caja cerrada! Esta ronda da', next: 'Otra ronda', start: 'Tira los dados.' },
  pt: { two: 'Rolar dois dados', one: 'Rolar um dado', pick: 'Feche números que somem', none: 'Nenhum número serve. A rodada rende', full: 'Caixa fechada! A rodada rende', next: 'Outra rodada', start: 'Role os dados.' },
};
const game = desk<State>({
  width: 360, height: 460, make, act, css: style, words,
  stats: (s) => [['level', `${s.round}/${ROUNDS}`]],
  key: (s, key) => (/^[1-9]$/.test(key) ? `t${key}` : key === ' ' || key === 'Enter' ? (s.stuck ? 'next' : 'roll') : undefined),
  view: (s, w) => [
    box('wood', [
      box('flaps', s.open.map((open, i) => tap(`t${i + 1}`, i + 1, `flap${open ? '' : ' shut'}${s.pick.includes(i + 1) ? ' held' : ''}`, { off: !open || !s.dice.length || s.stuck }))),
      box('felt', s.dice.length ? s.dice.map((d) => die(d)) : [text('note', w.start)]),
    ]),
    text('note', s.stuck ? `${s.list.at(-1) === 60 ? w.full : w.none} ${s.list.at(-1)}.` : s.dice.length ? `${w.pick} ${need(s)}` : ''),
    s.stuck ? row(tap('next', w.next, 'go', { off: s.over })) : row(...(single(s) ? [tap('one', w.one, 'soft', { off: !!s.dice.length })] : []), tap('roll', w.two, 'go', { off: !!s.dice.length })),
    box('rounds', Array.from({ length: ROUNDS }, (_, i) => text(`round${i + 1 === s.round ? ' on' : ''}`, s.list[i] ?? '–'))),
  ],
});

export default game.default;
export const { css } = game;
