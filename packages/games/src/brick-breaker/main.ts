import * as Phaser from 'phaser';
import type { GameMain, Shell } from '@gp/game-sdk';
import { startPhaser, texture } from '../phaser-stage.ts';
import { ballSpeed, bounce, layout, steady } from './logic.ts';
import css from './style.css?inline';

const W = 520;
const H = 600;
const COLORS: Record<string, number> = { a: 0xff5f6d, b: 0xff9a3d, c: 0xffd23f, d: 0x5fd17a, e: 0x3fc6f0, f: 0xc07bf2, '#': 0x9fb3cf };
const POWERS = ['wide', 'multi', 'life'] as const;
type Sprite = Phaser.Physics.Arcade.Sprite;

class Bricks extends Phaser.Scene {
  level = 1;
  lives = 3;
  score = 0;
  playing = false;
  private paddle!: Sprite;
  private balls!: Phaser.Physics.Arcade.Group;
  private bricks!: Phaser.Physics.Arcade.StaticGroup;
  private drops!: Phaser.Physics.Arcade.Group;
  private stuck = true;
  private wideUntil = 0;
  private cursors?: Record<'left' | 'right' | 'a' | 'd', Phaser.Input.Keyboard.Key>;

  constructor(private readonly shell: Shell) {
    super('bricks');
  }

  create() {
    this.paint();
    this.add.image(0, 0, 'back').setOrigin(0);
    this.physics.world.setBounds(0, 0, W, H, true, true, true, false);
    this.paddle = this.physics.add.sprite(W / 2, H - 40, 'paddle').setImmovable(true);
    this.balls = this.physics.add.group();
    this.drops = this.physics.add.group();
    this.bricks = this.physics.add.staticGroup();
    this.physics.add.collider(this.balls, this.bricks, (ball, brick) => this.hitBrick(ball as Sprite, brick as Sprite));
    this.physics.add.overlap(this.paddle, this.balls, (_, ball) => this.hitPaddle(ball as Sprite));
    this.physics.add.overlap(this.paddle, this.drops, (_, drop) => this.collect(drop as Sprite));

    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.moveTo(p.worldX));
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.moveTo(p.worldX);
      if (!p.wasTouch) this.launch();
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => p.wasTouch && this.launch());
    const { KeyCodes } = Phaser.Input.Keyboard;
    this.cursors = this.input.keyboard?.addKeys({ left: KeyCodes.LEFT, right: KeyCodes.RIGHT, a: KeyCodes.A, d: KeyCodes.D }) as typeof this.cursors;
    this.input.keyboard?.on('keydown-SPACE', (event: KeyboardEvent) => {
      if (this.shell.blocked) return;
      event.preventDefault();
      this.launch();
    });
    this.build();
    this.setRunning(false);
  }

  build() {
    this.bricks.clear(true, true);
    this.drops.clear(true, true);
    const rows = layout(this.level);
    rows.forEach((row, r) =>
      [...row].forEach((kind, c) => {
        if (kind === '.') return;
        const brick = this.bricks.create(35 + c * 50, 60 + r * 26, 'brick') as Sprite;
        brick.setTint(COLORS[kind]).setData('hits', kind === '#' ? 2 : 1);
      }));
    this.serve();
  }

  serve() {
    this.balls.clear(true, true);
    this.drops.clear(true, true);
    this.wideUntil = 0;
    this.stuck = true;
    this.addBall(this.paddle.x, H - 60);
  }

  setRunning(running: boolean) {
    this.playing = running;
    if (running) this.physics.resume();
    else this.physics.pause();
  }

  override update(time: number, delta: number) {
    if (!this.playing) return;
    const left = this.cursors?.left.isDown || this.cursors?.a.isDown;
    const right = this.cursors?.right.isDown || this.cursors?.d.isDown;
    if (left !== right) this.moveTo(this.paddle.x + (left ? -1 : 1) * 0.62 * delta);
    const scale = time < this.wideUntil ? 1.5 : 1;
    if (this.paddle.scaleX !== scale) this.paddle.setScale(scale, 1);

    const speed = ballSpeed(this.level);
    for (const ball of [...this.balls.getChildren()] as Sprite[]) {
      if (this.stuck) ball.setPosition(this.paddle.x, H - 60);
      else {
        const v = steady(ball.body!.velocity.x, ball.body!.velocity.y, speed);
        ball.setVelocity(v.x, v.y);
      }
      if (ball.y > H + 20) ball.destroy();
    }
    for (const drop of [...this.drops.getChildren()] as Sprite[]) if (drop.y > H + 20) drop.destroy();
    if (!this.balls.getLength()) {
      this.lives--;
      this.events.emit(this.lives > 0 ? 'lost' : 'over');
      if (this.lives > 0) this.serve();
    }
  }

  private moveTo(x: number) {
    if (!this.playing) return;
    const half = this.paddle.displayWidth / 2;
    this.paddle.x = Phaser.Math.Clamp(x, half, W - half);
  }

  private launch() {
    if (!this.playing || !this.stuck) return;
    this.stuck = false;
    const v = bounce(Math.random() * 0.5 - 0.25, ballSpeed(this.level));
    for (const ball of this.balls.getChildren() as Sprite[]) ball.setVelocity(v.x, v.y);
    this.shell.sound('move');
  }

  private addBall(x: number, y: number): Sprite {
    const ball = this.balls.create(x, y, 'ball') as Sprite;
    ball.setCircle(8).setBounce(1).setCollideWorldBounds(true);
    return ball;
  }

  private hitPaddle(ball: Sprite) {
    if (this.stuck || ball.body!.velocity.y < 0) return;
    const v = bounce((ball.x - this.paddle.x) / (this.paddle.displayWidth / 2), ballSpeed(this.level));
    ball.setVelocity(v.x, v.y);
    this.shell.sound('tap');
  }

  private hitBrick(_: Sprite, brick: Sprite) {
    const hits = (brick.getData('hits') as number) - 1;
    if (hits > 0) {
      brick.setData('hits', hits).setTint(0xdfe8f5);
      this.shell.sound('hit');
      return;
    }
    const { x, y } = brick;
    brick.destroy();
    this.score += 10;
    this.shell.sound('score');
    if (Math.random() < 0.13) {
      const power = Phaser.Utils.Array.GetRandom([...POWERS]);
      (this.drops.create(x, y, power) as Sprite).setData('power', power).setVelocityY(150);
    }
    this.events.emit('stats');
    if (!this.bricks.getLength()) this.events.emit('cleared');
  }

  private collect(drop: Sprite) {
    const power = drop.getData('power') as (typeof POWERS)[number];
    drop.destroy();
    this.shell.sound('bonus');
    if (power === 'wide') this.wideUntil = this.time.now + 12_000;
    else if (power === 'life') this.lives = Math.min(5, this.lives + 1);
    else {
      const source = this.balls.getChildren()[0] as Sprite | undefined;
      if (source && !this.stuck)
        for (const offset of [-0.5, 0.5]) {
          const v = bounce(offset, ballSpeed(this.level));
          this.addBall(source.x, source.y).setVelocity(v.x, v.y);
        }
    }
    this.events.emit('stats');
  }

  private paint() {
    texture(this, 'back', W, H, (g) => {
      g.fillStyle(0x182d50).fillRect(0, 0, W, H);
      g.fillStyle(0x1d3660);
      for (let y = 0; y < H; y += 40) for (let x = (y / 40) % 2 ? 40 : 0; x < W; x += 80) g.fillRect(x, y, 40, 40);
    });
    texture(this, 'paddle', 96, 16, (g) => {
      g.fillStyle(0xffc933).fillRoundedRect(0, 0, 96, 16, 8);
      g.fillStyle(0xfff0b8).fillRoundedRect(8, 3, 80, 4, 2);
    });
    texture(this, 'ball', 16, 16, (g) => g.fillStyle(0xffffff).fillCircle(8, 8, 8));
    texture(this, 'brick', 46, 22, (g) => {
      g.fillStyle(0xffffff).fillRoundedRect(0, 0, 46, 22, 5);
      g.fillStyle(0xd0d0d0).fillRoundedRect(3, 15, 40, 4, 2);
    });
    const power = (key: string, color: number, draw: (g: Phaser.GameObjects.Graphics) => void) =>
      texture(this, key, 30, 30, (g) => {
        g.fillStyle(color).fillCircle(15, 15, 15).fillStyle(0xffffff);
        draw(g);
      });
    power('wide', 0x2f86e8, (g) => g.fillRect(8, 13, 14, 4).fillTriangle(3, 15, 10, 9, 10, 21).fillTriangle(27, 15, 20, 9, 20, 21));
    power('multi', 0x7b4fd0, (g) => g.fillCircle(15, 9, 4).fillCircle(9, 19, 4).fillCircle(21, 19, 4));
    power('life', 0xe2435a, (g) => g.fillCircle(11, 12, 4.6).fillCircle(19, 12, 4.6).fillTriangle(7, 14.5, 23, 14.5, 15, 24));
  }
}

const main: GameMain = async (shell) => {
  const { t, client } = shell;
  const scene = new Bricks(shell);
  await startPhaser(shell, W, H, scene);

  const showStats = () => {
    shell.stat('score', scene.score);
    shell.stat('level', scene.level);
    shell.stat('lives', scene.lives);
    shell.stat('best', client.bests.classic ?? 0);
  };
  const go = () => {
    (document.activeElement as HTMLElement | null)?.blur();
    scene.setRunning(true);
  };
  const start = () => {
    shell.hide();
    scene.level = 1;
    scene.lives = 3;
    scene.score = 0;
    scene.build();
    client.start();
    showStats();
    go();
  };
  const pause = () => {
    if (!scene.playing) return;
    scene.setRunning(false);
    shell.show({ title: t('paused'), actions: [{ label: 'resume', run: go }, { label: 'newGame', run: start }] });
  };
  scene.events.on('stats', showStats);
  scene.events.on('lost', () => {
    shell.sound('bad');
    showStats();
  });
  scene.events.on('over', () => {
    scene.setRunning(false);
    const isBest = scene.score > 0 && client.submitScore(scene.score);
    client.over(false);
    shell.sound('lose');
    showStats();
    shell.show({ title: t(isBest ? 'newBest' : 'lose'), detail: `${t('score')}: ${scene.score}`, actions: [{ label: 'again', run: start }] });
  });
  scene.events.on('cleared', () => {
    scene.setRunning(false);
    client.submitScore(scene.score);
    client.over(true);
    shell.sound('win');
    showStats();
    shell.show({
      title: `${t('level')} ${scene.level}`,
      detail: `${t('score')}: ${scene.score}`,
      actions: [{
        label: 'next',
        run: async () => {
          await client.requestAd('interstitial');
          scene.level++;
          scene.build();
          showStats();
          go();
        },
      }],
    });
  });
  client.on('pause', pause);
  shell.button('pause', 'pause', pause);
  showStats();
  shell.show({ title: shell.title, actions: [{ label: 'play', run: start }] });
};
export { css };
export default main;
