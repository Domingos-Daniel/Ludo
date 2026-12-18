import {
  FatalityFrameSpec,
  GuardianConfig,
  GuardianId,
  getGuardianConfig,
} from '../board/guardians.config';
import { PlayerColor } from '../board/PieceState';

export type FatalityMode = 'ALWAYS' | 'CRITICAL_ONLY' | 'REDUCED' | 'OFF';

export type FatalityStage =
  | 'IDLE'
  | 'HITSTOP'
  | 'CHOREOGRAPHY'
  | 'CLIMAX'
  | 'COMPLETED'
  | 'SKIPPED'
  | 'CANCELLED';

export interface FatalityTriggerContext {
  guardianOrStyle: string;
  capturedPieceId: string;
  attackerPieceId?: string;
  attackerColor?: PlayerColor;
  attackerName?: string;
  victimName?: string;
  victimProgress?: number;
  victimNearHome?: boolean;
  isLeader?: boolean;
  isCritical?: boolean;
  forced?: boolean;
  impactCoord?: { x: number; y: number };
  mode?: FatalityMode;
  speedMultiplier?: number;
}

export interface ActiveFatalitySequence {
  sequenceId: number;
  guardian: GuardianConfig;
  guardianId: GuardianId;
  mode: FatalityMode;
  stage: FatalityStage;
  reduced: boolean;
  context: FatalityTriggerContext;
  hitstopMs: number;
  choreographyMs: number;
  climaxMs: number;
  totalDurationMs: number;
  climaxExecuted: boolean;
  startedAtMs: number;
}

export interface FatalityDirectorCallbacks {
  onStart?: (sequence: ActiveFatalitySequence) => void;
  onStageChange?: (sequence: ActiveFatalitySequence) => void;
  onClimax?: (sequence: ActiveFatalitySequence) => void;
  onComplete?: (sequence: ActiveFatalitySequence, reason: 'COMPLETED' | 'SKIPPED' | 'CANCELLED') => void;
  onMissingAsset?: (assetKey: string, guardianId: GuardianId) => void;
}

export interface ResolvedFrameResult {
  frame: FatalityFrameSpec | null;
  frameIndex: number;
  isFallback: boolean;
  missingAssetKey?: string;
}

/**
 * Minimal sprite-frame timeline runner with graceful fallback when a frame texture is missing.
 */
export class SpriteSequenceRunner {
  private loggedMissingKeys: Set<string> = new Set();

  public resolveFrameAt(
    config: GuardianConfig,
    elapsedMs: number,
    hasAsset?: (key: string) => boolean,
    onMissingAsset?: (assetKey: string, guardianId: GuardianId) => void
  ): ResolvedFrameResult {
    const frames = config.fatalityFrames;
    if (!frames || frames.length === 0) {
      const missingKey = `${config.id}:no-frames`;
      if (!this.loggedMissingKeys.has(missingKey)) {
        this.loggedMissingKeys.add(missingKey);
        console.warn(`[Fatality] Nenhum frame configurado para ${config.id}, usando fallback procedural.`);
        onMissingAsset?.(missingKey, config.id);
      }
      return { frame: null, frameIndex: -1, isFallback: true, missingAssetKey: missingKey };
    }

    let cursor = 0;
    let chosenIdx = frames.length - 1;
    for (let i = 0; i < frames.length; i++) {
      cursor += frames[i].durationMs;
      if (elapsedMs < cursor) {
        chosenIdx = i;
        break;
      }
    }

    const candidate = frames[chosenIdx];
    if (hasAsset && !hasAsset(candidate.key)) {
      if (!this.loggedMissingKeys.has(candidate.key)) {
        this.loggedMissingKeys.add(candidate.key);
        console.warn(
          `[Fatality] Asset ausente (${candidate.key} -> ${candidate.path}) para ${config.id}. Aplicando fallback animado.`
        );
        onMissingAsset?.(candidate.key, config.id);
      }
      return {
        frame: null,
        frameIndex: chosenIdx,
        isFallback: true,
        missingAssetKey: candidate.key,
      };
    }

    return {
      frame: candidate,
      frameIndex: chosenIdx,
      isFallback: false,
    };
  }

  public clearMissingLog(): void {
    this.loggedMissingKeys.clear();
  }
}

export class FatalityDirector {
  private callbacks: FatalityDirectorCallbacks;
  private activeSequence: ActiveFatalitySequence | null = null;
  private timers: Array<ReturnType<typeof setTimeout>> = [];
  private nextSequenceId = 1;
  private runner = new SpriteSequenceRunner();

  constructor(callbacks: FatalityDirectorCallbacks = {}) {
    this.callbacks = callbacks;
  }

  public setCallbacks(callbacks: FatalityDirectorCallbacks): void {
    this.callbacks = callbacks;
  }

  public getRunner(): SpriteSequenceRunner {
    return this.runner;
  }

  public isSequenceActive(): boolean {
    return this.activeSequence !== null;
  }

  public isInputLocked(): boolean {
    return this.activeSequence !== null;
  }

  public getActiveSequence(): ActiveFatalitySequence | null {
    return this.activeSequence;
  }

  /**
   * Determines whether a capture should play a full/reduced Fatality sequence under the current UX setting.
   */
  public shouldTriggerFatality(mode: FatalityMode, context: FatalityTriggerContext): boolean {
    if (mode === 'OFF') return false;
    if (mode === 'ALWAYS' || mode === 'REDUCED') return true;

    // CRITICAL_ONLY: trigger on forced/critical captures, leader takedowns, or deep-progress victims (>= 20 tiles)
    return Boolean(
      context.forced ||
        context.isCritical ||
        context.victimNearHome ||
        context.isLeader ||
        (typeof context.victimProgress === 'number' && context.victimProgress >= 20)
    );
  }

  public start(context: FatalityTriggerContext): ActiveFatalitySequence | null {
    const mode: FatalityMode = context.mode || 'ALWAYS';
    if (!this.shouldTriggerFatality(mode, context)) {
      return null;
    }

    // If another sequence was still running, cancel and resolve it cleanly first
    if (this.activeSequence) {
      this.cancel();
    }

    const guardian = getGuardianConfig(context.guardianOrStyle);
    const speed = Math.max(0.5, Math.min(3, context.speedMultiplier || 1));
    const reduced = mode === 'REDUCED';

    const hitstopMs = reduced ? Math.round(90 / speed) : Math.round(guardian.hitstopMs / speed);
    const choreographyMs = reduced ? Math.round(240 / speed) : Math.round((guardian.duracaoMs * 0.62) / speed);
    const totalDurationMs = reduced
      ? Math.round(520 / speed)
      : Math.round((guardian.duracaoMs + guardian.hitstopMs) / speed);
    const climaxMs = Math.max(hitstopMs + 80, Math.round(totalDurationMs * 0.68));

    const sequence: ActiveFatalitySequence = {
      sequenceId: this.nextSequenceId++,
      guardian,
      guardianId: guardian.id,
      mode,
      stage: 'HITSTOP',
      reduced,
      context,
      hitstopMs,
      choreographyMs,
      climaxMs,
      totalDurationMs,
      climaxExecuted: false,
      startedAtMs: Date.now(),
    };

    this.activeSequence = sequence;
    this.callbacks.onStart?.(sequence);
    this.callbacks.onStageChange?.(sequence);

    const tChoreo = setTimeout(() => {
      if (!this.activeSequence || this.activeSequence.sequenceId !== sequence.sequenceId) return;
      sequence.stage = 'CHOREOGRAPHY';
      this.callbacks.onStageChange?.(sequence);
    }, hitstopMs);

    const tClimax = setTimeout(() => {
      if (!this.activeSequence || this.activeSequence.sequenceId !== sequence.sequenceId) return;
      sequence.stage = 'CLIMAX';
      this.ensureClimaxExecuted(sequence);
      this.callbacks.onStageChange?.(sequence);
    }, climaxMs);

    const tDone = setTimeout(() => {
      if (!this.activeSequence || this.activeSequence.sequenceId !== sequence.sequenceId) return;
      this.finishSequence('COMPLETED');
    }, totalDurationMs);

    this.timers.push(tChoreo, tClimax, tDone);
    return sequence;
  }

  public skip(): boolean {
    if (!this.activeSequence) return false;
    this.finishSequence('SKIPPED');
    return true;
  }

  public cancel(): boolean {
    if (!this.activeSequence) return false;
    this.finishSequence('CANCELLED');
    return true;
  }

  private ensureClimaxExecuted(sequence: ActiveFatalitySequence): void {
    if (sequence.climaxExecuted) return;
    sequence.climaxExecuted = true;
    this.callbacks.onClimax?.(sequence);
  }

  private finishSequence(reason: 'COMPLETED' | 'SKIPPED' | 'CANCELLED'): void {
    const seq = this.activeSequence;
    if (!seq) return;

    this.clearTimers();
    this.ensureClimaxExecuted(seq);

    seq.stage = reason;
    this.activeSequence = null;
    this.callbacks.onStageChange?.(seq);
    this.callbacks.onComplete?.(seq, reason);
  }

  private clearTimers(): void {
    this.timers.forEach((t) => clearTimeout(t));
    this.timers = [];
  }

  public destroy(): void {
    this.clearTimers();
    this.activeSequence = null;
  }
}
