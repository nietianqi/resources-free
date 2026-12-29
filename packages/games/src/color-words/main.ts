import { desk } from '../desk/desk.ts';
import { box, clock, tap, text } from '../desk/part.ts';
import { act, make, SECONDS, tick, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { c0: 'Red', c1: 'Blue', c2: 'Green', c3: 'Yellow', c4: 'Purple', c5: 'Black', ink: 'Which color do the letters have?', word: 'Which color does the word name?', right: 'correct' },
  zh: { c0: '红色', c1: '蓝色', c2: '绿色', c3: '黄色', c4: '紫色', c5: '黑色', ink: '字是什么颜色？', word: '写的是哪种颜色？', right: '答对' },
  ja: { c0: 'あか', c1: 'あお', c2: 'みどり', c3: 'きいろ', c4: 'むらさき', c5: 'くろ', ink: '文字の色は？', word: '書いてある色は？', right: '正解' },
  es: { c0: 'Rojo', c1: 'Azul', c2: 'Verde', c3: 'Amarillo', c4: 'Morado', c5: 'Negro', ink: '¿De qué color son las letras?', word: '¿Qué color dice la palabra?', right: 'correctas' },
  pt: { c0: 'Vermelho', c1: 'Azul', c2: 'Verde', c3: 'Amarelo', c4: 'Roxo', c5: 'Preto', ink: 'De que cor são as letras?', word: 'Que cor a palavra diz?', right: 'certas' },
};
const INK = ['#d92f3a', '#1f66d0', '#1f8f48', '#dba100', '#8b3fc4', '#1b1b22'];
const game = desk<State>({
  width: 360, height: 440, make, act, tick, css: style, words, timed: true,
  detail: (s, w) => `${s.right}/${s.asked} ${w.right}`,
  key: (_, key) => (/^[1-4]$/.test(key) ? `a${Number(key) - 1}` : undefined),
  view: (s, w) => [
    clock(s.left / SECONDS),
    text(`ask${s.byWord ? ' word' : ''}`, s.byWord ? w.word : w.ink),
    box(`paper ${s.last}`, [text('print', w[`c${s.word}`], { style: `color:${INK[s.ink]}` })]),
    box('four', s.order.map((c, i) => tap(`a${i}`, w[`c${c}`], 'choice', { off: s.over }))),
  ],
});

export default game.default;
export const { css } = game;
