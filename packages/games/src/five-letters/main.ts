import { desk } from '../desk/desk.ts';
import { box, row, tap, text } from '../desk/part.ts';
import { act, known, make, marks, TRIES, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { ok: 'Check', back: '⌫', was: 'The word was', tries: 'Tries', erase: 'Erase' },
  zh: { ok: '验证', back: '⌫', was: '答案是', tries: '次数', erase: '删除' },
  ja: { ok: '判定', back: '⌫', was: '答え：', tries: '回数', erase: '消す' },
  es: { ok: 'Probar', back: '⌫', was: 'La palabra era', tries: 'Intentos', erase: 'Borrar' },
  pt: { ok: 'Testar', back: '⌫', was: 'A palavra era', tries: 'Tentativas', erase: 'Apagar' },
};
const LOOK = ['none', 'near', 'exact'];
const KEYS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const game = desk<State>({
  width: 370, height: 560, make, act, css: style, words, unit: 'streak',
  stats: (s, w) => [['tries', `${Math.min(TRIES, s.rows.length + 1)}/${TRIES}`, w.tries]],
  detail: (s, w) => (s.won ? `${s.word} · ${w.tries}: ${s.rows.length}` : `${w.was} ${s.word}`),
  key: (s, key) => (key === 'Enter' ? 'enter' : key === 'Backspace' ? 'back' : s.keys.includes(key.toUpperCase()) ? `k${key.toUpperCase()}` : undefined),
  view(s, w, lang) {
    const size = s.word.length;
    const info = known(s);
    const latin = lang !== 'zh' && lang !== 'ja';
    const key = (k: string) => tap(`k${k}`, k, `key ${k in info ? LOOK[info[k]] : ''}`);
    return [
      box('grid', Array.from({ length: TRIES }, (_, r) => box('line', Array.from({ length: size }, (__, i) => {
        const guess = s.rows[r];
        if (guess) return text(`cell ${LOOK[marks(s.word, guess)[i]]}`, guess[i]);
        return text(`cell${r === s.rows.length && !s.over ? ' now' : ''}`, r === s.rows.length ? s.draft[i] ?? '' : '');
      })))),
      latin ? box('board', KEYS.map((line, i) => box('keys', [...(i === 1 && lang === 'es' ? `${line}Ñ` : line)].map(key))))
        : box('signs', s.keys.map(key)),
      row(tap('back', w.back, 'soft', { off: !s.draft || s.over, label: w.erase }), tap('enter', w.ok, 'go', { off: s.draft.length < size || s.over })),
    ];
  },
});

export default game.default;
export const { css } = game;
