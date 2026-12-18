import Phaser from 'phaser';
import { GameEngine } from '../../game/core/GameEngine';
import { GameEventType } from '../../game/core/GameEvents';
import { GameConfig, GameModeType } from '../../game/core/GameConfig';
import { Player } from '../../game/players/Player';
import { PlayerColor } from '../../game/board/PieceState';
import { getCreatureHeroPath, getPieceStyleMeta } from '../../game/board/PieceCatalog';
import { getGuardianConfig, GuardianConfig } from '../../game/board/guardians.config';
import { BoardScene } from '../../phaser/scenes/BoardScene';
import { NavigationService } from '../../services/NavigationService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { StorageService } from '../../services/StorageService';
import { createDebugPanel } from '../components/DebugPanel';
import { Dice3D } from '../components/Dice3D';

const SWORD_ICON_SVG = `
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/>
    <line x1="13" y1="19" x2="19" y2="13"/>
    <line x1="16" y1="16" x2="20" y2="20"/>
  </svg>
`;

const FLAG_ICON_SVG = `
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/>
    <line x1="4" y1="22" x2="4" y2="15"/>
  </svg>
`;

const MUSIC_ON_SVG = `
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M9 18V5l12-2v13"/>
    <circle cx="6" cy="18" r="3"/>
    <circle cx="18" cy="16" r="3"/>
  </svg>
`;

const MUSIC_OFF_SVG = `
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M9 18V5l12-2v13"/>
    <circle cx="6" cy="18" r="3"/>
    <circle cx="18" cy="16" r="3"/>
    <line x1="3" y1="3" x2="21" y2="21"/>
  </svg>
`;

export function createGameScreen(config?: GameConfig, players?: Player[]): HTMLElement {
  const container = document.createElement('div');
  container.className = 'screen-view game-screen active';
  container.id = 'screen-game';

  const engine = new GameEngine(config, players);
  const currentConfig = engine.getState().config;

  const modeLabels: Record<GameModeType, string> = {
    Classic: 'Clássico',
    Quick: 'Rápido',
    Blitz: 'Blitz',
    Power: 'Poderes',
  };

  const pRed = engine.getState().players.find((p) => p.color === PlayerColor.RED);
  const pGreen = engine.getState().players.find((p) => p.color === PlayerColor.GREEN);
  const pBlue = engine.getState().players.find((p) => p.color === PlayerColor.BLUE);
  const pYellow = engine.getState().players.find((p) => p.color === PlayerColor.YELLOW);

  function renderCornerCard(
    player: Player | undefined,
    slotClass: string,
    isRight: boolean
  ): string {
    if (!player) {
      return `<div class="player-corner-placeholder ${slotClass}"></div>`;
    }

    const isHuman = player.type === 'HUMAN';
    const displayName = player.name || (isHuman ? 'Você' : 'Bot');
    const creatureMeta = getPieceStyleMeta(player.pieceStyle);
    const heroPath = getCreatureHeroPath(player.pieceStyle);

    return `
      <div class="player-corner-hud ${slotClass} ${isRight ? 'is-right' : ''}" id="corner-hud-${player.color}" data-color="${player.color}">
        <div class="hud-avatar-medallion" title="${creatureMeta.name} · ${creatureMeta.killTitle}">
          <img class="hud-creature-portrait" src="${heroPath}" alt="${creatureMeta.name}" />
        </div>
        <div class="hud-player-meta">
          <div class="hud-name-line">
            <span class="hud-player-name">${displayName}</span>
            <span class="hud-player-pct tabular-nums" id="stat-pct-${player.color}">0%</span>
          </div>
          <div class="hud-progress-track">
            <div class="hud-progress-fill" id="stat-bar-${player.color}"></div>
          </div>
          <div class="hud-stats-inline tabular-nums">
            <span class="hud-stat-chip" title="Capturas">
              ${SWORD_ICON_SVG}
              <span id="stat-kills-${player.color}">${player.stats.piecesCaptured}</span>
            </span>
            <span class="hud-stat-chip" title="Peças finalizadas">
              ${FLAG_ICON_SVG}
              <span id="stat-finished-${player.color}">${player.stats.piecesFinished}/${player.pieces.length}</span>
            </span>
          </div>
        </div>
      </div>
    `;
  }

  container.innerHTML = `
    ${renderCornerCard(pRed, 'corner-slot-tl', false)}
    ${renderCornerCard(pGreen, 'corner-slot-tr', true)}

    <main class="game-board-viewport" id="game-board-container"></main>

    ${renderCornerCard(pBlue, 'corner-slot-bl', false)}
    ${renderCornerCard(pYellow, 'corner-slot-br', true)}

    <aside class="dice-tray-dock" aria-label="Bandeja do dado">
      <div class="dice-tray-card" id="dice-tray-card">
        <div class="dice-felt-well" id="dice-felt-well"></div>
        <div class="dice-tray-info">
          <span class="dice-tray-turn-label" id="tray-turn-player">Preparando mesa</span>
          <span class="dice-tray-status" id="hud-turn-banner">Carregando...</span>
        </div>
        <button class="dice-tray-action-btn" id="btn-roll-dice-tray" disabled>Rolar</button>
      </div>
    </aside>

    <section class="game-controls-panel" aria-label="Controles da partida">
      <div class="controls-meta-block">
        <span class="controls-mode-title">Ludo · ${modeLabels[currentConfig.mode] || currentConfig.mode}</span>
        <span class="controls-mode-sub">${engine.getState().players.length} jogadores · ${currentConfig.piecesPerPlayer} peças</span>
      </div>

      <div class="blitz-timer-readout ${currentConfig.timerEnabled ? 'visible' : ''}" id="blitz-timer-row">
        <span class="blitz-timer-label">Tempo do turno</span>
        <span class="blitz-timer-val tabular-nums" id="blitz-timer-val">${currentConfig.turnTimeLimitSeconds}s</span>
      </div>

      <div class="controls-btn-row">
        <button class="btn-table-action" id="btn-pause-game" aria-label="Pausar ou sair da partida">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
          <span>Pausar</span>
        </button>

        <button class="btn-table-action" id="btn-toggle-speed" aria-label="Alternar velocidade do jogo">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
          </svg>
          <span class="tabular-nums" id="speed-label">1x</span>
        </button>

        <button class="btn-table-action ${AudioService.getInstance().isMusicMuted() ? '' : 'music-active'}" id="btn-toggle-music-game" aria-label="Alternar música de fundo" title="Música">
          ${AudioService.getInstance().isMusicMuted() ? MUSIC_OFF_SVG : MUSIC_ON_SVG}
        </button>

        <button class="btn-table-action" id="btn-toggle-debug" aria-label="Abrir menu Debug">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
          </svg>
          <span>Debug</span>
        </button>
      </div>
    </section>

    <div class="fatality-banner-overlay" id="fatality-banner-overlay" aria-live="assertive">
      <div class="fatality-banner-card" id="fatality-banner-card">
        <div class="fatality-banner-crest">
          <img id="fatality-banner-avatar" src="" alt="" />
        </div>
        <div class="fatality-banner-copy">
          <span class="fatality-banner-tag">FATALITY</span>
          <span class="fatality-banner-guardian" id="fatality-banner-guardian">Chrono-Scarab</span>
          <span class="fatality-banner-move" id="fatality-banner-move">Temporal Disintegration</span>
        </div>
        <button type="button" class="fatality-skip-btn" id="btn-skip-fatality" aria-label="Pular animação de Fatality">Pular</button>
      </div>
    </div>

    <div class="modal-backdrop" id="pause-modal">
      <div class="modal-card">
        <h3 class="modal-title">Partida Pausada</h3>
        <p class="modal-desc">Deseja continuar na mesa ou retornar ao menu principal?</p>
        <div class="modal-actions">
          <button class="btn-primary" id="btn-resume-game">Continuar Jogo</button>
          <button class="btn-secondary" id="btn-surrender-game">Abandonar Partida</button>
        </div>
      </div>
    </div>
  `;

  const debugPanel = createDebugPanel(engine);
  container.appendChild(debugPanel);

  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const nav = NavigationService.getInstance();
  const storage = StorageService.getInstance();

  const activeArenaGuardian = getGuardianConfig(storage.getPieceStyle());
  container.style.setProperty('--arena-guardian-glow', activeArenaGuardian.corPrimaria);

  const turnBannerEl = container.querySelector('#hud-turn-banner') as HTMLElement;
  const trayPlayerEl = container.querySelector('#tray-turn-player') as HTMLElement;
  const trayCardEl = container.querySelector('#dice-tray-card') as HTMLElement;
  const diceWellEl = container.querySelector('#dice-felt-well') as HTMLElement;
  const rollBtnEl = container.querySelector('#btn-roll-dice-tray') as HTMLButtonElement;
  const speedLabelEl = container.querySelector('#speed-label') as HTMLElement;
  const btnToggleSpeed = container.querySelector('#btn-toggle-speed') as HTMLButtonElement;
  const blitzTimerValEl = container.querySelector('#blitz-timer-val') as HTMLElement;

  const fatalityOverlayEl = container.querySelector('#fatality-banner-overlay') as HTMLElement;
  const fatalityCardEl = container.querySelector('#fatality-banner-card') as HTMLElement;
  const fatalityAvatarEl = container.querySelector('#fatality-banner-avatar') as HTMLImageElement;
  const fatalityGuardianEl = container.querySelector('#fatality-banner-guardian') as HTMLElement;
  const fatalityMoveEl = container.querySelector('#fatality-banner-move') as HTMLElement;
  const skipFatalityBtn = container.querySelector('#btn-skip-fatality') as HTMLButtonElement;

  skipFatalityBtn?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    engine.skipFatality();
  });

  const handleRollAttempt = () => {
    if (engine.isInputBlocked()) return;
    const active = engine.getActivePlayer();
    if (active.type !== 'HUMAN') return;
    dice3D.setCanRoll(false);
    rollBtnEl.disabled = true;
    trayCardEl.classList.remove('can-roll');
    engine.rollDice();
  };

  const dice3D = new Dice3D({
    onRollClick: handleRollAttempt,
  });

  // Mount enlarged 3D dice permanently inside its dedicated felt tray well
  diceWellEl.appendChild(dice3D.getElement());
  diceWellEl.addEventListener('click', (e) => {
    if (e.target === diceWellEl && !rollBtnEl.disabled && !engine.isInputBlocked()) {
      handleRollAttempt();
    }
  });
  rollBtnEl.addEventListener('click', handleRollAttempt);

  // Keyboard shortcut: Space rolls dice for active human player (or skips active Fatality)
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'Space' && !e.repeat) {
      if (engine.isInputBlocked()) {
        e.preventDefault();
        engine.skipFatality();
        return;
      }
      const pauseModal = container.querySelector('#pause-modal');
      if (pauseModal?.classList.contains('open')) return;
      if (!rollBtnEl.disabled) {
        e.preventDefault();
        handleRollAttempt();
      }
    }
  };
  window.addEventListener('keydown', handleKeyDown);

  let currentSpeed = 1;
  btnToggleSpeed?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    currentSpeed = currentSpeed === 1 ? 2 : 1;
    engine.setSpeedMultiplier(currentSpeed);
    if (speedLabelEl) speedLabelEl.textContent = `${currentSpeed}x`;
    btnToggleSpeed.classList.toggle('speed-active', currentSpeed === 2);
  });

  const btnToggleMusic = container.querySelector('#btn-toggle-music-game') as HTMLButtonElement | null;
  btnToggleMusic?.addEventListener('click', () => {
    haptic.light();
    const isNowPlaying = audio.toggleMusic();
    btnToggleMusic.innerHTML = isNowPlaying ? MUSIC_ON_SVG : MUSIC_OFF_SVG;
    btnToggleMusic.classList.toggle('music-active', isNowPlaying);
    if (isNowPlaying) audio.playSfx('button');
  });

  const updateStatsHud = () => {
    engine.getState().players.forEach((player) => {
      const kEl = container.querySelector(`#stat-kills-${player.color}`);
      const fEl = container.querySelector(`#stat-finished-${player.color}`);
      const pctEl = container.querySelector(`#stat-pct-${player.color}`);
      const barEl = container.querySelector(`#stat-bar-${player.color}`) as HTMLElement | null;

      const maxTotal = Math.max(1, player.pieces.length * 56);
      const currentProgress = player.pieces.reduce((sum, p) => sum + p.progress, 0);
      const pct = Math.min(100, Math.round((currentProgress / maxTotal) * 100));

      if (kEl) kEl.textContent = `${player.stats.piecesCaptured}`;
      if (fEl) fEl.textContent = `${player.stats.piecesFinished}/${player.pieces.length}`;
      if (pctEl) pctEl.textContent = `${pct}%`;
      if (barEl) barEl.style.width = `${pct}%`;
    });
  };

  const updateHudTurn = () => {
    const active = engine.getActivePlayer();

    [PlayerColor.RED, PlayerColor.GREEN, PlayerColor.YELLOW, PlayerColor.BLUE].forEach((color) => {
      container.querySelector(`#corner-hud-${color}`)?.classList.remove('active');
    });

    container.querySelector(`#corner-hud-${active.color}`)?.classList.add('active');
    dice3D.setPlayerTheme(active.color);

    if (trayPlayerEl) {
      trayPlayerEl.textContent = active.type === 'HUMAN' ? `${active.name} · Sua vez` : `${active.name} · Automático`;
    }

    if (active.type === 'HUMAN') {
      turnBannerEl.textContent = 'Toque no dado para rolar';
      dice3D.setCanRoll(true);
      rollBtnEl.disabled = false;
      trayCardEl.classList.add('can-roll');
    } else {
      turnBannerEl.textContent = 'Aguardando rolagem...';
      dice3D.setCanRoll(false);
      rollBtnEl.disabled = true;
      trayCardEl.classList.remove('can-roll');
    }

    if (blitzTimerValEl && currentConfig.timerEnabled) {
      blitzTimerValEl.textContent = `${currentConfig.turnTimeLimitSeconds}s`;
    }

    updateStatsHud();
  };

  let phaserGame: Phaser.Game | null = null;
  setTimeout(() => {
    const boardContainer = container.querySelector('#game-board-container') as HTMLElement;
    if (!boardContainer) return;

    const width = boardContainer.clientWidth || 360;
    const height = boardContainer.clientHeight || 360;

    phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: boardContainer,
      width,
      height,
      transparent: true,
      physics: { default: 'arcade' },
      scene: [BoardScene],
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
    });

    phaserGame.scene.start('BoardScene', { engine });
    engine.start();
  }, 80);

  const cleanupGame = () => {
    window.removeEventListener('keydown', handleKeyDown);
    if (phaserGame) {
      phaserGame.destroy(true);
      phaserGame = null;
    }
    engine.destroy();
  };

  const events = engine.getEvents();

  events.on(GameEventType.TURN_STARTED, () => {
    updateHudTurn();
  });

  events.on(GameEventType.TIMER_TICK, (data: { secondsLeft: number }) => {
    if (blitzTimerValEl) {
      blitzTimerValEl.textContent = `${Math.max(0, data.secondsLeft)}s`;
    }
  });

  events.on(GameEventType.DICE_ROLLED, (data: { value: number; player: Player }) => {
    dice3D.setCanRoll(false);
    rollBtnEl.disabled = true;
    trayCardEl.classList.remove('can-roll');
    turnBannerEl.textContent = 'Rolando dado...';

    dice3D.rollTo(
      data.value,
      () => {
        if (data.player.type !== 'HUMAN') {
          turnBannerEl.textContent = `Tirou ${data.value}`;
        }
      },
      engine.getSpeedMultiplier()
    );
  });

  events.on(GameEventType.VALID_MOVES_UPDATED, (data: { player: Player; validPieceIds: string[]; diceValue: number }) => {
    if (data.player.type === 'HUMAN') {
      if (data.validPieceIds.length === 1) {
        turnBannerEl.textContent = `Dado ${data.diceValue} · Avanço automático`;
      } else if (data.validPieceIds.length > 1) {
        turnBannerEl.textContent = `Dado ${data.diceValue} · Selecione a peça`;
      }
    }
  });

  events.on(GameEventType.NO_VALID_MOVES, (data: { diceValue: number; reason?: string }) => {
    audio.playSfx('button');
    haptic.light();
    turnBannerEl.textContent = data.reason || `Dado ${data.diceValue} · Sem jogadas válidas`;
  });

  events.on(GameEventType.EXTRA_TURN_AWARDED, (data: { reason: string }) => {
    audio.playSfx('victory');
    haptic.light();
    turnBannerEl.textContent = `Turno extra · ${data.reason}`;
  });

  events.on(GameEventType.PIECE_MOVED, () => {
    updateStatsHud();
  });

  events.on(GameEventType.FATALITY_STARTED, (data: { guardian: GuardianConfig; reduced?: boolean }) => {
    dice3D.setCanRoll(false);
    rollBtnEl.disabled = true;
    trayCardEl.classList.remove('can-roll');
    turnBannerEl.textContent = `FATALITY · ${data.guardian.fatalityNome}`;

    if (fatalityOverlayEl && !data.reduced) {
      fatalityCardEl?.style.setProperty('--fatality-accent', data.guardian.corPrimaria);
      if (fatalityAvatarEl) {
        fatalityAvatarEl.src = data.guardian.estados.hero;
        fatalityAvatarEl.alt = data.guardian.nome;
      }
      if (fatalityGuardianEl) fatalityGuardianEl.textContent = data.guardian.nome;
      if (fatalityMoveEl) fatalityMoveEl.textContent = data.guardian.fatalityNome;
      fatalityOverlayEl.classList.add('active');
    }
  });

  events.on(GameEventType.FATALITY_ENDED, () => {
    fatalityOverlayEl?.classList.remove('active');
    updateStatsHud();
  });

  events.on(GameEventType.PIECE_CAPTURED, () => {
    updateStatsHud();
  });

  events.on(GameEventType.GAME_FINISHED, (data: any) => {
    audio.playSfx('confettiPop');
    haptic.success();
    turnBannerEl.textContent = `${data.winner.name} venceu!`;

    // Persist human stats locally
    const prevStats = storage.getStats();
    const humanPlayers = (data.allPlayers as Player[]).filter((p) => p.type === 'HUMAN');
    const primaryHuman = humanPlayers[0];
    if (primaryHuman) {
      storage.saveStats({
        gamesPlayed: prevStats.gamesPlayed + 1,
        gamesWon: prevStats.gamesWon + (data.winner.id === primaryHuman.id ? 1 : 0),
        gamesLost: prevStats.gamesLost + (data.winner.id !== primaryHuman.id ? 1 : 0),
        captures: prevStats.captures + primaryHuman.stats.piecesCaptured,
        piecesFinished: prevStats.piecesFinished + primaryHuman.stats.piecesFinished,
        sixesRolled: prevStats.sixesRolled + primaryHuman.stats.sixesRolled,
      });
    }

    setTimeout(() => {
      cleanupGame();
      nav.navigate('RESULTS', {
        winner: data.winner,
        rankings: data.rankings,
        allPlayers: data.allPlayers,
        totalTurns: data.totalTurns,
        config: currentConfig,
      });
    }, 1900);
  });

  const pauseModal = container.querySelector('#pause-modal') as HTMLElement;
  container.querySelector('#btn-pause-game')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    pauseModal.classList.add('open');
  });

  container.querySelector('#btn-resume-game')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    pauseModal.classList.remove('open');
  });

  container.querySelector('#btn-surrender-game')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.medium();
    cleanupGame();
    nav.navigate('MAIN_MENU');
  });

  container.querySelector('#btn-toggle-debug')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    debugPanel.classList.toggle('open');
  });

  return container;
}
