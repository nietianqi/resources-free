import { desk } from '../desk/desk.ts';
import { art, box, lives, tap, text } from '../desk/part.ts';
import { act, HEARTS, make, tick, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { show: 'How many ladybugs are there?', beetle: 'Count only the red ladybugs!', ask: 'How many did you see?', good: 'Correct!', was: 'There were' },
  zh: { show: '有多少只瓢虫？', beetle: '只数红色的瓢虫！', ask: '你看到了几只？', good: '答对了！', was: '正确数量：' },
  ja: { show: 'テントウムシは何匹？', beetle: '赤いテントウムシだけ数えます！', ask: '何匹いましたか？', good: '正解！', was: '正解は' },
  es: { show: '¿Cuántas mariquitas hay?', beetle: '¡Cuenta solo las rojas!', ask: '¿Cuántas viste?', good: '¡Correcto!', was: 'Había' },
  pt: { show: 'Quantas joaninhas há?', beetle: 'Conte só as vermelhas!', ask: 'Quantas você viu?', good: 'Certo!', was: 'Havia' },
};
const bug = (x: number, y: number, r: number, red: boolean, turn: number) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn}) scale(${(r / 10).toFixed(2)})"><circle cx="0" cy="-8" r="5" fill="#1d1d22"/><ellipse rx="9.500" ry="10" fill="${red ? '#e03a35' : '#3f6fae'}"/><path d="M0-10V10" stroke="#1d1d22" stroke-width="1.600"/><circle cx="-4.500" cy="-3" r="2" fill="#1d1d22"/><circle cx="4.500" cy="-3" r="2" fill="#1d1d22"/><circle cx="-4" cy="4" r="2" fill="#1d1d22"/><circle cx="4" cy="4" r="2" fill="#1d1d22"/></g>`;
const LEAF = '<rect width="340" height="260" rx="16" fill="#7fb45c"/><path d="M0 130H340M60 130L20 20M130 130L90 0M200 130L170 0M270 130L250 10M70 130L30 240M140 130L110 260M210 130L190 260M280 130L265 250" stroke="#6ba04b" stroke-width="4" fill="none"/>';
const game = desk<State>({
  width: 360, height: 480, make, act, tick, css: style, words, timed: true,
  stats: (s) => [['level', s.stage]],
  key: (_, key) => (/^[1-4]$/.test(key) ? `a${Number(key) - 1}` : undefined),
  view(s, w) {
    const mixed = s.dots.length > s.count;
    const bugs = s.phase === 'ask' ? '<text x="170" y="155" text-anchor="middle" font-size="76" font-weight="800" fill="#ffffffb0">?</text>' : s.dots.map((d, i) => bug(d.x, d.y, d.r, d.kind === 0, (i * 67) % 360)).join('');
    return [
      lives(s.hearts, HEARTS),
      text('note', s.phase === 'show' ? (mixed ? w.beetle : w.show) : s.phase === 'ask' ? w.ask : s.four[s.picked] === s.count ? w.good : `${w.was} ${s.count}.`),
      art('leaf', '0 0 340 260', LEAF + bugs),
      box('four', s.four.map((n, i) => tap(`a${i}`, n, `choice${s.phase === 'seen' && n === s.count ? ' good' : s.picked === i ? ' bad' : ''}`, { off: s.phase !== 'ask' }))),
    ];
  },
});

export default game.default;
export const { css } = game;
