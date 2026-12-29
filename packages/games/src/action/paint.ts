type G = CanvasRenderingContext2D;
export { circle, roundRect, shape } from '../canvas-stage.ts';
export function line(g: G, color: string, width: number, ...points: [number, number][]): void {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.stroke();
}
export function ring(g: G, x: number, y: number, r: number, color: string, width: number, from = 0, to = Math.PI * 2): void {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.arc(x, y, r, from, to);
  g.stroke();
}
export function oval(g: G, x: number, y: number, a: number, b: number, color: string, turn = 0): void {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, a, b, turn, 0, Math.PI * 2);
  g.fill();
}
export function write(g: G, text: string | number, x: number, y: number, size: number, color = '#fff', align: CanvasTextAlign = 'center'): void {
  g.fillStyle = color;
  g.font = `700 ${size}px system-ui, sans-serif`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(String(text), x, y);
}
/** Draws around a point, turned and scaled. */
export function at(g: G, x: number, y: number, turn: number, scale: number, body: () => void): void {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(scale, scale);
  body();
  g.restore();
}
export function fade(g: G, w: number, h: number, ...colors: string[]): void {
  const fill = g.createLinearGradient(0, 0, 0, h);
  colors.forEach((c, i) => fill.addColorStop(i / Math.max(1, colors.length - 1), c));
  g.fillStyle = fill;
  g.fillRect(0, 0, w, h);
}
/** Fruit for several games. r is the radius. */
const FRUIT = ['#c0274a', '#e8432e', '#8a4bd0', '#f59a2e', '#ff6b57', '#e23b3b', '#e9d23b', '#f7a6b8', '#ffd23f', '#9fd356', '#2f9d4b'];
export function fruit(g: G, kind: number, x: number, y: number, r: number, turn = 0): void {
  at(g, x, y, turn, r / 20, () => {
    oval(g, 0, 0, 20, 20, FRUIT[kind % FRUIT.length]);
    oval(g, -7, -8, 5, 3.4, '#ffffff80', -0.7);
    if (kind === 10) for (const a of [-12, -4, 4, 12]) line(g, '#1c6b33', 2.6, [a * 0.7, -Math.sqrt(400 - a * a) + 2], [a * 1.25, 0], [a * 0.7, Math.sqrt(400 - a * a) - 2]);
    else if (kind === 8) for (const a of [-9, 0, 9]) line(g, '#d99a12', 1.6, [a - 8, -14 + Math.abs(a) * 0.3], [a + 8, 14 - Math.abs(a) * 0.3]);
    else if (kind === 1) for (const [a, b] of [[-6, 0], [4, -4], [8, 5], [-2, 9], [-10, 7]]) oval(g, a, b, 1.3, 2, '#ffe59a');
    else if (kind === 3) for (const [a, b] of [[4, 6], [9, -2], [-3, 10]]) oval(g, a, b, 1, 1, '#d97c12');
    if (kind !== 10) {
      line(g, '#5b3a1e', 2.4, [0, -17], [2, -23]);
      oval(g, 8, -21, 6, 3, '#4fa53a', -0.35);
    }
  });
}
