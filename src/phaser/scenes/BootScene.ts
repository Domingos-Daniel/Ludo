import * as Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  public static readonly KEY = 'BootScene';

  constructor() {
    super({ key: BootScene.KEY });
  }

  public init(): void {
    // Configure canvas scaling and background
    this.cameras.main.setBackgroundColor('#0d1424');
  }

  public preload(): void {
    // Minimal boot assets if needed
  }

  public create(): void {
    // Transition to asset preloading scene
    this.scene.start('PreloadScene');
  }
}
