import { desk } from '../desk/desk.ts';
import { box, clock, row, tap, text } from '../desk/part.ts';
import { act, make, SECONDS, tick, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { theme: 'Theme', skip: 'Skip (−5 s)', erase: 'Erase', it: 'That was', found: 'words', points: 'points' },
  zh: { theme: '主题', skip: '跳过（−5 秒）', erase: '删除', it: '刚才的答案：', found: '个词', points: '分' },
  ja: { theme: 'テーマ', skip: 'とばす（−5秒）', erase: '消す', it: '正解：', found: '語', points: '点' },
  es: { theme: 'Tema', skip: 'Saltar (−5 s)', erase: 'Borrar', it: 'Era', found: 'palabras', points: 'puntos' },
  pt: { theme: 'Tema', skip: 'Pular (−5 s)', erase: 'Apagar', it: 'Era', found: 'palavras', points: 'pontos' },
};
const game = desk<State>({
  width: 370, height: 430, make, act, tick, css: style, words, timed: true,
  stats: (s, w) => [['words', s.words, w.found[0].toUpperCase() + w.found.slice(1)]],
  detail: (s, w) => `${s.words} ${w.found}, ${s.score} ${w.points}`,
  key(s, key) {
    if (key === 'Backspace') return 'back';
    const at = s.mix.findIndex((c, i) => c === key.toUpperCase() && !s.pick.includes(i));
    return at < 0 ? undefined : `l${at}`;
  },
  view: (s, w) => [
    clock(s.left / SECONDS),
    text('note', s.skipped ? `${w.it} ${s.skipped}` : ''),
    text('theme', `${w.theme}: ${s.theme}`),
    box('line', [...s.word].map((_, i) => text('slot', s.pick[i] === undefined ? '' : s.mix[s.pick[i]]))),
    box('line', s.mix.map((c, i) => tap(`l${i}`, c, 'stone', { off: s.pick.includes(i) || s.over }))),
    row(tap('back', w.erase, 'soft', { off: !s.pick.length || s.over }), tap('skip', w.skip, 'soft', { off: s.over })),
  ],
});

export default game.default;
export const { css } = game;
