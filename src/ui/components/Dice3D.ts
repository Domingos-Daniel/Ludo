import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';

export interface Dice3DOptions {
  onRollClick?: () => void;
  size?: number;
}

export class Dice3D {
  private container: HTMLElement;
  private sceneEl!: HTMLElement;
  private cubeEl!: HTMLElement;
  private shadowEl!: HTMLElement;
  private isRolling = false;
  private canRoll = false;
  private currentValue = 1;
  private onRollClick?: () => void;
  private rafId: number | null = null;

  // Track cumulative angles so every roll tumbles forward naturally
  private rotX = 0;
  private rotY = 0;
  private rotZ = 0;

  constructor(options: Dice3DOptions = {}) {
    this.onRollClick = options.onRollClick;
    this.container = document.createElement('div');
    this.container.className = 'dice-3d-stage';
    this.buildDom();
  }

  public getElement(): HTMLElement {
    return this.container;
  }

  private buildDom(): void {
    this.container.innerHTML = `
      <div class="dice-3d-wrapper" id="dice-3d-wrapper">
        <div class="dice-3d-shadow" id="dice-shadow"></div>
        <div class="dice-3d-scene" id="dice-scene">
          <div class="dice-3d-tilt">
            <div class="dice-3d-cube" id="dice-cube">
              <!-- Face 1 (Front) -->
              <div class="dice-face-3d face-front">
                <span class="pip pip-center ruby"></span>
              </div>
              <!-- Face 6 (Back) -->
              <div class="dice-face-3d face-back">
                <span class="pip pip-top-left"></span>
                <span class="pip pip-top-right"></span>
                <span class="pip pip-mid-left"></span>
                <span class="pip pip-mid-right"></span>
                <span class="pip pip-bottom-left"></span>
                <span class="pip pip-bottom-right"></span>
              </div>
              <!-- Face 3 (Right) -->
              <div class="dice-face-3d face-right">
                <span class="pip pip-top-left"></span>
                <span class="pip pip-center"></span>
                <span class="pip pip-bottom-right"></span>
              </div>
              <!-- Face 4 (Left) -->
              <div class="dice-face-3d face-left">
                <span class="pip pip-top-left"></span>
                <span class="pip pip-top-right"></span>
                <span class="pip pip-bottom-left"></span>
                <span class="pip pip-bottom-right"></span>
              </div>
              <!-- Face 5 (Top) -->
              <div class="dice-face-3d face-top">
                <span class="pip pip-top-left"></span>
                <span class="pip pip-top-right"></span>
                <span class="pip pip-center"></span>
                <span class="pip pip-bottom-left"></span>
                <span class="pip pip-bottom-right"></span>
              </div>
              <!-- Face 2 (Bottom) -->
              <div class="dice-face-3d face-bottom">
                <span class="pip pip-top-left"></span>
                <span class="pip pip-bottom-right"></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.sceneEl = this.container.querySelector('#dice-scene') as HTMLElement;
    this.cubeEl = this.container.querySelector('#dice-cube') as HTMLElement;
    this.shadowEl = this.container.querySelector('#dice-shadow') as HTMLElement;

    this.applyRotation(0, 0, 0);

    const wrapper = this.container.querySelector('#dice-3d-wrapper') as HTMLElement;
    wrapper.setAttribute('role', 'button');
    wrapper.setAttribute('aria-label', 'Rolar dado');
    wrapper.addEventListener('click', () => {
      if (this.canRoll && !this.isRolling && this.onRollClick) {
        this.onRollClick();
      }
    });
  }

  public setCanRoll(can: boolean): void {
    this.canRoll = can;
    const wrapper = this.container.querySelector('#dice-3d-wrapper');
    if (can) {
      wrapper?.classList.add('can-roll');
    } else {
      wrapper?.classList.remove('can-roll');
    }
  }

  public setPlayerTheme(color: string): void {
    if (this.cubeEl) {
      this.cubeEl.className = `dice-3d-cube theme-${color.toUpperCase()}`;
    }
  }

  public getCurrentValue(): number {
    return this.currentValue;
  }

  /**
   * Light, snappy gravity-arc 3D dice toss with crisp felt bounce and micro-settle
   */
  public rollTo(targetValue: number, onComplete?: () => void, speedMultiplier: number = 1): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    this.isRolling = true;
    this.currentValue = targetValue;
    this.setCanRoll(false);

    const audio = AudioService.getInstance();
    const haptic = HapticService.getInstance();

    audio.playSfx('diceRoll');
    haptic.light();

    const baseAngles: Record<number, { x: number; y: number }> = {
      1: { x: 0, y: 0 },
      2: { x: 90, y: 0 },
      3: { x: 0, y: -90 },
      4: { x: 0, y: 90 },
      5: { x: -90, y: 0 },
      6: { x: 180, y: 0 },
    };

    const target = baseAngles[targetValue] || { x: 0, y: 0 };
    const startX = this.rotX;
    const startY = this.rotY;
    const startZ = this.rotZ;

    // Snappy natural 1.5–2.5 full revolutions across X/Y plus a subtle Z roll that levels to 0
    const spinX = 360 * 2;
    const spinY = 360 * 2 + (Math.random() > 0.5 ? 360 : 0);
    const spinZ = Math.random() > 0.5 ? 360 : -360;

    const endX = Math.round(startX / 360) * 360 + spinX + target.x;
    const endY = Math.round(startY / 360) * 360 + spinY + target.y;
    const endZ = Math.round(startZ / 360) * 360 + spinZ;

    const totalDuration = Math.round(560 / Math.max(1, speedMultiplier));
    const impactRatio = 0.74;
    const peakHeight = 30;
    const reboundHeight = 6.5;
    let impactTriggered = false;

    const startTime = performance.now();
    this.sceneEl.style.transition = 'none';
    this.cubeEl.style.transition = 'none';

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / totalDuration);

      let liftY = 0;
      let scaleXZ = 1;
      let scaleY = 1;
      let curX = endX;
      let curY = endY;
      let curZ = endZ;

      if (t < impactRatio) {
        // Phase 1: Crisp gravity toss arc + smooth aerodynamic tumble
        const u = t / impactRatio;
        // Parabolic gravity curve: snappy launch, brief hang, fast drop
        liftY = -4 * peakHeight * u * (1 - u);

        // Ease-out spin that lands cleanly on target face at impact
        const spinEase = 1 - Math.pow(1 - u, 2.35);
        curX = startX + (endX - startX) * spinEase;
        curY = startY + (endY - startY) * spinEase;
        curZ = startZ + (endZ - startZ) * spinEase;

        const airScale = 1 + 0.14 * Math.sin(u * Math.PI);
        scaleXZ = airScale;
        scaleY = airScale;
      } else {
        // Phase 2: Crisp felt impact + natural single micro-bounce settle
        if (!impactTriggered) {
          impactTriggered = true;
          audio.playSfx('diceResult');
          haptic.medium();
        }

        const b = (t - impactRatio) / (1 - impactRatio);
        if (b < 0.25) {
          // Brief cushioned felt compression
          const c = Math.sin((b / 0.25) * Math.PI);
          scaleXZ = 1 + 0.06 * c;
          scaleY = 1 - 0.08 * c;
          liftY = 1.5 * c;
        } else {
          // Light secondary hop & settle
          const h = (b - 0.25) / 0.75;
          liftY = -4 * reboundHeight * h * (1 - h);
          const wobble = Math.sin(h * Math.PI) * 5 * (1 - h);
          curX = endX + wobble;
          curZ = endZ + wobble * 0.6;
        }
      }

      // Real-time ground shadow synced to die height
      const heightRatio = Math.min(1, Math.abs(liftY) / peakHeight);
      const shadowScale = 1 - 0.5 * heightRatio;
      const shadowOpacity = 0.86 - 0.62 * heightRatio;

      this.sceneEl.style.transform = `translateY(${liftY.toFixed(2)}px) scale(${scaleXZ.toFixed(3)}, ${scaleY.toFixed(3)})`;
      this.shadowEl.style.transform = `scale(${shadowScale.toFixed(3)})`;
      this.shadowEl.style.opacity = shadowOpacity.toFixed(3);
      this.cubeEl.style.transform = `rotateX(${curX.toFixed(2)}deg) rotateY(${curY.toFixed(2)}deg) rotateZ(${curZ.toFixed(2)}deg)`;

      if (t < 1) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.rafId = null;
        this.rotX = endX;
        this.rotY = endY;
        this.rotZ = endZ;
        this.sceneEl.style.transform = '';
        this.sceneEl.style.transition = '';
        this.shadowEl.style.transform = '';
        this.shadowEl.style.opacity = '';
        this.cubeEl.style.transform = `rotateX(${endX}deg) rotateY(${endY}deg) rotateZ(${endZ}deg)`;
        this.isRolling = false;
        if (onComplete) onComplete();
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  private applyRotation(x: number, y: number, z: number): void {
    this.rotX = x;
    this.rotY = y;
    this.rotZ = z;
    this.cubeEl.style.transform = `rotateX(${x}deg) rotateY(${y}deg) rotateZ(${z}deg)`;
  }
}
