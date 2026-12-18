import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GUARDIANS_CONFIG,
  getGuardianConfig,
  normalizeGuardianId,
  toPieceStyleId,
} from '../src/game/board/guardians.config';
import {
  FatalityDirector,
  SpriteSequenceRunner,
} from '../src/game/fatality/FatalityDirector';
import { GameEngine } from '../src/game/core/GameEngine';
import { GameEventType } from '../src/game/core/GameEvents';
import { getDefaultGameConfig } from '../src/game/core/GameConfig';
import { TurnPhase } from '../src/game/core/GameState';
import { createPlayer } from '../src/game/players/Player';
import { PieceState, PlayerColor } from '../src/game/board/PieceState';
import { COLOR_PATHS } from '../src/game/board/BoardPath';
import { RandomService } from '../src/services/RandomService';

test('Manifesto dos 6 Guardiões mapeia IDs, estados, frames e metadados de Fatality', () => {
  assert.equal(GUARDIANS_CONFIG.length, 6);

  const expectedFatalities: Record<string, string> = {
    'chrono-scarab': 'temporal-disintegration',
    'void-leviathan': 'abyssal-whirlpool',
    'solar-phoenix': 'supernova-incineration',
    'shadow-oni': 'kanabo-slam',
    'astral-golem': 'gravity-implosion',
    'venomous-wyrm': 'toxic-constriction-breath',
  };

  for (const [gid, expectedFatalityId] of Object.entries(expectedFatalities)) {
    const cfg = getGuardianConfig(gid);
    assert.equal(cfg.id, gid);
    assert.equal(cfg.fatalityId, expectedFatalityId);
    assert.ok(cfg.estados.idle.startsWith('/assets/sprites/guardians/'));
    assert.ok(cfg.estados.attack1.startsWith('/assets/sprites/guardians/'));
    assert.ok(cfg.estados.attack2.startsWith('/assets/sprites/guardians/'));
    assert.ok(cfg.estados.skill.startsWith('/assets/sprites/guardians/'));
    assert.ok(cfg.fatalityFrames.length >= 3);
    assert.ok(cfg.hitstopMs >= 90 && cfg.hitstopMs <= 160);
    assert.equal(normalizeGuardianId(cfg.styleId), gid);
    assert.equal(toPieceStyleId(gid), cfg.styleId);
  }
});

test('FatalityDirector dispara a Fatality correta por guardianId', () => {
  const startedGuardianIds: string[] = [];
  const startedFatalityIds: string[] = [];

  const director = new FatalityDirector({
    onStart: (seq) => {
      startedGuardianIds.push(seq.guardianId);
      startedFatalityIds.push(seq.guardian.fatalityId);
    },
  });

  const targetIds = ['shadow-oni', 'astral-golem', 'venomous-wyrm', 'void-leviathan'] as const;

  for (const gid of targetIds) {
    const seq = director.start({
      guardianOrStyle: gid,
      capturedPieceId: 'p2-0',
      mode: 'ALWAYS',
    });
    assert.ok(seq, `Esperava iniciar sequência para ${gid}`);
    assert.equal(seq.guardianId, gid);
    director.skip();
  }

  assert.deepEqual(startedGuardianIds, [...targetIds]);
  assert.deepEqual(startedFatalityIds, [
    'kanabo-slam',
    'gravity-implosion',
    'toxic-constriction-breath',
    'abyssal-whirlpool',
  ]);
  director.destroy();
});

test('GameEngine bloqueia inputs concorrentes durante sequência de Fatality ativa', async () => {
  const config = getDefaultGameConfig('Classic');
  config.extraTurnOnSix = false;
  const p1 = createPlayer('p1', 'Humano', PlayerColor.RED, 'HUMAN', 4, 'ONI');
  const p2 = createPlayer('p2', 'Bot', PlayerColor.GREEN, 'BOT_NORMAL', 4, 'PHOENIX');
  const engine = new GameEngine(config, [p1, p2]);
  engine.setFatalityMode('ALWAYS');
  engine.setSpeedMultiplier(2);
  engine.start();

  // Posiciona peça do jogador 1 exatamente 2 casas atrás da peça do jogador 2 fora de casa segura
  const targetBoardPos = (COLOR_PATHS[PlayerColor.RED].startIndex + 4) % 52;
  const preBoardPos = (targetBoardPos + 50) % 52;

  p1.pieces[0].state = PieceState.BOARD;
  p1.pieces[0].boardPosition = preBoardPos;
  p1.pieces[0].progress = 2;

  p2.pieces[0].state = PieceState.BOARD;
  p2.pieces[0].boardPosition = targetBoardPos;
  p2.pieces[0].progress = 17;

  let fatalityStartedGuardian = '';
  let fatalityEnded = false;
  engine.getEvents().on(GameEventType.FATALITY_STARTED, (data) => {
    fatalityStartedGuardian = data.guardianId;
  });
  engine.getEvents().on(GameEventType.FATALITY_ENDED, () => {
    fatalityEnded = true;
  });

  RandomService.getInstance().forceNextRoll(2);
  const rolled = engine.rollDice();
  assert.equal(rolled, 2);

  // Aguarda o dado assentar (rollSettleMs ~290ms a 2x)
  await new Promise((r) => setTimeout(r, 340));
  assert.equal(engine.getState().phase, TurnPhase.SELECTING_PIECE);

  const moved = engine.movePiece(p1.pieces[0].id);
  assert.equal(moved, true);

  // Aguarda pouso dos 2 passos + início do Fatality
  await new Promise((r) => setTimeout(r, 220));

  assert.equal(fatalityStartedGuardian, 'shadow-oni');
  assert.equal(engine.isInputBlocked(), true, 'Inputs devem ficar bloqueados durante Fatality');
  assert.equal(engine.rollDice(), null, 'rollDice deve ser ignorado enquanto input está bloqueado');
  assert.equal(engine.movePiece(p1.pieces[1].id), false, 'movePiece concorrente deve ser bloqueado');

  // Limpa via skip e verifica desbloqueio
  engine.skipFatality();
  assert.equal(fatalityEnded, true);
  assert.equal(engine.isInputBlocked(), false);
  engine.destroy();
});

test('Restauração do estado de câmera/turno e captura após skip() ou cancel()', () => {
  const lifecycle: string[] = [];
  let climaxCount = 0;

  const director = new FatalityDirector({
    onStart: (seq) => lifecycle.push(`START:${seq.guardianId}`),
    onClimax: () => {
      climaxCount++;
      lifecycle.push('CLIMAX');
    },
    onComplete: (_seq, reason) => lifecycle.push(`END:${reason}`),
  });

  // 1) Skip no meio do hitstop ainda garante CLIMAX + END:SKIPPED e libera lock
  const seq1 = director.start({
    guardianOrStyle: 'chrono-scarab',
    capturedPieceId: 'p2-1',
    mode: 'ALWAYS',
  });
  assert.ok(seq1);
  assert.equal(director.isInputLocked(), true);
  assert.equal(director.skip(), true);
  assert.equal(director.isInputLocked(), false);
  assert.equal(climaxCount, 1);

  // 2) Cancel restaura imediatamente e libera lock sem travar próximo turno
  const seq2 = director.start({
    guardianOrStyle: 'solar-phoenix',
    capturedPieceId: 'p3-0',
    mode: 'ALWAYS',
  });
  assert.ok(seq2);
  assert.equal(director.isInputLocked(), true);
  assert.equal(director.cancel(), true);
  assert.equal(director.isInputLocked(), false);
  assert.equal(climaxCount, 2);

  assert.deepEqual(lifecycle, [
    'START:chrono-scarab',
    'CLIMAX',
    'END:SKIPPED',
    'START:solar-phoenix',
    'CLIMAX',
    'END:CANCELLED',
  ]);

  director.destroy();
});

test('Respeita modos de acessibilidade (REDUCED, CRITICAL_ONLY, OFF) e fallback de sprite ausente', () => {
  const director = new FatalityDirector();

  // OFF nunca dispara
  assert.equal(
    director.shouldTriggerFatality('OFF', {
      guardianOrStyle: 'chrono-scarab',
      capturedPieceId: 'p2-0',
      victimProgress: 48,
      isCritical: true,
      forced: true,
    }),
    false
  );
  assert.equal(
    director.start({
      guardianOrStyle: 'chrono-scarab',
      capturedPieceId: 'p2-0',
      mode: 'OFF',
    }),
    null
  );

  // CRITICAL_ONLY respeita captura comum vs captura crítica
  assert.equal(
    director.shouldTriggerFatality('CRITICAL_ONLY', {
      guardianOrStyle: 'void-leviathan',
      capturedPieceId: 'p2-0',
      victimProgress: 6,
      isCritical: false,
      isLeader: false,
    }),
    false
  );
  assert.equal(
    director.shouldTriggerFatality('CRITICAL_ONLY', {
      guardianOrStyle: 'void-leviathan',
      capturedPieceId: 'p2-0',
      victimProgress: 26,
    }),
    true
  );

  // REDUCED reduz duração e sinaliza flag `reduced: true`
  const fullSeq = director.start({
    guardianOrStyle: 'solar-phoenix',
    capturedPieceId: 'p2-0',
    mode: 'ALWAYS',
  });
  assert.ok(fullSeq);
  const fullDuration = fullSeq.totalDurationMs;
  director.cancel();

  const reducedSeq = director.start({
    guardianOrStyle: 'solar-phoenix',
    capturedPieceId: 'p2-0',
    mode: 'REDUCED',
  });
  assert.ok(reducedSeq);
  assert.equal(reducedSeq.reduced, true);
  assert.ok(reducedSeq.totalDurationMs < fullDuration, 'Modo reduzido deve encurtar drasticamente a sequência');
  director.cancel();

  // SpriteSequenceRunner aplica fallback gracioso sem quebrar quando textura não existe
  const missingWarnings: string[] = [];
  const runner = new SpriteSequenceRunner();
  const guardian = getGuardianConfig('astral-golem');

  const resolvedMissing = runner.resolveFrameAt(
    guardian,
    350,
    () => false,
    (key) => missingWarnings.push(key)
  );
  assert.equal(resolvedMissing.isFallback, true);
  assert.equal(resolvedMissing.frame, null);
  assert.equal(missingWarnings.length, 1);

  const resolvedPresent = runner.resolveFrameAt(guardian, 350, () => true);
  assert.equal(resolvedPresent.isFallback, false);
  assert.ok(resolvedPresent.frame?.path.includes('astral-golem_fatality.png'));

  director.destroy();
});
