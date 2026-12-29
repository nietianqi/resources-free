/** Shortest way from `start` to a state that `done` accepts. The result leaves out the start. Null when there is none within `budget` states. */
export function shortest<S>(start: S, key: (s: S) => string, next: (s: S) => S[], done: (s: S) => boolean, budget = 60000): S[] | null {
  if (done(start)) return [];
  const from = new Map<string, S | null>([[key(start), null]]);
  const queue = [start];
  for (let k = 0; k < queue.length && k < budget; k++) for (const state of next(queue[k])) {
    const name = key(state);
    if (from.has(name)) continue;
    from.set(name, queue[k]);
    if (done(state)) {
      const way = [state];
      for (let s = from.get(name)!; s !== null && s !== start; s = from.get(key(s))!) way.unshift(s);
      return way;
    }
    queue.push(state);
  }
  return null;
}
/** Every state that can be reached, with the number of steps to it. */
export function spread<S>(start: S, key: (s: S) => string, next: (s: S) => S[], budget = 60000): { s: S; steps: number }[] {
  const seen = new Set([key(start)]);
  const queue = [{ s: start, steps: 0 }];
  for (let k = 0; k < queue.length && k < budget; k++) for (const s of next(queue[k].s)) {
    if (seen.has(key(s))) continue;
    seen.add(key(s));
    queue.push({ s, steps: queue[k].steps + 1 });
  }
  return queue;
}
/** Remembers the last way, so that one hint after another does not search again. Gives the next state or null. */
export function guide<P, S>(solve: (p: P, s: S) => S[] | null): (p: P, s: S) => S | null {
  let last: { p: P; way: Map<string, S> } | null = null;
  return (p, s) => {
    const known = last?.p === p ? last.way.get(String(s)) : undefined;
    if (known !== undefined) return known;
    const way = solve(p, s);
    if (!way?.length) return null;
    last = { p, way: new Map(way.map((to, i) => [String(i ? way[i - 1] : s), to])) };
    return way[0];
  };
}
