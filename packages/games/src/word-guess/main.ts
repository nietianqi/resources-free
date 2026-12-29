import { desk } from '../desk/desk.ts';
import { art, box, tap, text } from '../desk/part.ts';
import { act, make, PETALS, type State } from './logic.ts';
import style from './style.css?inline';

const words = {
  en: { next: 'Next word', theme: 'Theme', was: 'The word was', found: 'words' },
  zh: { next: '下一个词', theme: '主题', was: '答案是', found: '个词' },
  ja: { next: '次のことば', theme: 'テーマ', was: '答え：', found: '語' },
  es: { next: 'Otra palabra', theme: 'Tema', was: 'La palabra era', found: 'palabras' },
  pt: { next: 'Outra palavra', theme: 'Tema', was: 'A palavra era', found: 'palavras' },
};
/** A daisy that loses a petal with each wrong letter. */
const flower = (left: number): string => {
  let out = '<rect y="176" width="300" height="24" fill="#5f9a4f"/><path d="M150 84C146 120 156 150 150 186" stroke="#3d7a3a" stroke-width="7" fill="none"/><path d="M151 146c18-22 38-20 48-14-12 14-30 20-48 14Z" fill="#4c8f46"/>';
  for (let i = 0; i < PETALS; i++) {
    const a = (i / PETALS) * 360;
    out += i < left ? `<ellipse cx="150" cy="38" rx="15" ry="27" fill="#fff" stroke="#d9dfe6" transform="rotate(${a} 150 78)"/>` : `<ellipse cx="${40 + ((i * 83) % 220)}" cy="182" rx="17" ry="7" fill="#fff" stroke="#d9dfe6" transform="rotate(${(i * 37) % 30} ${40 + ((i * 83) % 220)} 182)"/>`;
  }
  const smile = left > 4 ? 'M140 84q10 10 20 0' : left > 2 ? 'M141 87h18' : 'M140 91q10-9 20 0';
  return `${out}<circle cx="150" cy="78" r="21" fill="#ffc933"/><circle cx="143" cy="73" r="2.500" fill="#4a3307"/><circle cx="157" cy="73" r="2.500" fill="#4a3307"/><path d="${smile}" fill="none" stroke="#4a3307" stroke-width="2.500" stroke-linecap="round"/>`;
};
const game = desk<State>({
  width: 360, height: 540, make, act, css: style, words,
  detail: (s, w) => `${w.was} ${s.word}. ${s.score} ${w.found}`,
  key: (s, key) => (s.solved ? (key === 'Enter' || key === ' ' ? 'next' : undefined) : s.keys.includes(key.toUpperCase()) ? `k${key.toUpperCase()}` : undefined),
  view: (s, w) => [
    art('sky', '0 0 300 200', flower(PETALS - s.bad), { label: `${PETALS - s.bad}/${PETALS}` }),
    text('note', `${w.theme}: ${s.theme}`),
    box(`word${s.word.length > 9 ? ' long' : ''}`, [...s.word].map((c) => text(`slot${s.over && !s.tried.includes(c) ? ' miss' : ''}`, s.tried.includes(c) || s.over ? c : ''))),
    s.solved ? tap('next', w.next, 'go') : box(`keys${s.keys.length > 26 ? ' wide' : ''}`, s.keys.map((k) => tap(`k${k}`, k, `key${s.tried.includes(k) ? (s.word.includes(k) ? ' good' : ' gone') : ''}`, { off: s.tried.includes(k) || s.over }))),
  ],
});

export default game.default;
export const { css } = game;
