import * as Phaser from 'phaser';

export class PreloadScene extends Phaser.Scene {
  public static readonly KEY = 'PreloadScene';

  constructor() {
    super({ key: PreloadScene.KEY });
  }

  public preload(): void {
    // Show a sleek progress bar in canvas if loading takes time
    const { width, height } = this.scale;
    const progressBg = this.add.graphics();
    const progressBar = this.add.graphics();

    progressBg.fillStyle(0x182234, 0.8);
    progressBg.fillRoundedRect(width * 0.2, height * 0.48, width * 0.6, 12, 6);

    this.load.on('progress', (value: number) => {
      progressBar.clear();
      progressBar.fillStyle(0xf59e0b, 1);
      progressBar.fillRoundedRect(width * 0.2, height * 0.48, width * 0.6 * value, 12, 6);
    });

    // Generate procedural dice and game textures offline
    this.createProceduralAssets();
  }

  public create(): void {
    // Assets ready, emit ready event to PhaserGame container
    this.game.events.emit('PRELOAD_COMPLETE');
  }

  private createProceduralAssets(): void {
    // Generate 6 high-res dice faces if not already in cache
    for (let i = 1; i <= 6; i++) {
      if (!this.textures.exists(`dice-${i}`)) {
        this.generateDiceTexture(i);
      }
    }

    // Generate 4 player piece textures (Red, Green, Yellow, Blue) with 2.5D lighting
    const colors = [
      { key: 'piece-red', main: 0xef4444, dark: 0x991b1b, light: 0xfca5a5 },
      { key: 'piece-green', main: 0x10b981, dark: 0x065f46, light: 0x6ee7b7 },
      { key: 'piece-yellow', main: 0xf59e0b, dark: 0x92400e, light: 0xfde68a },
      { key: 'piece-blue', main: 0x3b82f6, dark: 0x1e40af, light: 0x93c5fd },
    ];

    colors.forEach((c) => {
      if (!this.textures.exists(c.key)) {
        this.generatePieceTexture(c.key, c.main, c.dark, c.light);
      }
    });
  }

  private generateDiceTexture(value: number): void {
    const size = 128;
    const g = this.make.graphics({ x: 0, y: 0 });

    // Dice base - rounded rectangle with subtle gradient & shadow
    g.fillStyle(0x0f172a, 0.4);
    g.fillRoundedRect(4, 8, size - 8, size - 8, 20);

    g.fillStyle(0xffffff, 1);
    g.fillRoundedRect(4, 4, size - 8, size - 8, 20);

    // Inner bevel
    g.lineStyle(3, 0xe2e8f0, 1);
    g.strokeRoundedRect(5, 5, size - 10, size - 10, 19);

    // Pip configurations
    const dotColor = 0x1e293b;
    const r = 9;
    const pips: Record<number, Array<[number, number]>> = {
      1: [[64, 64]],
      2: [[40, 40], [88, 88]],
      3: [[38, 38], [64, 64], [90, 90]],
      4: [[40, 40], [88, 40], [40, 88], [88, 88]],
      5: [[38, 38], [90, 38], [64, 64], [38, 90], [90, 90]],
      6: [[40, 34], [40, 64], [40, 94], [88, 34], [88, 64], [88, 94]],
    };

    const dots = pips[value] || [];
    g.fillStyle(dotColor, 1);
    dots.forEach(([x, y]) => {
      g.fillCircle(x, y, r);
    });

    g.generateTexture(`dice-${value}`, size, size);
    g.destroy();
  }

  private generatePieceTexture(key: string, mainColor: number, darkColor: number, lightColor: number): void {
    const size = 96;
    const g = this.make.graphics({ x: 0, y: 0 });

    // Drop shadow
    g.fillStyle(0x000000, 0.4);
    g.fillEllipse(48, 80, 56, 20);

    // Piece Base rim
    g.fillStyle(darkColor, 1);
    g.fillRoundedRect(22, 58, 52, 20, 10);

    // Piece Body
    g.fillStyle(mainColor, 1);
    g.fillRoundedRect(24, 42, 48, 28, 8);

    // Piece Neck & Head
    g.fillCircle(48, 30, 18);

    // Specular highlight on head
    g.fillStyle(lightColor, 0.8);
    g.fillCircle(43, 25, 7);

    g.generateTexture(key, size, size);
    g.destroy();
  }
}
