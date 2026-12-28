import { h, onDirection, type GameMain } from '@gp/game-sdk';
import { create, tick, turn } from './logic.ts';

const SIZE = 17;
const COLORS = { a: '#1d5a45', b: '#205f4a', snake: '#ffc933', head: '#ffe08a', eye: '#12343b', food: '#ff6f59', leaf: '#8fe0a8' };

const main: GameMain = (shell) => {
  const canvas = h('canvas', { style: 'width:min(100cqw,100cqh);height:min(100cqw,100cqh);border-radius:10px' });
  const g = canvas.getContext('2d')!;
  shell.stage.append(canvas);
  let snake = create(SIZE, Math.random);
  let timer = 0;
  let running = false;

  const draw = () => {
    const pixels = Math.max(1, Math.round(canvas.clientWidth * devicePixelRatio));
    if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
    const u = pixels / SIZE;
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++) {
        g.fillStyle = (x + y) % 2 ? COLORS.a : COLORS.b;
        g.fillRect(Math.floor(x * u), Math.floor(y * u), Math.ceil(u), Math.ceil(u));
      }
    const { food, body, direction } = snake;
    const center = (n: number) => (n + 0.5) * u;
    g.fillStyle = COLORS.food;
    g.beginPath();
    g.arc(center(food.x), center(food.y) + u * 0.04, u * 0.36, 0, 7);
    g.fill();
    g.fillStyle = COLORS.leaf;
    g.beginPath();
    g.ellipse(center(food.x) + u * 0.12, center(food.y) - u * 0.36, u * 0.17, u * 0.08, -0.6, 0, 7);
    g.fill();
    g.strokeStyle = COLORS.snake;
    g.lineWidth = u * 0.72;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    body.forEach((c, i) => (i ? g.lineTo(center(c.x), center(c.y)) : g.moveTo(center(c.x), center(c.y))));
    g.stroke();
    const head = body[0];
    g.fillStyle = COLORS.head;
    g.beginPath();
    g.arc(center(head.x), center(head.y), u * 0.42, 0, 7);
    g.fill();
    g.fillStyle = COLORS.eye;
    const horizontal = direction === 'left' || direction === 'right';
    const forward = direction === 'left' || direction === 'up' ? -0.12 : 0.12;
    for (const side of [-0.17, 0.17]) {
      g.beginPath();
      g.arc(center(head.x) + u * (horizontal ? forward : side), center(head.y) + u * (horizontal ? side : forward), u * 0.075, 0, 7);
      g.fill();
    }
  };

  const showStats = () => {
    shell.stat('score', snake.score);
    shell.stat('best', shell.client.bests.classic ?? 0);
  };
  const loop = () => {
    const result = tick(snake, Math.random);
    if (result === 'dead') {
      running = false;
      shell.sound('lose');
      const isBest = snake.score > 0 && shell.client.submitScore(snake.score);
      shell.client.over(false);
      showStats();
      shell.show({
        title: shell.t(isBest ? 'newBest' : 'lose'),
        detail: `${shell.t('score')}: ${snake.score}`,
        actions: [{ label: 'again', run: start }],
      });
      return;
    }
    if (result === 'eat') {
      shell.sound('score');
      showStats();
    }
    draw();
    timer = window.setTimeout(loop, Math.max(70, 150 - snake.score * 2));
  };
  const start = () => {
    clearTimeout(timer);
    shell.hide();
    snake = create(SIZE, Math.random);
    running = true;
    shell.client.start();
    showStats();
    draw();
    timer = window.setTimeout(loop, 250);
  };
  const pause = () => {
    if (!running || shell.blocked) return;
    clearTimeout(timer);
    shell.show({ title: shell.t('paused'), actions: [{ label: 'resume', run: () => (timer = window.setTimeout(loop, 250)) }] });
  };

  onDirection(shell.stage, (direction) => {
    if (running && !shell.blocked) turn(snake, direction);
  });
  shell.button('newGame', 'restart', start);
  shell.button('pause', 'pause', pause);
  shell.client.on('pause', pause);
  new ResizeObserver(draw).observe(canvas);
  showStats();
  shell.show({ title: shell.title, actions: [{ label: 'play', run: start }] });
};
export default main;
