const f = (v: number): string => String(+v.toFixed(3));
type Extra = string;
export const rect = (x: number, y: number, w: number, h: number, fill: string, r = 0, more: Extra = ''): string => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(r)}" fill="${fill}" ${more}/>`;
export const disc = (x: number, y: number, r: number, fill: string, more: Extra = ''): string => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" ${more}/>`;
export const path = (d: string, fill: string, more: Extra = ''): string => `<path d="${d}" fill="${fill}" ${more}/>`;
export const stroke = (d: string, color: string, width: number, more: Extra = ''): string => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${f(width)}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
export const text = (x: number, y: number, size: number, value: string | number, more: Extra = ''): string => `<text x="${f(x)}" y="${f(y)}" font-size="${f(size)}" ${more}>${value}</text>`;
/** A group that glides to its new place. */
export const at = (x: number, y: number, body: string, more: Extra = 'class="glide"', turn = ''): string => `<g style="transform:translate(${f(x)}px,${f(y)}px)${turn}" ${more}>${body}</g>`;
export const poly = (points: [number, number][]): string => `M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}`;
/** Sheet of paper with thin lines. */
export const sheet = (w: number, h: number, x = 0, y = 0): string => rect(x, y, w, h, 'var(--paper)', 0.12) + stroke(`${Array.from({ length: w - 1 }, (_, i) => `M${x + i + 1} ${y}v${h}`).join('')}${Array.from({ length: h - 1 }, (_, i) => `M${x} ${y + i + 1}h${w}`).join('')}`, 'var(--line)', 0.03);
export const join = <T>(list: Iterable<T>, make: (item: T, i: number) => string): string => [...list].map(make).join('');
export const COLORS = ['#d8402f', '#2f7de0', '#2f9a3c', '#f0a11e', '#8a4fd0', '#1ba5a5', '#e0569a', '#7a5230', '#5d6b7a', '#a4b81f', '#24408e', '#ff7f50'];
