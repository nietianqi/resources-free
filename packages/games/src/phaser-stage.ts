import * as Phaser from 'phaser';
import type { Shell } from '@gp/game-sdk';

/** Starts Phaser inside the shell. The world has a fixed size and is scaled to fit the stage, which centres it. */
export function startPhaser(shell: Shell, width: number, height: number, scene: Phaser.Scene, gravity = 0): Promise<Phaser.Game> {
  return new Promise((resolve) => {
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: shell.stage,
      width,
      height,
      transparent: true,
      banner: false,
      audio: { noAudio: true }, // sound goes through the SDK
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.NO_CENTER },
      physics: { default: 'arcade', arcade: { gravity: { x: 0, y: gravity } } },
      scene,
      callbacks: { postBoot: (instance) => resolve(instance) },
    });
    game.canvas?.setAttribute('role', 'img');
  });
}

/** Draws a texture once and stores it under `key`. */
export function texture(scene: Phaser.Scene, key: string, width: number, height: number, draw: (g: Phaser.GameObjects.Graphics) => void): void {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g);
  g.generateTexture(key, width, height);
  g.destroy();
}
