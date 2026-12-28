import type { Direction, Random } from '@gp/game-sdk';

export interface Cell { x: number; y: number }
export interface Snake {
  size: number;
  body: Cell[];
  direction: Direction;
  queue: Direction[];
  food: Cell;
  score: number;
  dead: boolean;
}

const STEP: Record<Direction, Cell> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const OPPOSITE: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' };
const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;

function placeFood(body: Cell[], size: number, random: Random): Cell {
  const free: Cell[] = [];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) if (!body.some((c) => c.x === x && c.y === y)) free.push({ x, y });
  return free[Math.floor(random() * free.length)] ?? { x: -1, y: -1 };
}

export function create(size: number, random: Random): Snake {
  const mid = Math.floor(size / 2);
  const body = [0, 1, 2].map((i) => ({ x: mid - i, y: mid }));
  return { size, body, direction: 'right', queue: [], food: placeFood(body, size, random), score: 0, dead: false };
}

/** Queues up to two turns, so quick corner inputs between ticks are not lost. */
export function turn(snake: Snake, direction: Direction): void {
  const last = snake.queue.at(-1) ?? snake.direction;
  if (snake.queue.length < 2 && direction !== last && direction !== OPPOSITE[last]) snake.queue.push(direction);
}

export function tick(snake: Snake, random: Random): 'move' | 'eat' | 'dead' {
  snake.direction = snake.queue.shift() ?? snake.direction;
  const step = STEP[snake.direction];
  const head = { x: snake.body[0].x + step.x, y: snake.body[0].y + step.y };
  const eats = same(head, snake.food);
  // The tail moves away this tick unless the snake grows.
  const solid = eats ? snake.body : snake.body.slice(0, -1);
  const outside = head.x < 0 || head.y < 0 || head.x >= snake.size || head.y >= snake.size;
  if (outside || solid.some((c) => same(c, head))) {
    snake.dead = true;
    return 'dead';
  }
  snake.body = [head, ...solid];
  if (!eats) return 'move';
  snake.score++;
  snake.food = placeFood(snake.body, snake.size, random);
  return 'eat';
}
