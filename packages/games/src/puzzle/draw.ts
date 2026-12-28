const NS = 'http://www.w3.org/2000/svg';
/** A layer over the whole grid in which every cell is 10 units wide. */
export function layer(board: HTMLElement, w: number, h: number, below = false): SVGSVGElement {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${w * 10} ${h * 10}`);
  svg.setAttribute('class', below ? 'grid-layer under' : 'grid-layer');
  svg.setAttribute('aria-hidden', 'true');
  if (below) board.prepend(svg);
  else board.append(svg);
  return svg;
}
export const middle = (i: number, w: number): string => `${(i % w) * 10 + 5} ${Math.floor(i / w) * 10 + 5}`;
