/** A piece of the picture: plain data, so rules and looks can be tested without a browser. */
export interface Part {
  c?: string;
  t?: string;
  /** Makes it a button that sends this name to the game. */
  act?: string;
  off?: boolean;
  label?: string;
  style?: string;
  /** Drawing inside an svg, with the size it is drawn in. */
  svg?: [viewBox: string, body: string];
  kids?: Part[];
}
type More = Omit<Part, 'c' | 't' | 'kids' | 'act'>;
export const box = (c: string, kids: Part[] = [], more: More = {}): Part => ({ c, kids, ...more });
export const row = (...kids: Part[]): Part => ({ c: 'row', kids });
export const text = (c: string, t: string | number, more: More = {}): Part => ({ c, t: String(t), ...more });
export const tap = (act: string, t: string | number, c = 'tile', more: More = {}): Part => ({ act, t: String(t), c, ...more });
export const art = (c: string, viewBox: string, body: string, more: More = {}): Part => ({ c, svg: [viewBox, body], ...more });
/** How much time is left, from 0 to 1. */
export const clock = (share: number): Part => ({ c: 'clock', kids: [{ c: 'left', style: `width:${Math.max(0, Math.min(1, share)) * 100}%` }] });
export const lives = (left: number, of: number): Part => ({ c: 'lives', t: '♥'.repeat(Math.max(0, left)) + '♡'.repeat(Math.max(0, of - left)), label: `${left}/${of}` });
/** The numeric keys for games in which a number is typed. */
export const pad = (more: Part[] = []): Part => box('pad', [...'1234567890'].map((n) => tap(`n${n}`, n, 'key')).concat(more));
const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
export const dots = (n: number, ink = '#26313a'): string => PIPS[n].map((i) => `<circle cx="${22 + (i % 3) * 28}" cy="${22 + Math.floor(i / 3) * 28}" r="9.500" fill="${ink}"/>`).join('');
export const die = (n: number, more: Partial<Part> = {}): Part => ({ c: 'die', svg: ['0 0 100 100', n ? dots(n) : '<text x="50" y="68" text-anchor="middle" font-size="52" font-weight="700" fill="#9aa7ad">?</text>'], label: String(n || '?'), ...more });

const seen = new WeakMap<Element, Part>();
/** Changes only what is different, so buttons keep the focus and colours can fade. */
export function patch(parent: Element, parts: Part[]): void {
  parts.forEach((part, i) => {
    let node = parent.children[i] as HTMLElement | undefined;
    const old = node && seen.get(node);
    if (!node || !old || (old.act === undefined) !== (part.act === undefined)) {
      const made = document.createElement(part.act === undefined ? 'div' : 'button');
      if (made instanceof HTMLButtonElement) made.type = 'button';
      if (node) node.replaceWith(made);
      else parent.append(made);
      node = made;
    }
    const was: Part = seen.get(node) ?? {};
    if (was.c !== part.c) node.className = part.c ?? '';
    if (was.act !== part.act) node.dataset.act = part.act;
    if (was.off !== part.off && node instanceof HTMLButtonElement) node.disabled = !!part.off;
    if (was.style !== part.style) node.style.cssText = part.style ?? '';
    if (was.label !== part.label) {
      if (part.label === undefined) node.removeAttribute('aria-label');
      else node.setAttribute('aria-label', part.label);
      if (part.act === undefined) node.setAttribute('role', 'img');
    }
    if (part.svg) {
      if (was.svg?.join() !== part.svg.join()) node.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${part.svg[0]}" aria-hidden="true">${part.svg[1]}</svg>`;
    } else if (part.kids) {
      if (was.svg || was.t !== undefined) node.replaceChildren();
      patch(node, part.kids);
    } else if (was.t !== part.t || was.svg || was.kids) node.textContent = part.t ?? '';
    seen.set(node, part);
  });
  while (parent.children.length > parts.length) parent.lastElementChild!.remove();
}
