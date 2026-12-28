/** Six simple pieces drawn for this site, on a 40 by 40 field. */
const BASE = '<path d="M9 35h22v-3.5l-3-2.5H12l-3 2.5z"/>';
const SHAPES: Record<string, string> = {
  p: `<path d="M14 29c1-5 3-7 3.500-10h5c.5 3 2.500 5 3.500 10z"/><path d="M14.500 19h11v-2.200h-11z"/><circle cx="20" cy="11.500" r="5.300"/>${BASE}`,
  r: `<path d="M13 29l1.300-13h11.400L27 29z"/><path d="M11 6h4.200v3.200h2.800V6h4v3.200h2.800V6H29v8l-2.200 2.500H13.200L11 14z"/>${BASE}`,
  n: `<path d="M13 29c-.5-6 4.500-8 5-12-3 1-4.500 3-7 2.500-2-.5-2.500-3-1.500-4.500 2.500-3.500 4-7.500 7.500-9l.8-3 2.700 2.400C26.500 6.500 30 12 28.500 29z"/><circle cx="17.200" cy="10.800" r="1.200" class="eye"/>${BASE}`,
  b: `<path d="M13.500 29c.5-3 2.500-4 3-7h7c.5 3 2.500 4 3 7z"/><path d="M20 6.500c5 4 7.500 7.500 6 12-.6 2-2 3.500-3 3.500h-6c-1 0-2.400-1.500-3-3.500-1.500-4.500 1-8 6-12z"/><circle cx="20" cy="5.500" r="2.100"/><path class="line" d="M20.500 11.500l-3 5"/>${BASE}`,
  q: `<path d="M12.500 29L8.500 12.500l6 6.500L16 9l4 9 4-9 1.500 10 6-6.500-4 16.500z"/><circle cx="8" cy="11" r="2"/><circle cx="16" cy="7.500" r="2"/><circle cx="24" cy="7.500" r="2"/><circle cx="32" cy="11" r="2"/>${BASE}`,
  k: `<path d="M18.700 3h2.600v2.700H24v2.600h-2.700V12h-2.600V8.300H16V5.700h2.700z"/><path d="M12.500 29c-4-4.500-5.500-9-3.500-12.500 2.500-4 8-3.500 11 1 3-4.500 8.500-5 11-1 2 3.500.5 8-3.500 12.500z"/>${BASE}`,
};
export const pieceArt = (kind: string): string => `<svg viewBox="0 0 40 40" aria-hidden="true">${SHAPES[kind]}</svg>`;
