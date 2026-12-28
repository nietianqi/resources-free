import { h, type Shell } from '@gp/game-sdk';

export interface ArcadeOptions {
  /** World size. The canvas is scaled to fit the stage. */
  width: number;
  height: number;
  reset(): void;
  /** Always called with the same small time step, so a slow screen does not change the rules. */
  update(dt: number): void;
  draw(g: CanvasRenderingContext2D, seconds: number): void;
  /** id tells several fingers apart. */
  pointer?(kind: 'down' | 'move' | 'up', x: number, y: number, id: number): void;
  /** Returns true when the key belongs to the game. */
  key?(code: string, down: boolean): boolean;
}
export interface Ending { won?: boolean; mode?: string; title?: string; detail?: string; delay?: number }

const STEP = 1 / 120;

/** Loop, input, pause and the start and end screens for games drawn on a plain canvas. */
export function arcade(shell: Shell, options: ArcadeOptions) {
  const { t, client } = shell;
  const { width, height } = options;
  const canvas = h('canvas', { role: 'img', 'aria-label': shell.title });
  canvas.style.cssText = `display:block;width:min(100cqw,${(100 * width) / height}cqh);aspect-ratio:${width}/${height};border-radius:10px;touch-action:none`;
  shell.stage.append(canvas);
  const g = canvas.getContext('2d')!;
  let playing = false;
  let last = 0;
  let rest = 0;
  let clock = 0;
  let drawUntil = 0;
  let stale = true;
  let round = 0;

  /** Draws at least one more frame, however late it comes. */
  const redraw = (ms = 0) => {
    stale = true;
    drawUntil = Math.max(drawUntil, performance.now() + ms);
  };
  const fit = () => {
    const scale = Math.max(0.5, (canvas.clientWidth * Math.min(devicePixelRatio || 1, 2)) / width);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    redraw(50);
  };
  new ResizeObserver(fit).observe(canvas);

  const frame = (now: number) => {
    requestAnimationFrame(frame);
    rest += Math.min(0.05, (now - last) / 1000);
    last = now;
    while (rest >= STEP) {
      rest -= STEP;
      if (!playing) continue;
      clock += STEP;
      options.update(STEP);
    }
    if (!playing && !stale && now > drawUntil) return;
    stale = false;
    g.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    g.clearRect(0, 0, width, height);
    options.draw(g, clock);
  };

  const start = () => {
    round++;
    shell.hide();
    client.start();
    // Focus leaves the button, so Space plays instead of pressing it.
    (document.activeElement as HTMLElement | null)?.blur();
    clock = 0;
    options.reset();
    playing = true;
  };
  const pause = () => {
    if (!playing) return;
    playing = false;
    shell.show({ title: t('paused'), actions: [{ label: 'resume', run: () => (playing = true) }, { label: 'newGame', run: start }] });
  };
  const end = (score: number, { won = false, mode = 'classic', title, detail, delay = 550 }: Ending = {}) => {
    if (!playing) return;
    playing = false;
    redraw(delay);
    const isBest = score > 0 && client.submitScore(score, mode);
    client.over(won, mode);
    shell.sound(won ? 'win' : 'hit');
    const current = round;
    setTimeout(() => {
      if (current !== round) return;
      if (!won) shell.sound('lose');
      shell.show({ title: title ?? t(isBest ? 'newBest' : won ? 'win' : 'lose'), detail: detail ?? `${t('score')}: ${score}`, actions: [{ label: 'again', run: start }] });
    }, delay);
  };

  const point = (kind: 'down' | 'move' | 'up') => (event: PointerEvent) => {
    if (!playing || !options.pointer) return;
    const box = canvas.getBoundingClientRect();
    options.pointer(kind, ((event.clientX - box.left) / box.width) * width, ((event.clientY - box.top) / box.height) * height, event.pointerId);
  };
  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    point('down')(event);
  });
  canvas.addEventListener('pointermove', point('move'));
  canvas.addEventListener('pointerup', point('up'));
  canvas.addEventListener('pointercancel', point('up'));
  const onKey = (down: boolean) => (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLSelectElement) return;
    if (down && (!playing || (event.target instanceof HTMLButtonElement && ['Space', 'Enter'].includes(event.code)))) return;
    if (down && event.repeat && options.key) return /^(Arrow|Space)/.test(event.code) ? event.preventDefault() : undefined;
    if (options.key?.(event.code, down) && down) event.preventDefault();
  };
  window.addEventListener('keydown', onKey(true));
  window.addEventListener('keyup', onKey(false));
  client.on('pause', pause);
  shell.button('pause', 'pause', pause);

  return {
    start,
    end,
    redraw,
    get playing() {
      return playing;
    },
    /** Shows the first screen. Call it once everything is set up. */
    intro(detail?: string) {
      options.reset();
      fit();
      requestAnimationFrame(frame);
      shell.show({ title: shell.title, detail, actions: [{ label: 'play', run: start }] });
    },
  };
}

export function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, hgt: number, r: number, fill: string): void {
  g.fillStyle = fill;
  g.beginPath();
  g.roundRect(x, y, w, hgt, r);
  g.fill();
}
export function circle(g: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
  g.fillStyle = fill;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}
export function shape(g: CanvasRenderingContext2D, fill: string, ...points: [number, number][]): void {
  g.fillStyle = fill;
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.closePath();
  g.fill();
}
