import * as Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { PreloadScene } from './scenes/PreloadScene';

export interface PhaserGameConfig {
  parent: string | HTMLElement;
  width?: number;
  height?: number;
}

export class PhaserGame {
  private game: Phaser.Game | null = null;

  constructor(config: PhaserGameConfig) {
    this.init(config);
  }

  private init(config: PhaserGameConfig): void {
    const parentElement =
      typeof config.parent === 'string'
        ? document.getElementById(config.parent)
        : config.parent;

    if (!parentElement) {
      console.warn('PhaserGame: parent element not found for mounting canvas');
      return;
    }

    const phaserConfig: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: parentElement,
      width: config.width ?? 720,
      height: config.height ?? 720,
      backgroundColor: '#0d1424',
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: 720,
        height: 720,
      },
      scene: [BootScene, PreloadScene],
      physics: {
        default: 'arcade',
        arcade: {
          debug: false,
        },
      },
      render: {
        antialias: true,
        pixelArt: false,
        roundPixels: true,
      },
    };

    this.game = new Phaser.Game(phaserConfig);
  }

  public getGame(): Phaser.Game | null {
    return this.game;
  }

  public destroy(): void {
    if (this.game) {
      this.game.destroy(true);
      this.game = null;
    }
  }
}
