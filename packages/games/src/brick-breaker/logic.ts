/** One character per brick: a-f picks the colour, # takes two hits, a dot is a gap. */
export const LEVELS: string[][] = [
  ['aaaaaaaaaa', 'bbbbbbbbbb', 'cccccccccc', 'dddddddddd'],
  ['a.b.c.d.e.', '.a.b.c.d.e', 'a.b.c.d.e.', '.a.b.c.d.e', '##########'],
  ['....ee....', '...edde...', '..edccde..', '.edcbbcde.', '..edccde..', '...edde...', '....ee....'],
  ['#aaa..aaa#', '#b.b..b.b#', '#ccc..ccc#', '#d.d##d.d#', '#eee..eee#'],
  ['f#f#f#f#f#', 'aaaaaaaaaa', '#.#.#.#.#.', 'bbbbbbbbbb', '.#.#.#.#.#', 'cccccccccc'],
];

export const layout = (level: number): string[] => LEVELS[(level - 1) % LEVELS.length];
export const ballSpeed = (level: number): number => Math.min(330 + level * 22, 520);

/** Straight up from the middle of the paddle, up to 60 degrees at the ends. */
export function bounce(offset: number, speed: number): { x: number; y: number } {
  const angle = Math.max(-1, Math.min(1, offset)) * (Math.PI / 3);
  return { x: Math.sin(angle) * speed, y: -Math.cos(angle) * speed };
}

/** Keeps a ball from getting stuck in a nearly horizontal path. */
export function steady(vx: number, vy: number, speed: number): { x: number; y: number } {
  const min = speed * 0.22;
  const y = Math.abs(vy) < min ? (vy < 0 ? -min : min) : vy;
  const scale = speed / Math.hypot(vx, y);
  return { x: vx * scale, y: y * scale };
}
