import { desk } from '../desk/desk.ts';
import { art, box, die, row, tap, text } from '../desk/part.ts';
import { act, goal, JUMPS, land, make, tick, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { you: 'You', them: 'Computer', roll: 'Roll two dice', pick: 'Choose the die you want to walk.', theirs: 'The computer is choosing.', yours: 'Your turn.', to: 'to' },
  zh: { you: '你', them: '电脑', roll: '掷两个骰子', pick: '选一个骰子的点数来走。', theirs: '电脑正在选择。', yours: '轮到你了。', to: '到' },
  ja: { you: 'あなた', them: 'コンピューター', roll: '2つ振る', pick: '進みたいほうの目を選びます。', theirs: 'コンピューターが選んでいます。', yours: 'あなたの番です。', to: '行き先' },
  es: { you: 'Tú', them: 'Computadora', roll: 'Tirar dos dados', pick: 'Elige el dado que quieres avanzar.', theirs: 'La computadora elige.', yours: 'Tu turno.', to: 'a la' },
  pt: { you: 'Você', them: 'Computador', roll: 'Rolar dois dados', pick: 'Escolha o dado que quer andar.', theirs: 'O computador está escolhendo.', yours: 'Sua vez.', to: 'até a' },
};
const C = 34;
export const place = (n: number): [number, number] => {
  if (!n) return [-0.2 * C + 4, 10 * C - 12];
  const r = Math.floor((n - 1) / 10);
  const c = (n - 1) % 10;
  return [(r % 2 ? 9 - c : c) * C + C / 2, (9 - r) * C + C / 2];
};
const FIELD = ['#fbe9c6', '#f6d69a', '#cfe8d0', '#bcdcf0'];
const SKIN = ['#4f9d4a', '#b5539a', '#d1662f', '#3f7fc4', '#8d6b2f', '#c43f4f', '#5b58b8', '#2f8f86', '#7a9a2c'];
const board = (() => {
  let out = '';
  for (let n = 1; n <= 100; n++) {
    const [x, y] = place(n);
    out += `<rect x="${x - C / 2}" y="${y - C / 2}" width="${C}" height="${C}" fill="${FIELD[(n * 7 + Math.floor((n - 1) / 10)) % 4]}"/><text x="${x - C / 2 + 3}" y="${y - C / 2 + 10}" font-size="9" fill="#55606a">${n}</text>`;
  }
  let k = 0;
  for (const [from, to] of Object.entries(JUMPS)) {
    const [a, b] = [place(Number(from)), place(to)];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const d = Math.hypot(dx, dy);
    const [nx, ny] = [-dy / d, dx / d];
    if (to > Number(from)) {
      const rail = (w: number) => `<path d="M${a[0] + nx * w} ${a[1] + ny * w}L${b[0] + nx * w} ${b[1] + ny * w}" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"/>`;
      let steps = '';
      for (let q = 8; q < d - 4; q += 11) steps += `<path d="M${a[0] + (dx / d) * q + nx * 6} ${a[1] + (dy / d) * q + ny * 6}L${a[0] + (dx / d) * q - nx * 6} ${a[1] + (dy / d) * q - ny * 6}" stroke="#b67a3c" stroke-width="2.500"/>`;
      out += steps + rail(6) + rail(-6);
    } else {
      const color = SKIN[k++ % SKIN.length];
      let path = `M${a[0]} ${a[1]}`;
      const turns = Math.max(2, Math.round(d / 45));
      for (let i = 0; i < turns; i++) {
        const [m, e] = [(i + 0.5) / turns, (i + 1) / turns];
        const w = (i % 2 ? -1 : 1) * 17;
        path += `Q${a[0] + dx * m + nx * w} ${a[1] + dy * m + ny * w} ${a[0] + dx * e} ${a[1] + dy * e}`;
      }
      out += `<path d="${path}" fill="none" stroke="#0004" stroke-width="9" stroke-linecap="round" transform="translate(1 2)"/><path d="${path}" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round"/><path d="${path}" fill="none" stroke="#fff6" stroke-width="2" stroke-dasharray="4 7"/><circle cx="${a[0]}" cy="${a[1]}" r="7.500" fill="${color}"/><circle cx="${a[0] - 3}" cy="${a[1] - 2}" r="2.200" fill="#fff"/><circle cx="${a[0] + 3}" cy="${a[1] - 2}" r="2.200" fill="#fff"/><circle cx="${a[0] - 3}" cy="${a[1] - 2}" r="1" fill="#111"/><circle cx="${a[0] + 3}" cy="${a[1] - 2}" r="1" fill="#111"/>`;
    }
  }
  return out;
})();
const game = desk<State>({
  width: 360, height: 520, make, act, tick, css: style, words, levels: true, unit: 'streak',
  stats: (s, w) => [['you', s.at[0], w.you], ['computer', s.at[1], w.them]],
  detail: (s, w) => `${w.you} ${s.at[0]} : ${s.at[1]} ${w.them}`,
  key: (s, key) => (key === ' ' || key === 'Enter' ? 'roll' : key === 'ArrowLeft' || key === '1' ? 'd0' : key === 'ArrowRight' || key === '2' ? 'd1' : undefined),
  view(s, w) {
    const pawn = (i: number) => {
      const [x, y] = place(s.at[i]);
      const aside = s.at[0] === s.at[1] ? (i ? 7 : -7) : 0;
      return art(`pawn p${i}`, '0 0 24 30', '<path d="M12 2a6 6 0 0 1 3.500 10.800C17 18 19 21 21 27H3c2-6 4-9 5.500-14.200A6 6 0 0 1 12 2Z" fill="currentColor" stroke="#fff" stroke-width="1.800"/>', { style: `left:${x + aside}px;top:${y}px` });
    };
    return [
      box('field', [art('art', '0 0 340 340', board), pawn(1), pawn(0)]),
      text('note', s.turn ? w.theirs : s.dice.length ? w.pick : w.yours),
      s.dice.length
        ? row(...s.dice.map((d, i) => box('way', [die(d, { act: `d${i}`, c: 'die', off: !!s.turn }), text('note', s.turn ? '' : `${w.to} ${goal(land(s.at[0], d))}`)])))
        : row(tap('roll', w.roll, 'go', { off: !!s.turn || s.slide })),
    ];
  },
});

export default game.default;
export const { css } = game;
