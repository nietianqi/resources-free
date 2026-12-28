import * as Phaser from 'phaser';
import type { GameMain, Shell } from '@gp/game-sdk';
import { startPhaser, texture } from '../phaser-stage.ts';
import { gapAt, pickObstacle, speedAt } from './logic.ts';
import css from './style.css?inline';

const HEIGHT = 450;
const GROUND = 372;
const GRAVITY = 2300;
const JUMP = 830;

class Runner extends Phaser.Scene {
  playing = false;
  metres = 0;
  coins = 0;
  private player!: Phaser.Physics.Arcade.Sprite;
  private hazards!: Phaser.Physics.Arcade.Group;
  private pickups!: Phaser.Physics.Arcade.Group;
  private layers: { sprite: Phaser.GameObjects.TileSprite; factor: number }[] = [];
  private nextHazard = 0;
  private duckUntil = 0;
  private ducking = false;
  private holding = false;
  private swipeFrom: number | null = null;

  constructor(private readonly shell: Shell) {
    super('runner');
  }

  create() {
    const { width } = this.scale;
    this.paint();
    this.add.image(0, 0, 'sky').setOrigin(0).setDisplaySize(width, HEIGHT);
    this.add.circle(width * 0.72, 120, 46, 0xffe7a8);
    this.layers = [
      { sprite: this.add.tileSprite(0, 150, width, 222, 'far').setOrigin(0), factor: 0.12 },
      { sprite: this.add.tileSprite(0, 222, width, 150, 'near').setOrigin(0), factor: 0.35 },
      { sprite: this.add.tileSprite(0, GROUND, width, 78, 'ground').setOrigin(0), factor: 1 },
    ];
    const floor = this.add.zone(width / 2, GROUND + 20, width * 2, 40);
    this.physics.add.existing(floor, true);
    this.player = this.physics.add.sprite(Math.min(150, width * 0.22), GROUND - 30, 'run0').setDepth(2);
    this.anims.create({ key: 'run', frames: [{ key: 'run0' }, { key: 'run1' }], frameRate: 9, repeat: -1 });
    this.hazards = this.physics.add.group({ allowGravity: false });
    this.pickups = this.physics.add.group({ allowGravity: false });
    this.physics.add.collider(this.player, floor);
    this.physics.add.overlap(this.player, this.hazards, () => this.crash());
    this.physics.add.overlap(this.player, this.pickups, (_, coin) => {
      coin.destroy();
      this.coins++;
      this.shell.sound('score');
    });
    this.setBody(false);
    this.physics.pause();

    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (!['Space', 'ArrowUp', 'KeyW', 'ArrowDown', 'KeyS'].includes(event.code) || this.shell.blocked) return;
      event.preventDefault();
      if (event.repeat) return;
      if (event.code === 'ArrowDown' || event.code === 'KeyS') this.duck(Infinity);
      else this.jump();
    });
    this.input.keyboard?.on('keyup', (event: KeyboardEvent) => {
      if (event.code === 'ArrowDown' || event.code === 'KeyS') this.duckUntil = 0;
      else this.holding = false;
    });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.swipeFrom = p.y;
      this.jump();
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (this.swipeFrom === null || !p.isDown || p.y - this.swipeFrom < 28) return;
      this.swipeFrom = null;
      this.duck(this.time.now + 750);
    });
    this.input.on('pointerup', () => {
      this.swipeFrom = null;
      this.holding = false;
    });
  }

  begin() {
    this.hazards.clear(true, true);
    this.pickups.clear(true, true);
    this.metres = this.coins = 0;
    this.nextHazard = 1.4;
    this.duckUntil = 0;
    this.holding = false;
    this.player.setPosition(this.player.x, GROUND - 30).setVelocity(0).setAngle(0);
    this.setBody(false);
    this.setRunning(true);
  }

  setRunning(running: boolean) {
    this.playing = running;
    if (running) {
      this.physics.resume();
      this.player.play('run');
    } else {
      this.physics.pause();
      this.player.anims.pause();
    }
  }

  get score() {
    return Math.floor(this.metres) + this.coins * 10;
  }

  override update(_: number, delta: number) {
    if (!this.playing) return;
    const dt = Math.min(delta, 50) / 1000;
    const speed = speedAt(this.metres);
    this.metres += (speed * dt) / 40;
    for (const { sprite, factor } of this.layers) sprite.tilePositionX += speed * factor * dt;
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const grounded = body.blocked.down || body.touching.down;

    // Letting go early cuts the jump short.
    if (!this.holding && body.velocity.y < -330) body.setVelocityY(-330);
    if (this.ducking && this.time.now > this.duckUntil) this.setBody(false);
    if (!this.ducking) {
      if (grounded) this.player.play('run', true);
      else this.player.setTexture('jump').anims.stop();
    }

    for (const group of [this.hazards, this.pickups])
      for (const item of [...group.getChildren()] as Phaser.Physics.Arcade.Sprite[]) {
        item.setVelocityX(-speed * (item.texture.key.startsWith('bird') ? 1.12 : 1));
        if (item.x < -60) item.destroy();
      }
    this.nextHazard -= dt;
    if (this.nextHazard <= 0) {
      this.nextHazard = gapAt(this.metres, Math.random);
      this.addHazard();
    }
    this.shell.stat('score', this.score);
  }

  private addHazard() {
    const x = this.scale.width + 50;
    const kind = pickObstacle(this.metres, Math.random);
    if (kind === 'bird') {
      const bird = this.hazards.create(x, GROUND - 56, 'bird') as Phaser.Physics.Arcade.Sprite;
      bird.body!.setSize(40, 18);
    } else {
      const height = kind === 'tall' ? 70 : 40;
      const rock = this.hazards.create(x, GROUND - height / 2 + 2, kind) as Phaser.Physics.Arcade.Sprite;
      rock.body!.setSize(kind === 'tall' ? 24 : 34, height - 8);
      if (Math.random() < 0.55)
        for (const dx of [-46, 0, 46]) this.pickups.create(x + dx, GROUND - (dx ? 128 : 150), 'coin');
    }
  }

  private jump() {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (!this.playing || !(body.blocked.down || body.touching.down)) return;
    this.setBody(false);
    this.holding = true;
    body.setVelocityY(-JUMP);
    this.shell.sound('move');
  }

  private duck(until: number) {
    if (!this.playing) return;
    this.duckUntil = until;
    this.setBody(true);
    // In the air, ducking drops the runner quickly.
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (!body.blocked.down) body.setVelocityY(700);
  }

  /** Swaps pose and hitbox. The feet stay where they are. */
  private setBody(ducking: boolean) {
    this.ducking = ducking;
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (ducking) {
      this.player.anims.stop();
      this.player.setTexture('duck');
    } else this.player.setTexture('run0');
    body.setSize(26, ducking ? 28 : 52);
    body.setOffset(12, ducking ? 32 : 8);
  }

  private crash() {
    if (!this.playing) return;
    this.setRunning(false);
    this.player.setAngle(-14);
    this.cameras.main.shake(180, 0.008);
    this.events.emit('crash');
  }

  private paint() {
    texture(this, 'sky', 8, HEIGHT, (g) => {
      // Flat bands. Gradients are not drawn into generated textures.
      [0x6a2c62, 0x8a385f, 0xa84664, 0xc55c69, 0xd9705f, 0xee8a5c, 0xffa35c].forEach((color, i) => {
        g.fillStyle(color).fillRect(0, i * 44, 8, HEIGHT);
      });
    });
    const ridge = (key: string, height: number, color: number, points: [number, number][]) =>
      texture(this, key, 512, height, (g) => {
        g.fillStyle(color).beginPath().moveTo(0, height);
        for (const [x, y] of points) g.lineTo(x, y);
        g.lineTo(512, height).closePath().fillPath();
      });
    ridge('far', 222, 0xb8506a, [[0, 110], [40, 110], [58, 40], [150, 40], [172, 120], [250, 120], [268, 78], [330, 78], [352, 20], [430, 20], [458, 110], [512, 110]]);
    ridge('near', 150, 0x7f2f54, [[0, 90], [70, 90], [86, 40], [140, 40], [160, 100], [300, 100], [318, 58], [410, 58], [430, 90], [512, 90]]);
    texture(this, 'ground', 256, 78, (g) => {
      g.fillStyle(0x4a1d3b).fillRect(0, 0, 256, 78);
      g.fillStyle(0xffc46b).fillRect(0, 0, 256, 6);
      g.fillStyle(0x63294e);
      for (const [x, y, w] of [[20, 24, 40], [110, 46, 60], [190, 22, 30], [60, 60, 26]]) g.fillRoundedRect(x, y, w, 6, 3);
    });
    const runner = (key: string, draw: (g: Phaser.GameObjects.Graphics) => void) => texture(this, key, 50, 60, draw);
    const bodyAt = (g: Phaser.GameObjects.Graphics, y: number) => {
      g.fillStyle(0x2ec4b6).fillRoundedRect(10, y + 18, 28, 24, 9);
      g.fillStyle(0xffe3c2).fillCircle(26, y + 12, 11);
      g.fillStyle(0xff5a45).fillRoundedRect(13, y, 28, 8, 4).fillTriangle(14, y + 2, 14, y + 9, 0, y + 11);
      g.fillStyle(0x3b1f3a).fillCircle(31, y + 13, 2.2);
    };
    const legs = (g: Phaser.GameObjects.Graphics, a: [number, number], b: [number, number]) => {
      g.lineStyle(7, 0x23315c).lineBetween(20, 42, ...a).lineBetween(28, 42, ...b);
    };
    runner('run0', (g) => (legs(g, [12, 57], [36, 56]), bodyAt(g, 2)));
    runner('run1', (g) => (legs(g, [23, 57], [26, 50]), bodyAt(g, 4)));
    runner('jump', (g) => (legs(g, [10, 50], [38, 50]), bodyAt(g, 2)));
    runner('duck', (g) => {
      g.fillStyle(0x23315c).fillRoundedRect(4, 50, 30, 9, 4);
      g.fillStyle(0x2ec4b6).fillRoundedRect(4, 38, 30, 16, 8);
      g.fillStyle(0xffe3c2).fillCircle(37, 44, 10);
      g.fillStyle(0xff5a45).fillRoundedRect(26, 33, 23, 7, 3);
      g.fillStyle(0x3b1f3a).fillCircle(42, 45, 2.2);
    });
    const rock = (key: string, w: number, height: number) =>
      texture(this, key, w, height, (g) => {
        g.fillStyle(0x2a1230).fillPoints([new Phaser.Math.Vector2(0, height), new Phaser.Math.Vector2(w * 0.12, height * 0.35), new Phaser.Math.Vector2(w * 0.45, 0), new Phaser.Math.Vector2(w * 0.85, height * 0.25), new Phaser.Math.Vector2(w, height)], true);
        g.fillStyle(0x5c2c5c).fillTriangle(w * 0.2, height * 0.42, w * 0.45, height * 0.08, w * 0.5, height * 0.55);
      });
    rock('rock', 46, 40);
    rock('tall', 36, 70);
    texture(this, 'bird', 54, 34, (g) => {
      g.fillStyle(0x2a1230).fillEllipse(28, 20, 34, 15).fillTriangle(22, 18, 40, 18, 40, 0).fillTriangle(12, 17, 12, 25, 0, 21);
      g.fillStyle(0xffc933).fillTriangle(42, 14, 54, 10, 45, 20);
    });
    texture(this, 'coin', 24, 24, (g) => {
      g.fillStyle(0xe39a35).fillCircle(12, 12, 11);
      g.fillStyle(0xffe08a).fillCircle(12, 12, 8);
    });
  }
}

const main: GameMain = async (shell) => {
  const { t, client } = shell;
  const aspect = shell.stage.clientWidth / Math.max(1, shell.stage.clientHeight);
  const width = Math.round(Math.min(960, Math.max(500, HEIGHT * aspect)));
  const scene = new Runner(shell);
  await startPhaser(shell, width, HEIGHT, scene, GRAVITY);

  const showBest = () => shell.stat('best', client.bests.classic ?? 0);
  const start = () => {
    shell.hide();
    client.start();
    showBest();
    // Focus leaves the button, so Space jumps instead of pressing it.
    (document.activeElement as HTMLElement | null)?.blur();
    scene.begin();
  };
  const pause = () => {
    if (!scene.playing) return;
    scene.setRunning(false);
    shell.show({ title: t('paused'), actions: [{ label: 'resume', run: () => scene.setRunning(true) }, { label: 'newGame', run: start }] });
  };
  scene.events.on('crash', () => {
    const isBest = client.submitScore(scene.score);
    client.over(false);
    shell.sound('hit');
    showBest();
    setTimeout(() => {
      shell.sound('lose');
      shell.show({ title: t(isBest ? 'newBest' : 'lose'), detail: `${t('score')}: ${scene.score}`, actions: [{ label: 'again', run: start }] });
    }, 450);
  });
  client.on('pause', pause);
  shell.button('pause', 'pause', pause);
  shell.stat('score', 0);
  showBest();
  shell.show({ title: shell.title, actions: [{ label: 'play', run: start }] });
};
export { css };
export default main;
