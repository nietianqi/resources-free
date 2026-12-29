import { copy, rank, steps, suit, turnOver, type Patience, type State, type Step } from './deck.ts';

export type Act = Step | { press: number; index: number };
/** Low cards that lie deep, and cards that do not follow the one below, make a table harder. */
function worth(game: Patience, state: State): number {
  let score = game.progress(state)[0] * 6;
  const spots = game.spots(state);
  state.piles.forEach((p, at) => {
    score -= p.down * 2;
    if (spots[at].kind !== 'column') return;
    if (!p.cards.length) score += 4;
    for (let i = 1; i < p.cards.length; i++) {
      const [below, card] = [p.cards[i - 1], p.cards[i]];
      if (rank(below) === rank(card) + 1) score += suit(below) === suit(card) ? 1.5 : 1;
      else if (rank(below) < rank(card)) score -= 1.5;
      score -= (12 - rank(below)) * 0.05 * (p.cards.length - i);
    }
  });
  return score;
}
const keyOf = (s: State) => s.piles.map((p) => String.fromCharCode(...p.cards.map((c) => c + 48))).join('|') + (s.n.turns ?? '') + (s.n.deals ?? '');
export function play(game: Patience, state: State, act: Act): boolean {
  const ok = 'press' in act ? !!game.press?.(state, act.press, act.index) : game.move(state, act.from, act.index, act.to);
  if (!ok) return false;
  turnOver(game, state);
  game.settle?.(state);
  return true;
}
/** Looks for a way to the end and keeps only the `width` best tables of every depth. Not used while playing. */
export function solve(game: Patience, start: State, width = 200, depth = 260): Act[] | null {
  interface Node { state: State; from: Node | null; act: Act | null; score: number }
  let front: Node[] = [{ state: copy(start), from: null, act: null, score: 0 }];
  const seen = new Set([keyOf(start)]);
  for (let d = 0; d < depth && front.length; d++) {
    const next: Node[] = [];
    for (const node of front) {
      const acts: Act[] = steps(game, node.state);
      if (game.press) node.state.piles.forEach((p, at) => { if (p.cards.length || game.spots(node.state)[at].kind === 'stock') acts.push({ press: at, index: p.cards.length - 1 }); });
      for (const act of acts) {
        const state = copy(node.state);
        if (!play(game, state, act)) continue;
        const key = keyOf(state);
        if (seen.has(key)) continue;
        seen.add(key);
        const child = { state, from: node, act, score: worth(game, state) };
        if (game.won(state)) {
          const way: Act[] = [];
          for (let n: Node | null = child; n?.act; n = n.from) way.unshift(n.act);
          return way;
        }
        next.push(child);
      }
    }
    front = next.sort((a, b) => b.score - a.score).slice(0, width);
  }
  return null;
}
