/** Picks a game for "Surprise me". Games not played yet come first, and never the one that is open. */
export function surprise(all: string[], played: string[], current: string | undefined, random = Math.random): string | undefined {
  const others = all.filter((slug) => slug !== current);
  const fresh = others.filter((slug) => !played.includes(slug));
  const pool = fresh.length ? fresh : others;
  return pool[Math.floor(random() * pool.length)];
}
