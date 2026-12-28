/** Drawn faces for the 34 kinds of tiles, on a field of 60 by 78. */
const RED = '#c8322b';
const GREEN = '#1f8a4c';
const BLUE = '#2458a8';
const SPOTS: [number, number][][] = [
  [[30, 39]], [[30, 21], [30, 57]], [[15, 18], [30, 39], [45, 60]], [[18, 22], [42, 22], [18, 56], [42, 56]], [[16, 18], [44, 18], [30, 39], [16, 60], [44, 60]],
  [[18, 17], [42, 17], [18, 40], [42, 40], [18, 62], [42, 62]], [[13, 14], [30, 21], [47, 28], [18, 46], [42, 46], [18, 65], [42, 65]],
  [[18, 13], [42, 13], [18, 30], [42, 30], [18, 48], [42, 48], [18, 65], [42, 65]], [[13, 16], [30, 16], [47, 16], [13, 39], [30, 39], [47, 39], [13, 62], [30, 62], [47, 62]],
];
const NUMERALS = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
const HONOURS: [string, string][] = [['東', BLUE], ['南', BLUE], ['西', BLUE], ['北', BLUE], ['中', RED], ['發', GREEN]];

const text = (value: string, y: number, size: number, colour: string) => `<text x="30" y="${y}" text-anchor="middle" font-size="${size}" font-weight="700" font-family="'Noto Serif CJK SC','Songti SC','Yu Mincho',SimSun,serif" fill="${colour}">${value}</text>`;
export function face(kind: number): string {
  const n = kind % 9;
  // A small figure in the corner helps players who do not read the characters.
  const figure = `<text x="4" y="13" font-size="13" font-weight="700" font-family="system-ui,sans-serif" fill="#6a6152">${n + 1}</text>`;
  if (kind < 9) {
    const r = [19, 14, 10.5, 10.5, 9.5, 9.5, 8, 7.5, 7.5][n];
    return SPOTS[n].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${[BLUE, GREEN, RED][n === 0 ? 2 : i % 3]}"/><circle cx="${x}" cy="${y}" r="${r * 0.62}" fill="#fffdf2"/><circle cx="${x}" cy="${y}" r="${r * 0.34}" fill="${[BLUE, GREEN, RED][n === 0 ? 1 : i % 3]}"/>`).join('');
  }
  if (kind < 18) {
    const long = [44, 28, 18, 26, 19, 18, 15, 14, 17][n];
    return SPOTS[n].map(([x, y], i) => `<rect x="${x - (n ? 3.5 : 6)}" y="${y - long / 2}" width="${n ? 7 : 12}" height="${long}" rx="3.5" fill="${(n === 4 && i === 2) || (n > 5 && i % 3 === 1) || !n ? RED : GREEN}"/><path d="M${x - (n ? 3.5 : 6)} ${y}h${n ? 7 : 12}" stroke="#fffdf2" stroke-width="2"/>`).join('');
  }
  if (kind < 27) return `${figure}${text(NUMERALS[n], 36, 30, '#26221c')}${text('萬', 69, 31, RED)}`;
  const honour = HONOURS[kind - 27];
  if (!honour) return `<rect x="11" y="13" width="38" height="52" rx="4" fill="none" stroke="${BLUE}" stroke-width="5"/><rect x="19" y="21" width="22" height="36" rx="2" fill="none" stroke="${BLUE}" stroke-width="2"/>`;
  const letter = kind < 31 ? `<text x="4" y="13" font-size="13" font-weight="700" font-family="system-ui,sans-serif" fill="#6a6152">${'ESWN'[kind - 27]}</text>` : '';
  return `${letter}${text(honour[0], 56, 44, honour[1])}`;
}
export const label = (kind: number): string => (kind < 9 ? `● ${kind + 1}` : kind < 18 ? `| ${(kind % 9) + 1}` : kind < 27 ? `萬 ${(kind % 9) + 1}` : (HONOURS[kind - 27]?.[0] ?? '□'));
