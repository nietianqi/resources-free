/** One tab stop for a whole board: arrow keys move between its cells. */
export function gridKeys(board: HTMLElement, cells: () => HTMLElement[], columns: () => number): void {
  board.addEventListener('keydown', (event) => {
    const list = cells();
    const i = list.indexOf(event.target as HTMLElement);
    const n = columns();
    const step = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (i < 0 || !step) return;
    event.preventDefault();
    const next = i + step;
    if (next < 0 || next >= list.length || (Math.abs(step) === 1 && Math.floor(next / n) !== Math.floor(i / n))) return;
    list[i].tabIndex = -1;
    list[next].tabIndex = 0;
    list[next].focus();
  });
}
