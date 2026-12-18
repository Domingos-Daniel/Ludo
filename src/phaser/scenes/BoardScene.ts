import Phaser from 'phaser';
import { GameEngine } from '../../game/core/GameEngine';
import { GameEventType } from '../../game/core/GameEvents';
import { PlayerColor, PieceModel, PieceState } from '../../game/board/PieceState';
import { COLOR_PATHS, MAIN_PATH_GRID_COORDS, SAFE_CELL_INDICES } from '../../game/board/BoardPath';
import {
  PAWN_PALETTES,
  PIECE_STYLES,
  PieceStyleId,
  CreaturePose,
  getCreatureTextureKey,
  getCreatureSpritePath,
  normalizePieceStyleId,
} from '../../game/board/PieceCatalog';
import {
  GUARDIANS_CONFIG,
  GuardianConfig,
  getGuardianConfig,
} from '../../game/board/guardians.config';
import { ActiveFatalitySequence } from '../../game/fatality/FatalityDirector';
import { AudioService, SoundEffect } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { StorageService } from '../../services/StorageService';

interface PieceVisual {
  pieceId: string;
  styleId: PieceStyleId;
  color: PlayerColor;
  container: Phaser.GameObjects.Container;
  pawnBody: Phaser.GameObjects.Container;
  pawnSprite: Phaser.GameObjects.Image;
  teamBase: Phaser.GameObjects.Graphics;
  shadow: Phaser.GameObjects.Ellipse;
  glowRing: Phaser.GameObjects.Arc;
  restX: number;
  restY: number;
  restScale: number;
  badge?: Phaser.GameObjects.Container;
  badgeText?: Phaser.GameObjects.Text;
  shieldGraphic?: Phaser.GameObjects.Graphics;
}

export class BoardScene extends Phaser.Scene {
  private engine!: GameEngine;
  private boardLayer!: Phaser.GameObjects.Container;
  private piecesLayer!: Phaser.GameObjects.Container;
  private effectsLayer!: Phaser.GameObjects.Container;
  private pieceVisuals: Map<string, PieceVisual> = new Map();
  private previewDots: Phaser.GameObjects.GameObject[] = [];
  private boardSize = 720;
  private cellSize = 48;
  private baseCameraZoom = 1;

  // Active Fatality tracking for clean skip/cancel restoration
  private fatalityVignette: Phaser.GameObjects.Rectangle | null = null;
  private fatalityNodes: Phaser.GameObjects.GameObject[] = [];
  private fatalityTimers: Phaser.Time.TimerEvent[] = [];
  private activeFatalityAttackerId?: string;
  private activeFatalityOriginalStyle?: PieceStyleId;
  private activeFatalityVictimId?: string;
  private activeFatalityImpactCoord: { x: number; y: number } | null = null;
  private climaxVisualPlayed = false;

  constructor() {
    super({ key: 'BoardScene' });
  }

  public init(data: { engine: GameEngine }): void {
    this.engine = data.engine;
    this.boardSize = this.engine.getBoardModel().size;
    this.cellSize = this.boardSize / 15;
  }

  public preload(): void {
    const poses: CreaturePose[] = ['idle', 'attack1', 'attack2', 'skill'];
    PIECE_STYLES.forEach((st) => {
      poses.forEach((pose) => {
        const key = getCreatureTextureKey(st.id, pose);
        if (!this.textures.exists(key)) {
          this.load.image(key, getCreatureSpritePath(st.id, pose));
        }
      });
    });

    GUARDIANS_CONFIG.forEach((guardian) => {
      guardian.fatalityFrames.forEach((frame) => {
        if (!this.textures.exists(frame.key)) {
          this.load.image(frame.key, frame.path);
        }
      });
    });
  }

  public create(): void {
    this.boardLayer = this.add.container(0, 0);
    this.effectsLayer = this.add.container(0, 0);
    this.piecesLayer = this.add.container(0, 0);

    this.ensureProceduralTextures();
    this.drawBoardBackground();
    this.drawBases();
    this.drawMainPathCells();
    this.drawHomeColumns();
    this.drawCenterVictoryTriangle();
    this.createGuardianArenaAmbience();

    this.createPieces();
    this.updateAllPiecePositions();
    this.setupEngineEventListeners();

    this.scale.on('resize', this.handleResize, this);
    this.handleResize();
  }

  private handleResize(): void {
    const cam = this.cameras.main;
    if (!cam) return;

    const width = this.scale.width;
    const height = this.scale.height;
    const frameSpan = this.boardSize + 52;
    const availW = Math.max(200, width - 12);
    const availH = Math.max(200, height - 12);
    const scale = Math.min(availW / frameSpan, availH / frameSpan);

    this.baseCameraZoom = scale;
    if (!this.engine?.isInputBlocked()) {
      cam.setZoom(scale);
      cam.centerOn(this.boardSize / 2, this.boardSize / 2);
    }
  }

  /**
   * Generates supersampled Canvas2D textures for Exotic Realms cosmic obsidian & temple-stone surfaces
   */
  private ensureProceduralTextures(): void {
    this.createAstralBedTexture();
    this.createRealmCourtyardTexture();
  }

  private createAstralBedTexture(): void {
    const key = 'ludo-astral-bed';
    if (this.textures.exists(key)) return;

    const tex = this.textures.createCanvas(key, this.boardSize, this.boardSize);
    if (!tex) return;
    const ctx = tex.getContext();

    // Deep cosmic sapphire-obsidian stone bed
    const baseGrad = ctx.createRadialGradient(
      this.boardSize * 0.5,
      this.boardSize * 0.5,
      this.boardSize * 0.08,
      this.boardSize * 0.5,
      this.boardSize * 0.5,
      this.boardSize * 0.78
    );
    baseGrad.addColorStop(0, '#122240');
    baseGrad.addColorStop(0.55, '#0b162c');
    baseGrad.addColorStop(1, '#070e1d');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, this.boardSize, this.boardSize);

    // Subtle carved temple stone grain & starlight flecks
    for (let y = 0; y < this.boardSize; y += 6) {
      const alpha = ((y * 19) % 10) / 260;
      ctx.fillStyle = y % 12 === 0 ? `rgba(168, 85, 247, ${alpha})` : `rgba(2, 6, 14, ${alpha * 2})`;
      ctx.fillRect(0, y, this.boardSize, 1.5);
    }

    for (let i = 0; i < 64; i++) {
      const sx = ((i * 137) % (this.boardSize - 16)) + 8;
      const sy = ((i * 251) % (this.boardSize - 16)) + 8;
      const r = i % 4 === 0 ? 1.4 : 0.85;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(253, 230, 138, 0.25)' : 'rgba(196, 181, 253, 0.24)';
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    tex.refresh();
  }

  private createRealmCourtyardTexture(): void {
    const key = 'ludo-realm-courtyard';
    if (this.textures.exists(key)) return;

    const size = Math.round(this.cellSize * 6);
    const tex = this.textures.createCanvas(key, size, size);
    if (!tex) return;
    const ctx = tex.getContext();

    // Carved sapphire-obsidian temple sanctum floor
    const grad = ctx.createRadialGradient(size * 0.5, size * 0.46, size * 0.05, size * 0.5, size * 0.5, size * 0.72);
    grad.addColorStop(0, '#1d3257');
    grad.addColorStop(0.6, '#12203b');
    grad.addColorStop(1, '#0b1426');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle stone masonry lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    for (let i = Math.round(size / 4); i < size; i += Math.round(size / 4)) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
    }

    // Antique gold diagonal rune seams
    ctx.strokeStyle = 'rgba(234, 179, 8, 0.2)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(size, size);
    ctx.moveTo(size, 0);
    ctx.lineTo(0, size);
    ctx.stroke();

    // Inner arcane rune circle & sanctum diamond
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.26)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.5, size * 0.26, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(253, 230, 138, 0.22)';
    ctx.strokeRect(size * 0.14, size * 0.14, size * 0.72, size * 0.72);

    tex.refresh();
  }

  private fitSpriteToBox(
    sprite: Phaser.GameObjects.Image,
    key: string,
    maxW: number,
    maxH: number
  ): void {
    if (!this.textures.exists(key)) return;
    sprite.setTexture(key);
    const frame = sprite.frame;
    const fw = Math.max(1, frame.realWidth || frame.width || 120);
    const fh = Math.max(1, frame.realHeight || frame.height || 120);
    const ratio = Math.min(maxW / fw, maxH / fh);
    sprite.setDisplaySize(Math.round(fw * ratio), Math.round(fh * ratio));
  }

  private setPiecePose(visual: PieceVisual, pose: CreaturePose, boxSize: number = 46): void {
    const key = getCreatureTextureKey(visual.styleId, pose);
    this.fitSpriteToBox(visual.pawnSprite, key, boxSize, boxSize);
  }

  /**
   * Exotic Realms carved sapphire-obsidian outer stone frame, antique gold bevel, and astral corner crystals
   */
  private drawBoardBackground(): void {
    const g = this.add.graphics();
    const pad = 22;

    // Outer deep sapphire-obsidian stone casing
    g.fillStyle(0x0d182d, 1);
    g.fillRoundedRect(-pad, -pad, this.boardSize + pad * 2, this.boardSize + pad * 2, 26);
    g.lineStyle(3, 0x26406e, 1);
    g.strokeRoundedRect(-pad, -pad, this.boardSize + pad * 2, this.boardSize + pad * 2, 26);

    // Inner brushed antique gold lip
    g.lineStyle(1.6, 0xb45309, 0.85);
    g.strokeRoundedRect(-pad + 4, -pad + 4, this.boardSize + (pad - 4) * 2, this.boardSize + (pad - 4) * 2, 22);

    // Inner recessed abyssal moat
    g.fillStyle(0x060d1a, 1);
    g.fillRoundedRect(-9, -9, this.boardSize + 18, this.boardSize + 18, 18);

    // Radiant antique gold inlaid fillet around the playing surface
    g.lineStyle(2.5, 0xeab308, 0.96);
    g.strokeRoundedRect(-4, -4, this.boardSize + 8, this.boardSize + 8, 15);

    this.boardLayer.add(g);

    // Cosmic sapphire-obsidian inlaid bed beneath all tiles
    const bedImage = this.add.image(this.boardSize / 2, this.boardSize / 2, 'ludo-astral-bed');
    bedImage.setDisplaySize(this.boardSize, this.boardSize);
    this.boardLayer.add(bedImage);

    // Glowing Astral Amethyst & Gold corner crystal medallions
    const crystals = this.add.graphics();
    const crystalOffset = -11;
    const crystalPositions = [
      { x: crystalOffset, y: crystalOffset },
      { x: this.boardSize - crystalOffset, y: crystalOffset },
      { x: crystalOffset, y: this.boardSize - crystalOffset },
      { x: this.boardSize - crystalOffset, y: this.boardSize - crystalOffset },
    ];

    crystalPositions.forEach((pos) => {
      crystals.fillStyle(0x7e22ce, 0.42);
      crystals.fillCircle(pos.x, pos.y, 9.5);
      crystals.fillStyle(0xeab308, 1);
      crystals.fillCircle(pos.x, pos.y, 6.2);
      crystals.fillStyle(0xa855f7, 1);
      crystals.fillCircle(pos.x, pos.y, 4.2);
      crystals.fillStyle(0xf3e8ff, 0.95);
      crystals.fillCircle(pos.x - 1.1, pos.y - 1.1, 1.8);
    });
    this.boardLayer.add(crystals);
  }

  /**
   * 4 Elemental Realm Bases with carved sapphire sanctum courtyards & gold-rimmed rune sockets
   */
  private drawBases(): void {
    const quadrants: Array<{
      color: PlayerColor;
      x: number;
      y: number;
      hex: number;
      lightHex: number;
      darkHex: number;
    }> = [
      { color: PlayerColor.RED, x: 0, y: 0, hex: 0xc81e3a, lightHex: 0xfb7185, darkHex: 0x6c0c1f },
      { color: PlayerColor.GREEN, x: this.cellSize * 9, y: 0, hex: 0x15803d, lightHex: 0x4ade80, darkHex: 0x09421f },
      { color: PlayerColor.YELLOW, x: this.cellSize * 9, y: this.cellSize * 9, hex: 0xd97706, lightHex: 0xfbbf24, darkHex: 0x78350f },
      { color: PlayerColor.BLUE, x: 0, y: this.cellSize * 9, hex: 0x1d4ed8, lightHex: 0x60a5fa, darkHex: 0x112a78 },
    ];

    quadrants.forEach((q) => {
      const g = this.add.graphics();
      const baseW = this.cellSize * 6;
      const baseH = this.cellSize * 6;
      const margin = 3;

      // Dark elemental stone outer bevel
      g.fillStyle(q.darkHex, 1);
      g.fillRoundedRect(q.x + margin, q.y + margin, baseW - margin * 2, baseH - margin * 2, 14);

      // Vivid elemental team realm wall
      g.fillStyle(q.hex, 1);
      g.fillRoundedRect(q.x + margin + 2, q.y + margin + 2, baseW - (margin + 2) * 2, baseH - (margin + 2) * 2, 12);

      // Luminous inner rim highlight
      g.lineStyle(1.5, q.lightHex, 0.72);
      g.strokeRoundedRect(q.x + margin + 4, q.y + margin + 4, baseW - (margin + 4) * 2, baseH - (margin + 4) * 2, 11);

      // Antique gold filigree inlay
      const goldInset = 12;
      g.lineStyle(1.6, 0xfde68a, 0.85);
      g.strokeRoundedRect(q.x + goldInset, q.y + goldInset, baseW - goldInset * 2, baseH - goldInset * 2, 10);

      // Obsidian recess framing the sanctum courtyard
      const padInset = 22;
      g.fillStyle(0x081121, 1);
      g.fillRoundedRect(q.x + padInset - 3, q.y + padInset - 3, baseW - (padInset - 3) * 2, baseH - (padInset - 3) * 2, 12);

      this.boardLayer.add(g);

      // Carved sapphire temple sanctum courtyard
      const innerSize = baseW - padInset * 2;
      const courtyard = this.add.image(
        q.x + baseW / 2,
        q.y + baseH / 2,
        'ludo-realm-courtyard'
      );
      courtyard.setDisplaySize(innerSize, innerSize);
      this.boardLayer.add(courtyard);

      // Antique gold trim framing the sanctum courtyard
      const frame = this.add.graphics();
      frame.lineStyle(2, 0xeab308, 0.94);
      frame.strokeRoundedRect(q.x + padInset, q.y + padInset, innerSize, innerSize, 8);
      this.boardLayer.add(frame);

      // 4 Glowing rune-ringed gold & obsidian guardian sockets
      const pathInfo = COLOR_PATHS[q.color];
      pathInfo.baseCoords.forEach((coord) => {
        const px = (coord.gridX + 0.5) * this.cellSize;
        const py = (coord.gridY + 0.5) * this.cellSize;

        const pod = this.add.graphics();
        // Outer recessed astral aura
        pod.fillStyle(q.hex, 0.28);
        pod.fillCircle(px, py, 25.5);

        // Antique gold collar ring
        pod.fillStyle(0xd97706, 1);
        pod.fillCircle(px, py, 23);
        pod.lineStyle(1.6, 0xfde68a, 0.95);
        pod.strokeCircle(px, py, 22);

        // Deep obsidian rune dish (high contrast behind every guardian sprite)
        pod.fillStyle(0x0c172b, 1);
        pod.fillCircle(px, py, 19);

        // Glowing team rune circle inside socket
        pod.fillStyle(q.hex, 0.22);
        pod.fillCircle(px, py, 15.5);
        pod.lineStyle(1.6, q.lightHex, 0.85);
        pod.strokeCircle(px, py, 14.5);

        // Center astral gem dot
        pod.fillStyle(q.lightHex, 0.9);
        pod.fillCircle(px, py, 4);

        this.boardLayer.add(pod);
      });
    });
  }

  /**
   * 52-Cell Main Track in carved temple limestone with astral amethyst safe star stones & elemental start tiles
   */
  private drawMainPathCells(): void {
    const g = this.add.graphics();
    // Add tile layer FIRST so stars and start arrows render ON TOP of tiles!
    this.boardLayer.add(g);

    MAIN_PATH_GRID_COORDS.forEach((coord, index) => {
      const cx = coord.gridX * this.cellSize;
      const cy = coord.gridY * this.cellSize;
      const isSafe = SAFE_CELL_INDICES.includes(index);

      // Default warm carved temple limestone (high contrast for every creature sprite & dark board mortar)
      let fillHex = 0xe7decb;
      let bevelLightHex = 0xfaf5e8;
      let bevelDarkHex = 0xb3a790;
      let borderHex = 0x263859;

      if (isSafe && index % 13 !== 0) {
        // Astral Amethyst sanctuary star stone
        fillHex = 0x3b2667;
        bevelLightHex = 0xa855f7;
        bevelDarkHex = 0x1e113b;
        borderHex = 0xfde68a;
      }

      if (index === 0) {
        fillHex = 0xc81e3a;
        bevelLightHex = 0xfb7185;
        bevelDarkHex = 0x6c0c1f;
        borderHex = 0xfde68a;
      } else if (index === 13) {
        fillHex = 0x15803d;
        bevelLightHex = 0x4ade80;
        bevelDarkHex = 0x09421f;
        borderHex = 0xfde68a;
      } else if (index === 26) {
        fillHex = 0xd97706;
        bevelLightHex = 0xfbbf24;
        bevelDarkHex = 0x78350f;
        borderHex = 0xfde68a;
      } else if (index === 39) {
        fillHex = 0x1d4ed8;
        bevelLightHex = 0x60a5fa;
        bevelDarkHex = 0x112a78;
        borderHex = 0xfde68a;
      }

      const inset = 2;
      const tileW = this.cellSize - inset * 2;

      // Beveled temple stone base
      g.fillStyle(bevelDarkHex, 1);
      g.fillRoundedRect(cx + inset, cy + inset, tileW, tileW, 6);

      g.fillStyle(fillHex, 1);
      g.fillRoundedRect(cx + inset + 1, cy + inset + 1, tileW - 2.5, tileW - 2.5, 5);

      // Top/Left chamfer highlight
      g.lineStyle(1.2, bevelLightHex, 0.85);
      g.lineBetween(cx + inset + 4, cy + inset + 2.5, cx + inset + tileW - 5, cy + inset + 2.5);
      g.lineBetween(cx + inset + 2.5, cy + inset + 4, cx + inset + 2.5, cy + inset + tileW - 5);

      // Stone joint border
      g.lineStyle(1.4, borderHex, 0.95);
      g.strokeRoundedRect(cx + inset, cy + inset, tileW, tileW, 6);

      // Start square directional chevron (rendered above `g`)
      if (index % 13 === 0) {
        const centerX = (coord.gridX + 0.5) * this.cellSize;
        const centerY = (coord.gridY + 0.5) * this.cellSize;
        const arrow = this.add.graphics();
        arrow.fillStyle(0xfbf6e8, 0.98);
        arrow.lineStyle(1.2, 0x0b1426, 0.65);
        if (index === 0) {
          arrow.fillTriangle(centerX + 10, centerY, centerX - 5, centerY - 7, centerX - 5, centerY + 7);
        } else if (index === 13) {
          arrow.fillTriangle(centerX, centerY + 10, centerX - 7, centerY - 5, centerX + 7, centerY - 5);
        } else if (index === 26) {
          arrow.fillTriangle(centerX - 10, centerY, centerX + 5, centerY - 7, centerX + 5, centerY + 7);
        } else if (index === 39) {
          arrow.fillTriangle(centerX, centerY - 10, centerX - 7, centerY + 5, centerX + 7, centerY + 5);
        }
        this.boardLayer.add(arrow);
      }

      // Radiant Gold Star on Astral Safe Cells (rendered above `g`)
      if (isSafe && index % 13 !== 0) {
        const sx = (coord.gridX + 0.5) * this.cellSize;
        const sy = (coord.gridY + 0.5) * this.cellSize;
        const starG = this.add.graphics();
        this.drawVectorStar(starG, sx, sy + 1, 5, 13, 5.8, 0x451a03, 0x451a03);
        this.drawVectorStar(starG, sx, sy, 5, 12.5, 5.6, 0xfde68a, 0xb45309);
        this.boardLayer.add(starG);
      }
    });
  }

  private drawVectorStar(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    points: number,
    outerR: number,
    innerR: number,
    fillHex: number,
    strokeHex: number
  ): void {
    const step = Math.PI / points;
    const verts: Phaser.Math.Vector2[] = [];
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = i * step - Math.PI / 2;
      verts.push(
        new Phaser.Math.Vector2(
          cx + Math.cos(angle) * r,
          cy + Math.sin(angle) * r
        )
      );
    }
    g.fillStyle(fillHex, 1);
    g.fillPoints(verts, true);
    g.lineStyle(1.3, strokeHex, 0.9);
    g.strokePoints(verts, true);
  }

  /**
   * Glowing Elemental Home Columns with antique gold trim & crisp step numerals
   */
  private drawHomeColumns(): void {
    const homeConfig: Array<{ color: PlayerColor; hex: number; lightHex: number; darkHex: number }> = [
      { color: PlayerColor.RED, hex: 0xc81e3a, lightHex: 0xfb7185, darkHex: 0x6c0c1f },
      { color: PlayerColor.GREEN, hex: 0x15803d, lightHex: 0x4ade80, darkHex: 0x09421f },
      { color: PlayerColor.YELLOW, hex: 0xd97706, lightHex: 0xfbbf24, darkHex: 0x78350f },
      { color: PlayerColor.BLUE, hex: 0x1d4ed8, lightHex: 0x60a5fa, darkHex: 0x112a78 },
    ];

    const g = this.add.graphics();
    // Add tile layer FIRST so step numbers render ON TOP of colored tiles!
    this.boardLayer.add(g);

    homeConfig.forEach((cfg) => {
      const pathInfo = COLOR_PATHS[cfg.color];
      pathInfo.homePathGridCoords.forEach((coord, stepIdx) => {
        const cx = coord.gridX * this.cellSize;
        const cy = coord.gridY * this.cellSize;
        const inset = 2;
        const tileW = this.cellSize - inset * 2;

        g.fillStyle(cfg.darkHex, 1);
        g.fillRoundedRect(cx + inset, cy + inset, tileW, tileW, 6);

        g.fillStyle(cfg.hex, 1);
        g.fillRoundedRect(cx + inset + 1, cy + inset + 1, tileW - 2.5, tileW - 2.5, 5);

        g.lineStyle(1.1, cfg.lightHex, 0.78);
        g.lineBetween(cx + inset + 4, cy + inset + 2.5, cx + inset + tileW - 5, cy + inset + 2.5);

        g.lineStyle(1.5, 0xfde68a, 0.92);
        g.strokeRoundedRect(cx + inset, cy + inset, tileW, tileW, 6);

        const center = (coord.gridX + 0.5) * this.cellSize;
        const centerY = (coord.gridY + 0.5) * this.cellSize;
        const stepText = this.add.text(center, centerY, `${stepIdx + 1}`, {
          fontSize: '14px',
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontStyle: 'bold',
          color: '#fbf6e8',
          stroke: '#091224',
          strokeThickness: 2.8,
        }).setOrigin(0.5).setAlpha(0.95);
        this.boardLayer.add(stepText);
      });
    });
  }

  /**
   * Cosmic Astral Vortex Center Victory Arena with elemental triangles, antique gold dividers, and crown medallion
   */
  private drawCenterVictoryTriangle(): void {
    const g = this.add.graphics();
    const cx = 7.5 * this.cellSize;
    const cy = 7.5 * this.cellSize;
    const half = 1.5 * this.cellSize;

    // Red (left), Green (top), Yellow (right), Blue (bottom)
    g.fillStyle(0xb81832, 1);
    g.fillTriangle(cx - half, cy - half, cx - half, cy + half, cx, cy);
    g.fillStyle(0xf43f5e, 0.4);
    g.fillTriangle(cx - half, cy - half, cx - half, cy, cx, cy);

    g.fillStyle(0x15803d, 1);
    g.fillTriangle(cx - half, cy - half, cx + half, cy - half, cx, cy);
    g.fillStyle(0x4ade80, 0.35);
    g.fillTriangle(cx - half, cy - half, cx, cy - half, cx, cy);

    g.fillStyle(0xd97706, 1);
    g.fillTriangle(cx + half, cy - half, cx + half, cy + half, cx, cy);
    g.fillStyle(0xfbbf24, 0.4);
    g.fillTriangle(cx + half, cy - half, cx + half, cy, cx, cy);

    g.fillStyle(0x1d4ed8, 1);
    g.fillTriangle(cx - half, cy + half, cx + half, cy + half, cx, cy);
    g.fillStyle(0x60a5fa, 0.38);
    g.fillTriangle(cx - half, cy + half, cx, cy + half, cx, cy);

    // Antique gold frame and diagonal inlays
    g.lineStyle(2.8, 0xeab308, 1);
    g.strokeRect(cx - half, cy - half, half * 2, half * 2);
    g.lineBetween(cx - half, cy - half, cx + half, cy + half);
    g.lineBetween(cx - half, cy + half, cx + half, cy - half);

    // Center astral vortex & antique gold crown medallion
    g.fillStyle(0x7e22ce, 0.36);
    g.fillCircle(cx, cy, 26);
    g.fillStyle(0x0a1428, 1);
    g.fillCircle(cx, cy, 22);
    g.lineStyle(2.8, 0xeab308, 1);
    g.strokeCircle(cx, cy, 22);
    g.lineStyle(1.4, 0xc084fc, 0.85);
    g.strokeCircle(cx, cy, 18.2);

    // Vector Gold Crown Emblem
    const crown = this.add.graphics();
    const crownPts = [
      new Phaser.Math.Vector2(cx - 10, cy + 6),
      new Phaser.Math.Vector2(cx - 11, cy - 5),
      new Phaser.Math.Vector2(cx - 5, cy + 1),
      new Phaser.Math.Vector2(cx, cy - 8),
      new Phaser.Math.Vector2(cx + 5, cy + 1),
      new Phaser.Math.Vector2(cx + 11, cy - 5),
      new Phaser.Math.Vector2(cx + 10, cy + 6),
    ];
    crown.fillStyle(0xfde68a, 1);
    crown.fillPoints(crownPts, true);
    crown.lineStyle(1.1, 0x78350f, 1);
    crown.strokePoints(crownPts, true);

    this.boardLayer.add(g);
    this.boardLayer.add(crown);
  }

  /**
   * Connects the active Guardian selected in MainMenu to the Arena lighting, border aura, and ambient motes
   */
  private createGuardianArenaAmbience(): void {
    const activeStyle = StorageService.getInstance().getPieceStyle();
    const guardian = getGuardianConfig(activeStyle);
    const cx = this.boardSize / 2;
    const cy = this.boardSize / 2;

    // Subtle guardian realm aura ring around the board perimeter & center sanctum
    const aura = this.add.graphics();
    aura.lineStyle(3, guardian.corPrimariaHex, 0.36);
    aura.strokeRoundedRect(-12, -12, this.boardSize + 24, this.boardSize + 24, 20);
    aura.lineStyle(2.2, guardian.corPrimariaHex, 0.42);
    aura.strokeCircle(cx, cy, 32);
    this.boardLayer.add(aura);

    // Gentle pulsing center sanctum glow in the Guardian's primary elemental color
    const sanctumGlow = this.add.circle(cx, cy, 29, guardian.corPrimariaHex, 0.14);
    this.boardLayer.add(sanctumGlow);
    this.tweens.add({
      targets: sanctumGlow,
      alpha: 0.28,
      scale: 1.12,
      yoyo: true,
      repeat: -1,
      duration: 2100,
      ease: 'Sine.easeInOut',
    });

    // Ambient floating elemental motes drifting along board perimeter
    const perimeterSpots = [
      { x: -12, y: this.boardSize * 0.22 },
      { x: -12, y: this.boardSize * 0.78 },
      { x: this.boardSize + 12, y: this.boardSize * 0.22 },
      { x: this.boardSize + 12, y: this.boardSize * 0.78 },
      { x: this.boardSize * 0.24, y: -12 },
      { x: this.boardSize * 0.76, y: -12 },
      { x: this.boardSize * 0.24, y: this.boardSize + 12 },
      { x: this.boardSize * 0.76, y: this.boardSize + 12 },
    ];

    perimeterSpots.forEach((spot, idx) => {
      const color = idx % 2 === 0 ? guardian.corPrimariaHex : guardian.corSecundariaHex;
      const mote = this.add.circle(spot.x, spot.y, idx % 2 === 0 ? 3.2 : 2.4, color, 0.65);
      this.boardLayer.add(mote);
      this.tweens.add({
        targets: mote,
        y: spot.y - 12,
        alpha: 0.15,
        yoyo: true,
        repeat: -1,
        duration: 1800 + idx * 240,
        ease: 'Sine.easeInOut',
      });
    });
  }

  /**
   * Creates mythic creature pieces seated atop unmistakably team-colored brushed-gold pedestals
   */
  private createPieces(): void {
    const state = this.engine.getState();
    const allPieces = state.players.flatMap((p) => p.pieces);

    state.players.forEach((player) => {
      const styleId = normalizePieceStyleId(player.pieceStyle);
      player.pieces.forEach((piece) => {
        const pal = PAWN_PALETTES[piece.color];
        const container = this.add.container(0, 0);

        // Selection golden halo under pedestal
        const glowRing = this.add.arc(0, 8, 22, 0, 360, false, pal.glowHex, 0.28);
        glowRing.setStrokeStyle(3.5, 0xfde68a, 0);
        glowRing.setAlpha(0);

        // Soft ground shadow
        const shadow = this.add.ellipse(0, 13, 36, 14, 0x000000, 0.48);

        // Unmistakable team-colored sculpted enamel & gold base disc under each creature
        const teamBase = this.add.graphics();
        teamBase.fillStyle(pal.darkHex, 1);
        teamBase.fillEllipse(0, 11, 35, 14);
        teamBase.fillStyle(pal.midHex, 1);
        teamBase.fillEllipse(0, 9.5, 33, 12.5);
        teamBase.lineStyle(2, 0xfde68a, 0.96);
        teamBase.strokeEllipse(0, 9.5, 33, 12.5);
        teamBase.fillStyle(pal.glowHex, 0.42);
        teamBase.fillEllipse(0, 8.8, 22, 7.5);

        // Creature sprite wrapped inside pawnBody for smooth hop/squash/attack tweens
        const pawnBody = this.add.container(0, 0);
        const idleKey = getCreatureTextureKey(styleId, 'idle');
        const pawnSprite = this.add.image(0, -6, idleKey);
        this.fitSpriteToBox(pawnSprite, idleKey, 46, 46);
        pawnBody.add(pawnSprite);

        // Multi-piece stack badge (sapphire-obsidian & antique gold)
        const badge = this.add.container(15, -20);
        const badgeBg = this.add.graphics();
        badgeBg.fillStyle(0x0c172b, 0.96);
        badgeBg.fillRoundedRect(-10, -8, 20, 16, 5);
        badgeBg.lineStyle(1.4, 0xeab308, 1);
        badgeBg.strokeRoundedRect(-10, -8, 20, 16, 5);
        const badgeText = this.add.text(0, 0, 'x2', {
          fontSize: '10px',
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontStyle: 'bold',
          color: '#fde68a',
        }).setOrigin(0.5);
        badge.add([badgeBg, badgeText]);
        badge.setAlpha(0);

        // Subtle gold shield indicator on safe cells
        const shieldGraphic = this.add.graphics();
        shieldGraphic.fillStyle(0xeab308, 1);
        shieldGraphic.fillRoundedRect(-19, -22, 10, 11, 3);
        shieldGraphic.lineStyle(1.2, 0x0c172b, 0.95);
        shieldGraphic.strokeRoundedRect(-19, -22, 10, 11, 3);
        shieldGraphic.setAlpha(0);

        container.add([glowRing, shadow, teamBase, pawnBody, badge, shieldGraphic]);
        container.setSize(48, 54);
        container.setInteractive({ useHandCursor: true });

        const pos = this.engine.getBoardModel().getPiecePixelPosition(piece, allPieces);
        container.setPosition(pos.x, pos.y);
        container.setScale(pos.scale);

        container.on('pointerover', () => {
          this.showPreviewForPiece(piece);
        });

        container.on('pointerout', () => {
          this.clearPreviewDots();
        });

        container.on('pointerdown', () => {
          this.handlePieceClick(piece);
        });

        this.piecesLayer.add(container);

        this.pieceVisuals.set(piece.id, {
          pieceId: piece.id,
          styleId,
          color: piece.color,
          container,
          pawnBody,
          pawnSprite,
          teamBase,
          shadow,
          glowRing,
          restX: pos.x,
          restY: pos.y,
          restScale: pos.scale,
          badge,
          badgeText,
          shieldGraphic,
        });
      });
    });
  }

  private showPreviewForPiece(piece: PieceModel): void {
    this.clearPreviewDots();
    const state = this.engine.getState();
    const activePlayer = this.engine.getActivePlayer();
    if (activePlayer.type !== 'HUMAN') return;
    if (!state.validPieceIds.includes(piece.id)) return;

    const targetPixel = this.engine.getMoveTargetPixel(piece.id);
    if (!targetPixel) return;

    const ring = this.add.circle(targetPixel.x, targetPixel.y, 18, 0xd4af37, 0.22);
    ring.setStrokeStyle(2.8, 0xf7e396, 0.98);
    this.effectsLayer.add(ring);
    this.previewDots.push(ring);

    this.tweens.add({
      targets: ring,
      scaleX: 1.15,
      scaleY: 1.15,
      yoyo: true,
      repeat: -1,
      duration: 420,
      ease: 'Sine.easeInOut',
    });
  }

  private handlePieceClick(piece: PieceModel): void {
    if (this.engine.isInputBlocked()) return;
    const state = this.engine.getState();
    const activePlayer = this.engine.getActivePlayer();

    if (activePlayer.type !== 'HUMAN') return;
    if (!state.validPieceIds.includes(piece.id)) return;

    AudioService.getInstance().playSfx('button');
    HapticService.getInstance().medium();

    this.engine.movePiece(piece.id);
  }

  private setupEngineEventListeners(): void {
    const events = this.engine.getEvents();

    events.on(GameEventType.VALID_MOVES_UPDATED, (data: { validPieceIds: string[]; player: { type: string } }) => {
      if (data.player.type === 'HUMAN') {
        this.highlightValidPieces(data.validPieceIds);
      } else {
        this.clearHighlights();
      }
    });

    events.on(GameEventType.PIECE_MOVED, (data: any) => {
      this.clearHighlights();
      this.clearPreviewDots();
      this.animatePieceSteps(
        data.piece.id,
        data.steps,
        data.targetState === PieceState.FINISHED,
        data.previousState === PieceState.BASE
      );
    });

    events.on(GameEventType.FATALITY_STARTED, (data: {
      sequence: ActiveFatalitySequence;
      guardian: GuardianConfig;
      attackerPieceId?: string;
      attackerStyle: PieceStyleId;
      actingPlayer?: { color: PlayerColor };
      capturedPiece: PieceModel;
      impactCoord?: { x: number; y: number };
      reduced?: boolean;
    }) => {
      this.playFatalitySequence(data);
    });

    events.on(GameEventType.FATALITY_CLIMAX, (data: {
      sequence: ActiveFatalitySequence;
      capturedPiece: PieceModel;
    }) => {
      this.executeClimaxRespawn(data.capturedPiece.id, data.sequence);
    });

    events.on(GameEventType.FATALITY_ENDED, () => {
      this.restoreCameraAndArena();
    });

    events.on(GameEventType.PIECE_CAPTURED, (data: any) => {
      if (!data.fatalityHandled) {
        this.playQuickCapturePop(
          data.capturedPiece.id,
          normalizePieceStyleId(data.attackerStyle),
          data.impactCoord
        );
      }
    });

    events.on(GameEventType.GAME_FINISHED, (data: any) => {
      this.launchGrandVictoryConfetti(data.winner?.color || PlayerColor.RED);
    });

    events.on(GameEventType.NO_VALID_MOVES, () => {
      this.clearHighlights();
      this.clearPreviewDots();
    });

    events.on(GameEventType.TURN_ENDED, () => {
      this.clearHighlights();
      this.clearPreviewDots();
      this.updateAllPiecePositions();
    });
  }

  private highlightValidPieces(validIds: string[]): void {
    this.clearHighlights();
    const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);

    validIds.forEach((id) => {
      const visual = this.pieceVisuals.get(id);
      const piece = allPieces.find((p) => p.id === id);
      if (visual && piece) {
        const natural = this.engine.getBoardModel().getPiecePixelPosition(piece, allPieces);
        visual.restX = natural.x;
        visual.restY = natural.y;
        visual.restScale = natural.scale;
        visual.container.setPosition(natural.x, natural.y);
        visual.container.setScale(natural.scale);

        this.piecesLayer.bringToTop(visual.container);
        visual.glowRing.setAlpha(1);
        visual.glowRing.setStrokeStyle(3.5, 0xf4da7e, 1);
        this.setPiecePose(visual, 'attack1', 48);

        this.tweens.add({
          targets: visual.container,
          y: natural.y - 6,
          scaleX: natural.scale * 1.1,
          scaleY: natural.scale * 1.1,
          yoyo: true,
          repeat: -1,
          duration: 360,
          ease: 'Sine.easeInOut',
        });
      }
    });
  }

  private clearHighlights(): void {
    this.pieceVisuals.forEach((visual) => {
      visual.glowRing.setAlpha(0);
      this.tweens.killTweensOf(visual.container);
      visual.container.setPosition(visual.restX, visual.restY);
      visual.container.setScale(visual.restScale);
      this.setPiecePose(visual, 'idle', 46);
    });
  }

  private clearPreviewDots(): void {
    this.previewDots.forEach((dot) => {
      this.tweens.killTweensOf(dot);
      dot.destroy();
    });
    this.previewDots = [];
  }

  private animatePieceSteps(
    pieceId: string,
    steps: Array<{ x: number; y: number }>,
    isFinish: boolean,
    isBaseExit: boolean = false
  ): void {
    const visual = this.pieceVisuals.get(pieceId);
    if (!visual || steps.length === 0) {
      this.updateAllPiecePositions();
      return;
    }

    const audio = AudioService.getInstance();
    const haptic = HapticService.getInstance();
    const speed = this.engine.getSpeedMultiplier();

    this.tweens.killTweensOf(visual.container);
    this.tweens.killTweensOf(visual.pawnBody);
    this.tweens.killTweensOf(visual.shadow);

    this.piecesLayer.bringToTop(visual.container);
    visual.container.setScale(Math.max(visual.restScale, 0.96));

    let currentStep = 0;

    const finishMoveSequence = () => {
      haptic.light();
      audio.playSfx('pieceLand');

      this.tweens.add({
        targets: visual.pawnBody,
        scaleX: 1.14,
        scaleY: 0.86,
        duration: Math.round(70 / speed),
        yoyo: true,
        ease: 'Sine.easeOut',
        onComplete: () => {
          visual.pawnBody.setScale(1, 1);
          visual.pawnBody.y = 0;
          visual.shadow.setScale(1, 1);
          visual.shadow.setAlpha(0.34);

          if (isFinish) {
            audio.playSfx('victory');
            haptic.success();
            this.spawnVictoryConfetti(visual.container.x, visual.container.y);
          }

          this.updateAllPiecePositions();
        },
      });
    };

    const runHop = () => {
      if (currentStep >= steps.length) {
        finishMoveSequence();
        return;
      }

      const startX = visual.container.x;
      const startY = visual.container.y;
      const target = steps[currentStep];
      const isLastStep = currentStep === steps.length - 1;
      currentStep++;

      const hopDuration = isBaseExit
        ? Math.round(310 / speed)
        : Math.round(135 / speed);
      const hopApex = isBaseExit ? -38 : -22;

      // Dynamic creature action pose mid-flight (attack1 on take-off / attack2 on surge)
      const hopPose: CreaturePose = isBaseExit
        ? 'attack1'
        : currentStep % 2 === 1
          ? 'attack1'
          : 'attack2';
      this.setPiecePose(visual, hopPose, 48);

      // Flip horizontally toward direction of travel (reset cleanly on land)
      const dx = target.x - startX;
      if (Math.abs(dx) > 4) {
        visual.pawnSprite.setFlipX(dx < 0);
      }

      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: hopDuration,
        ease: 'Linear',
        onUpdate: (tween) => {
          const t = tween.getValue() ?? 0;
          const travelEase = isBaseExit
            ? Phaser.Math.Easing.Cubic.InOut(t)
            : Phaser.Math.Easing.Sine.InOut(t);

          const curX = Phaser.Math.Linear(startX, target.x, travelEase);
          const curY = Phaser.Math.Linear(startY, target.y, travelEase);
          visual.container.setPosition(curX, curY);

          if (isBaseExit && t > 0.52) {
            this.setPiecePose(visual, 'attack2', 48);
          }

          // Continuous parabolic lift curve
          const arc = Math.sin(t * Math.PI);
          visual.pawnBody.y = hopApex * arc;
          visual.pawnBody.setScale(1 - 0.06 * arc, 1 + 0.08 * arc);

          visual.shadow.setScale(1 - 0.45 * arc, 1 - 0.45 * arc);
          visual.shadow.setAlpha(0.42 - 0.24 * arc);
        },
        onComplete: () => {
          visual.container.setPosition(target.x, target.y);
          visual.restX = target.x;
          visual.restY = target.y;
          visual.pawnBody.y = 0;
          visual.pawnBody.setScale(1, 1);
          visual.shadow.setScale(1, 1);
          visual.shadow.setAlpha(0.42);

          if (!isLastStep) {
            audio.playSfx('pieceMove');
            haptic.light();
          } else {
            visual.pawnSprite.setFlipX(false);
            this.setPiecePose(visual, 'idle', 46);
          }

          runHop();
        },
      });
    };

    runHop();
  }

  private updateAllPiecePositions(): void {
    const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);

    const cellGroups = new Map<number, PieceModel[]>();
    allPieces.forEach((piece) => {
      if (piece.state === PieceState.BOARD && piece.boardPosition >= 0) {
        const list = cellGroups.get(piece.boardPosition) || [];
        list.push(piece);
        cellGroups.set(piece.boardPosition, list);
      }
    });

    allPieces.forEach((piece) => {
      const visual = this.pieceVisuals.get(piece.id);
      if (!visual) return;

      const targetPos = this.engine.getBoardModel().getPiecePixelPosition(piece, allPieces);
      visual.restX = targetPos.x;
      visual.restY = targetPos.y;
      visual.restScale = targetPos.scale;

      this.tweens.add({
        targets: visual.container,
        x: targetPos.x,
        y: targetPos.y,
        scaleX: targetPos.scale,
        scaleY: targetPos.scale,
        duration: 180,
        ease: 'Cubic.easeOut',
      });

      if (piece.state === PieceState.BOARD && piece.boardPosition >= 0) {
        const group = cellGroups.get(piece.boardPosition) || [];
        const isFirstInGroup = group[0]?.id === piece.id;

        if (group.length > 1 && isFirstInGroup && visual.badge && visual.badgeText) {
          visual.badgeText.setText(`x${group.length}`);
          visual.badge.setAlpha(1);
        } else if (visual.badge) {
          visual.badge.setAlpha(0);
        }

        const isSafe = SAFE_CELL_INDICES.includes(piece.boardPosition) || piece.shielded;
        if (visual.shieldGraphic) {
          visual.shieldGraphic.setAlpha(isSafe ? 0.95 : 0);
        }
      } else {
        if (visual.badge) visual.badge.setAlpha(0);
        if (visual.shieldGraphic) visual.shieldGraphic.setAlpha(0);
      }
    });
  }

  private trackFatalityNode<T extends Phaser.GameObjects.GameObject>(node: T): T {
    this.fatalityNodes.push(node);
    return node;
  }

  private clearFatalityVisuals(): void {
    this.fatalityTimers.forEach((t) => t.remove(false));
    this.fatalityTimers = [];
    this.fatalityNodes.forEach((n) => {
      this.tweens.killTweensOf(n);
      if (n.scene) n.destroy();
    });
    this.fatalityNodes = [];
    if (this.fatalityVignette) {
      this.tweens.killTweensOf(this.fatalityVignette);
      this.fatalityVignette.destroy();
      this.fatalityVignette = null;
    }
  }

  /**
   * Quick subtle respawn when Fatalities are set to OFF or skipped by CRITICAL_ONLY threshold
   */
  private playQuickCapturePop(
    capturedPieceId: string,
    attackerStyle: PieceStyleId,
    impactCoord?: { x: number; y: number }
  ): void {
    const victimVisual = this.pieceVisuals.get(capturedPieceId);
    if (!victimVisual) return;

    const guardian = getGuardianConfig(attackerStyle);
    const ix = impactCoord ? impactCoord.x : victimVisual.container.x;
    const iy = impactCoord ? impactCoord.y : victimVisual.container.y;

    AudioService.getInstance().playSfx('capture');
    HapticService.getInstance().medium();
    this.spawnRadialBurst(ix, iy, 12, [guardian.corPrimariaHex, guardian.corSecundariaHex, 0xffffff], 80, this.engine.getSpeedMultiplier());

    const piece = this.engine
      .getState()
      .players.flatMap((p) => p.pieces)
      .find((p) => p.id === capturedPieceId);
    if (!piece) return;

    const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
    const basePos = this.engine.getBoardModel().getPiecePixelPosition(piece, allPieces);
    victimVisual.restX = basePos.x;
    victimVisual.restY = basePos.y;
    victimVisual.restScale = basePos.scale;
    this.setPiecePose(victimVisual, 'idle', 46);

    this.tweens.add({
      targets: victimVisual.container,
      x: basePos.x,
      y: basePos.y,
      scaleX: basePos.scale,
      scaleY: basePos.scale,
      duration: 280,
      ease: 'Cubic.easeOut',
    });
  }

  /**
   * Full Mortal-Kombat-inspired Fatality pipeline:
   * 1) Hitstop freeze + dark vignette + camera focus zoom
   * 2) Multi-frame Guardian sprite choreography + elemental VFX + shake
   * 3) Climax respawn & clean camera/turn restoration (safe under skip/cancel)
   */
  private playFatalitySequence(data: {
    sequence: ActiveFatalitySequence;
    guardian: GuardianConfig;
    attackerPieceId?: string;
    attackerStyle: PieceStyleId;
    actingPlayer?: { color: PlayerColor };
    capturedPiece: PieceModel;
    impactCoord?: { x: number; y: number };
    reduced?: boolean;
  }): void {
    this.clearFatalityVisuals();

    const { sequence, guardian, attackerPieceId, capturedPiece, impactCoord } = data;
    const victimVisual = this.pieceVisuals.get(capturedPiece.id);
    if (!victimVisual) return;

    const attackerVisual = attackerPieceId ? this.pieceVisuals.get(attackerPieceId) : undefined;
    const speed = this.engine.getSpeedMultiplier();
    const audio = AudioService.getInstance();
    const haptic = HapticService.getInstance();

    const ix = impactCoord ? impactCoord.x : victimVisual.container.x;
    const iy = impactCoord ? impactCoord.y : victimVisual.container.y;

    this.activeFatalityAttackerId = attackerPieceId;
    this.activeFatalityOriginalStyle = attackerVisual?.styleId;
    this.activeFatalityVictimId = capturedPiece.id;
    this.activeFatalityImpactCoord = { x: ix, y: iy };
    this.climaxVisualPlayed = false;

    // 1. Hitstop & Background Vignette
    const vignette = this.add.rectangle(
      this.boardSize / 2,
      this.boardSize / 2,
      this.boardSize + 180,
      this.boardSize + 180,
      0x030712,
      0
    );
    this.effectsLayer.add(vignette);
    this.fatalityVignette = vignette;

    const targetAlpha = sequence.reduced ? 0.36 : guardian.cameraPreset.vignetteAlpha;
    this.tweens.add({
      targets: vignette,
      alpha: targetAlpha,
      duration: Math.max(90, sequence.hitstopMs),
      ease: 'Quad.easeOut',
    });

    // Subtle impact freeze-flash on victim
    victimVisual.pawnSprite.setTintFill();
    this.fatalityTimers.push(
      this.time.delayedCall(sequence.hitstopMs, () => {
        if (victimVisual.pawnSprite.scene) victimVisual.pawnSprite.clearTint();
      })
    );

    // Camera zoom + pan on full mode (skipped on REDUCED for motion comfort)
    const cam = this.cameras.main;
    if (cam && !sequence.reduced) {
      const targetZoom = this.baseCameraZoom * guardian.cameraPreset.zoom;
      cam.pan(ix, iy, Math.round(220 / speed), 'Cubic.easeOut');
      cam.zoomTo(targetZoom, Math.round(240 / speed), 'Cubic.easeOut');
    }

    // Begin choreography right after hitstop freeze
    const hitstopTimer = this.time.delayedCall(sequence.hitstopMs, () => {
      audio.playSfx(guardian.sfxKey as SoundEffect);
      haptic.heavy();
      if (cam) {
        const shakeIntensity = sequence.reduced
          ? guardian.cameraPreset.shakeIntensity * 0.4
          : guardian.cameraPreset.shakeIntensity;
        cam.shake(
          Math.round(guardian.cameraPreset.shakeDurationMs / speed),
          shakeIntensity
        );
      }

      // Animate attacking guardian through attack1 -> attack2 -> skill
      if (attackerVisual) {
        attackerVisual.styleId = guardian.styleId;
        this.piecesLayer.bringToTop(attackerVisual.container);
        this.setPiecePose(attackerVisual, 'attack1', 56);
        this.tweens.add({
          targets: attackerVisual.pawnBody,
          scaleX: 1.35,
          scaleY: 1.35,
          y: -12,
          duration: Math.round(140 / speed),
          ease: 'Back.easeOut',
          onComplete: () => {
            if (!attackerVisual.pawnSprite.scene) return;
            this.setPiecePose(attackerVisual, 'attack2', 62);
          },
        });
      }

      if (sequence.reduced) {
        this.spawnGuardianElementalVFX(ix, iy, guardian, speed, true);
      } else {
        this.playGuardianFatalityFrames(ix, iy, guardian, sequence, speed);
        this.spawnGuardianElementalVFX(ix, iy, guardian, speed, false);
      }
    });

    this.fatalityTimers.push(hitstopTimer);
  }

  /**
   * Plays extracted multi-frame Fatality artwork via SpriteSequenceRunner with graceful animated fallback
   */
  private playGuardianFatalityFrames(
    ix: number,
    iy: number,
    guardian: GuardianConfig,
    sequence: ActiveFatalitySequence,
    speed: number
  ): void {
    const runner = this.engine.getFatalityDirector().getRunner();
    const frameSprite = this.trackFatalityNode(
      this.add.image(ix, iy - 10, getCreatureTextureKey(guardian.styleId, 'skill'))
    );
    frameSprite.setAlpha(0);
    this.effectsLayer.add(frameSprite);

    let elapsed = 0;
    guardian.fatalityFrames.forEach((spec, idx) => {
      const scaledDuration = Math.round(spec.durationMs / speed);
      const t = this.time.delayedCall(elapsed, () => {
        const resolved = runner.resolveFrameAt(
          guardian,
          elapsed + 1,
          (key) => this.textures.exists(key)
        );

        if (resolved.frame && this.textures.exists(resolved.frame.key)) {
          this.fitSpriteToBox(frameSprite, resolved.frame.key, 178, 178);
          frameSprite.setAlpha(1);
          frameSprite.setPosition(ix + (idx === 2 ? 4 : 0), iy - 14);
          this.tweens.killTweensOf(frameSprite);
          frameSprite.setScale(frameSprite.scaleX * 0.84, frameSprite.scaleY * 0.84);
          this.tweens.add({
            targets: frameSprite,
            scaleX: frameSprite.scaleX * 1.24,
            scaleY: frameSprite.scaleY * 1.24,
            duration: Math.max(120, scaledDuration),
            ease: 'Back.easeOut',
          });
        } else {
          // Graceful animated procedural placeholder if sprite sheet frame wasn't sliced/loaded
          frameSprite.setAlpha(0);
          const fallbackRing = this.trackFatalityNode(
            this.add.circle(ix, iy, 20, guardian.corPrimariaHex, 0.34)
          );
          fallbackRing.setStrokeStyle(4, guardian.corSecundariaHex, 1);
          this.effectsLayer.add(fallbackRing);
          this.tweens.add({
            targets: fallbackRing,
            scale: 4.5,
            alpha: 0,
            duration: Math.max(180, scaledDuration),
            ease: 'Cubic.easeOut',
            onComplete: () => fallbackRing.destroy(),
          });
        }
      });

      this.fatalityTimers.push(t);
      elapsed += scaledDuration;
    });

    // Dramatic move title callout floating above collision
    const callout = this.trackFatalityNode(
      this.add.text(ix, iy - 54, `${guardian.fatalityNome.toUpperCase()}!`, {
        fontSize: '15px',
        fontFamily: 'Fraunces, Georgia, serif',
        fontStyle: 'bold',
        color: '#fde68a',
        stroke: '#090d16',
        strokeThickness: 5,
      }).setOrigin(0.5)
    );
    this.effectsLayer.add(callout);
    this.tweens.add({
      targets: callout,
      y: iy - 94,
      scaleX: 1.15,
      scaleY: 1.15,
      alpha: 0,
      duration: Math.max(420, sequence.totalDurationMs - sequence.hitstopMs),
      ease: 'Cubic.easeOut',
    });
  }

  private spawnGuardianElementalVFX(
    x: number,
    y: number,
    guardian: GuardianConfig,
    speed: number,
    reduced: boolean
  ): void {
    const flash = this.trackFatalityNode(this.add.circle(x, y, 16, 0xffffff, 0.92));
    this.effectsLayer.add(flash);
    this.tweens.add({
      targets: flash,
      radius: reduced ? 42 : 68,
      alpha: 0,
      duration: Math.round(240 / speed),
      ease: 'Quad.easeOut',
      onComplete: () => flash.destroy(),
    });

    if (reduced) {
      this.spawnRadialBurst(x, y, 14, [guardian.corPrimariaHex, guardian.corSecundariaHex, 0xffffff], 95, speed);
      return;
    }

    const id = guardian.id;
    if (id === 'chrono-scarab') {
      const beam = this.trackFatalityNode(this.add.rectangle(x - 36, y - 16, 138, 14, 0x7dd3fc, 0.95));
      beam.setAngle(22);
      beam.setStrokeStyle(2, 0xfde68a, 1);
      this.effectsLayer.add(beam);
      this.tweens.add({
        targets: beam,
        scaleX: 1.4,
        scaleY: 0.15,
        alpha: 0,
        duration: Math.round(480 / speed),
        ease: 'Quad.easeOut',
      });

      for (let i = 0; i < 16; i++) {
        const gear = this.trackFatalityNode(this.add.circle(x, y, Phaser.Math.Between(5, 8), 0xeab308, 1));
        gear.setStrokeStyle(2, 0x38bdf8, 0.95);
        this.effectsLayer.add(gear);
        const rad = Phaser.Math.DegToRad(i * 22.5 + Phaser.Math.Between(-5, 5));
        const dist = Phaser.Math.Between(60, 145);
        this.tweens.add({
          targets: gear,
          x: x + Math.cos(rad) * dist,
          y: y + Math.sin(rad) * dist,
          scale: 0.2,
          alpha: 0,
          duration: Math.round(580 / speed),
          ease: 'Quad.easeOut',
        });
      }
      this.spawnRadialBurst(x, y, 26, [0x38bdf8, 0xe0f2fe, 0xfacc15, 0xffffff], 145, speed);
    } else if (id === 'void-leviathan') {
      [0x0f766e, 0x2dd4bf, 0x67e8f9].forEach((cHex, idx) => {
        const swirl = this.trackFatalityNode(this.add.circle(x, y, 16 + idx * 6, cHex, 0.18));
        swirl.setStrokeStyle(5 - idx, cHex, 0.95);
        this.effectsLayer.add(swirl);
        this.tweens.add({
          targets: swirl,
          scale: 5.5 + idx * 0.9,
          alpha: 0,
          duration: Math.round((520 + idx * 120) / speed),
          ease: 'Cubic.easeOut',
        });
      });
      this.spawnRadialBurst(x, y, 30, [0x2dd4bf, 0xa5f3fc, 0x0e7490, 0x0f172a], 150, speed);
    } else if (id === 'solar-phoenix') {
      [0xf97316, 0xfacc15].forEach((cHex, idx) => {
        const ring = this.trackFatalityNode(this.add.circle(x, y, 16, cHex, 0.24));
        ring.setStrokeStyle(5.5 - idx * 1.5, cHex, 1);
        this.effectsLayer.add(ring);
        this.tweens.add({
          targets: ring,
          scale: 5.4 + idx * 1.3,
          alpha: 0,
          duration: Math.round((480 + idx * 130) / speed),
          ease: 'Cubic.easeOut',
        });
      });
      // Rising solar embers
      for (let i = 0; i < 20; i++) {
        const ember = this.trackFatalityNode(
          this.add.circle(x + Phaser.Math.Between(-36, 36), y + 12, Phaser.Math.Between(3, 6), i % 2 === 0 ? 0xf97316 : 0xfde047)
        );
        this.effectsLayer.add(ember);
        this.tweens.add({
          targets: ember,
          y: y - Phaser.Math.Between(90, 170),
          x: ember.x + Phaser.Math.Between(-30, 30),
          alpha: 0,
          scale: 0.2,
          duration: Math.round(Phaser.Math.Between(520, 820) / speed),
          ease: 'Quad.easeOut',
        });
      }
      this.spawnRadialBurst(x, y, 30, [0xff3b00, 0xf97316, 0xfacc15, 0xffffff], 155, speed);
    } else if (id === 'shadow-oni') {
      [-32, 0, 32].forEach((deg) => {
        const bolt = this.trackFatalityNode(this.add.rectangle(x, y - 36, 7, 130, 0xd8b4fe, 0.96));
        bolt.setAngle(deg);
        bolt.setStrokeStyle(2, 0x7e22ce, 1);
        this.effectsLayer.add(bolt);
        this.tweens.add({
          targets: bolt,
          scaleX: 0.1,
          alpha: 0,
          duration: Math.round(420 / speed),
          ease: 'Quad.easeOut',
        });
      });
      const crack = this.trackFatalityNode(this.add.circle(x, y + 6, 18, 0x9333ea, 0.28));
      crack.setStrokeStyle(5, 0xe9d5ff, 1);
      this.effectsLayer.add(crack);
      this.tweens.add({
        targets: crack,
        scale: 5.2,
        alpha: 0,
        duration: Math.round(520 / speed),
        ease: 'Quad.easeOut',
      });
      this.spawnRadialBurst(x, y, 28, [0xa855f7, 0xe9d5ff, 0x22c55e, 0x64748b], 150, speed);
    } else if (id === 'astral-golem') {
      const gravPulse = this.trackFatalityNode(this.add.circle(x, y, 76, 0xa855f7, 0.22));
      gravPulse.setStrokeStyle(4, 0xe9d5ff, 0.95);
      this.effectsLayer.add(gravPulse);
      this.tweens.add({
        targets: gravPulse,
        scale: 0.18,
        duration: Math.round(220 / speed),
        ease: 'Quad.easeIn',
        onComplete: () => {
          if (!gravPulse.scene) return;
          gravPulse.destroy();
          for (let i = 0; i < 18; i++) {
            const shard = this.trackFatalityNode(
              this.add.rectangle(
                x,
                y,
                Phaser.Math.Between(6, 11),
                Phaser.Math.Between(12, 22),
                Phaser.Utils.Array.GetRandom([0xffffff, 0xc084fc, 0x9333ea, 0xe9d5ff])
              )
            );
            shard.setAngle(i * 20);
            this.effectsLayer.add(shard);
            const rad = Phaser.Math.DegToRad(i * 20 + Phaser.Math.Between(-8, 8));
            const dist = Phaser.Math.Between(62, 150);
            this.tweens.add({
              targets: shard,
              x: x + Math.cos(rad) * dist,
              y: y + Math.sin(rad) * dist,
              angle: shard.angle + 240,
              scale: 0.15,
              alpha: 0,
              duration: Math.round(580 / speed),
              ease: 'Quad.easeOut',
            });
          }
        },
      });
    } else {
      // venomous-wyrm
      [0x84cc16, 0x4ade80].forEach((cHex, idx) => {
        const acidRing = this.trackFatalityNode(this.add.circle(x, y, 14, cHex, 0.28));
        acidRing.setStrokeStyle(4.5 - idx, 0xd9f99d, 1);
        this.effectsLayer.add(acidRing);
        this.tweens.add({
          targets: acidRing,
          scale: 5.1 + idx * 1.1,
          alpha: 0,
          duration: Math.round((480 + idx * 110) / speed),
          ease: 'Quad.easeOut',
        });
      });
      this.spawnRadialBurst(x, y, 28, [0x84cc16, 0xbef264, 0x22c55e, 0xd9f99d], 145, speed);
    }
  }

  /**
   * Executes climax blast & respawn back to base (guaranteed on natural climax OR skip/cancel)
   */
  private executeClimaxRespawn(capturedPieceId: string, sequence: ActiveFatalitySequence): void {
    if (this.climaxVisualPlayed) return;
    this.climaxVisualPlayed = true;

    const victimVisual = this.pieceVisuals.get(capturedPieceId);
    if (!victimVisual) return;

    const speed = this.engine.getSpeedMultiplier();
    const guardian = sequence.guardian;
    const ix = this.activeFatalityImpactCoord?.x ?? victimVisual.container.x;
    const iy = this.activeFatalityImpactCoord?.y ?? victimVisual.container.y;

    this.spawnRadialBurst(ix, iy, 22, [guardian.corPrimariaHex, guardian.corSecundariaHex, 0xffffff], 140, speed);
    this.piecesLayer.bringToTop(victimVisual.container);
    this.tweens.killTweensOf(victimVisual.container);
    this.tweens.killTweensOf(victimVisual.pawnBody);

    const blastHeight = guardian.styleId === 'GOLEM' ? -68 : -52;
    this.tweens.add({
      targets: victimVisual.pawnBody,
      y: blastHeight,
      angle: 720,
      scaleX: 0.4,
      scaleY: 0.4,
      alpha: 0.25,
      duration: Math.round(280 / speed),
      ease: 'Quad.easeOut',
      onComplete: () => {
        const piece = this.engine
          .getState()
          .players.flatMap((p) => p.pieces)
          .find((p) => p.id === capturedPieceId);
        if (!piece) return;

        const allPieces = this.engine.getState().players.flatMap((p) => p.pieces);
        const basePos = this.engine.getBoardModel().getPiecePixelPosition(piece, allPieces);
        victimVisual.restX = basePos.x;
        victimVisual.restY = basePos.y;
        victimVisual.restScale = basePos.scale;
        this.setPiecePose(victimVisual, 'idle', 46);

        this.tweens.add({
          targets: victimVisual.container,
          x: basePos.x,
          y: basePos.y,
          scaleX: basePos.scale,
          scaleY: basePos.scale,
          duration: Math.round(340 / speed),
          ease: 'Cubic.easeInOut',
        });

        this.tweens.add({
          targets: victimVisual.pawnBody,
          y: 0,
          angle: 0,
          scaleX: 1,
          scaleY: 1,
          alpha: 1,
          duration: Math.round(340 / speed),
          ease: 'Back.easeOut',
        });
      },
    });
  }

  /**
   * Restores camera zoom/pan, vignette, attacker/victim poses, and piece positions on complete or skip/cancel
   */
  private restoreCameraAndArena(): void {
    this.clearFatalityVisuals();

    const cam = this.cameras.main;
    if (cam) {
      cam.pan(this.boardSize / 2, this.boardSize / 2, 200, 'Cubic.easeOut');
      cam.zoomTo(this.baseCameraZoom, 220, 'Cubic.easeOut');
    }

    if (this.activeFatalityAttackerId) {
      const attackerVisual = this.pieceVisuals.get(this.activeFatalityAttackerId);
      if (attackerVisual) {
        this.tweens.killTweensOf(attackerVisual.pawnBody);
        attackerVisual.pawnBody.setScale(1, 1);
        attackerVisual.pawnBody.y = 0;
        if (this.activeFatalityOriginalStyle) {
          attackerVisual.styleId = this.activeFatalityOriginalStyle;
        }
        this.setPiecePose(attackerVisual, 'idle', 46);
      }
    }

    if (this.activeFatalityVictimId) {
      const victimVisual = this.pieceVisuals.get(this.activeFatalityVictimId);
      if (victimVisual) {
        victimVisual.pawnSprite.clearTint();
        victimVisual.pawnBody.setScale(1, 1);
        victimVisual.pawnBody.y = 0;
        victimVisual.pawnBody.angle = 0;
        victimVisual.pawnBody.alpha = 1;
        this.setPiecePose(victimVisual, 'idle', 46);
      }
    }

    this.activeFatalityAttackerId = undefined;
    this.activeFatalityOriginalStyle = undefined;
    this.activeFatalityVictimId = undefined;
    this.activeFatalityImpactCoord = null;
    this.updateAllPiecePositions();
  }

  private spawnRadialBurst(
    x: number,
    y: number,
    count: number,
    colors: number[],
    maxDist: number,
    speed: number
  ): void {
    for (let i = 0; i < count; i++) {
      const spark = this.add.circle(
        x,
        y,
        Phaser.Math.Between(3, 6.5),
        Phaser.Utils.Array.GetRandom(colors)
      );
      this.effectsLayer.add(spark);
      const rad = Phaser.Math.DegToRad(Phaser.Math.Between(0, 360));
      const dist = Phaser.Math.Between(36, maxDist);

      this.tweens.add({
        targets: spark,
        x: x + Math.cos(rad) * dist,
        y: y + Math.sin(rad) * dist,
        scale: 0.15,
        alpha: 0,
        duration: Math.round(Phaser.Math.Between(320, 560) / speed),
        ease: 'Quad.easeOut',
        onComplete: () => spark.destroy(),
      });
    }
  }

  /**
   * Triumphant multi-wave arena fireworks & fluttering confetti ribbons when a winner is crowned
   */
  private launchGrandVictoryConfetti(winnerColor: PlayerColor): void {
    const pal = PAWN_PALETTES[winnerColor];
    const center = this.boardSize / 2;
    const colors = [0xf4da7e, 0xd4af37, pal.glowHex, 0xffffff, 0x22c55e, 0xe63946, 0x3b82f6];

    this.cameras.main.shake(320, 0.01);

    const origins = [
      { x: center, y: center, delay: 0 },
      { x: this.boardSize * 0.22, y: this.boardSize * 0.22, delay: 220 },
      { x: this.boardSize * 0.78, y: this.boardSize * 0.22, delay: 380 },
      { x: this.boardSize * 0.22, y: this.boardSize * 0.78, delay: 540 },
      { x: this.boardSize * 0.78, y: this.boardSize * 0.78, delay: 700 },
      { x: center, y: center * 0.85, delay: 920 },
    ];

    origins.forEach((o) => {
      this.time.delayedCall(o.delay, () => {
        const ring = this.add.circle(o.x, o.y, 12, pal.glowHex, 0.2);
        ring.setStrokeStyle(3.5, 0xf4da7e, 1);
        this.effectsLayer.add(ring);
        this.tweens.add({
          targets: ring,
          scale: 6,
          alpha: 0,
          duration: 620,
          ease: 'Quad.easeOut',
          onComplete: () => ring.destroy(),
        });

        for (let i = 0; i < 34; i++) {
          const ribbon = this.add.rectangle(
            o.x,
            o.y,
            Phaser.Math.Between(6, 11),
            Phaser.Math.Between(10, 16),
            Phaser.Utils.Array.GetRandom(colors)
          );
          ribbon.setAngle(Phaser.Math.Between(0, 360));
          this.effectsLayer.add(ribbon);

          const rad = Phaser.Math.DegToRad(Phaser.Math.Between(0, 360));
          const dist = Phaser.Math.Between(80, 260);
          this.tweens.add({
            targets: ribbon,
            x: o.x + Math.cos(rad) * dist,
            y: o.y + Math.sin(rad) * dist + 55,
            angle: ribbon.angle + Phaser.Math.Between(-320, 320),
            scaleY: 0.25,
            alpha: 0,
            duration: Phaser.Math.Between(900, 1450),
            ease: 'Cubic.easeOut',
            onComplete: () => ribbon.destroy(),
          });
        }
      });
    });
  }

  private spawnVictoryConfetti(x: number, y: number): void {
    const colors = [0xf2d572, 0xd4af37, 0xc82333, 0x15803d, 0x1d4ed8, 0xfbf7ee];
    for (let i = 0; i < 36; i++) {
      const ribbon = this.add.rectangle(
        x,
        y,
        Phaser.Math.Between(5, 9),
        Phaser.Math.Between(8, 14),
        Phaser.Utils.Array.GetRandom(colors)
      );
      ribbon.setAngle(Phaser.Math.Between(0, 360));
      this.effectsLayer.add(ribbon);

      const rad = Phaser.Math.DegToRad(Phaser.Math.Between(0, 360));
      const dist = Phaser.Math.Between(50, 155);

      this.tweens.add({
        targets: ribbon,
        x: x + Math.cos(rad) * dist,
        y: y + Math.sin(rad) * dist + 22,
        angle: ribbon.angle + Phaser.Math.Between(-240, 240),
        alpha: 0,
        scale: 0.25,
        duration: Phaser.Math.Between(550, 980),
        ease: 'Quad.easeOut',
        onComplete: () => ribbon.destroy(),
      });
    }
  }
}
