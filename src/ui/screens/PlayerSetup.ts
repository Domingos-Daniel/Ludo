import { PlayerColor } from '../../game/board/PieceState';
import {
  PIECE_STYLES,
  PieceStyleId,
  DEFAULT_BOT_STYLES,
  getPieceStyleMeta,
  getCreatureHeroPath,
  normalizePieceStyleId,
} from '../../game/board/PieceCatalog';
import { PlayerType, Player, createPlayer } from '../../game/players/Player';
import { GameModeType, getDefaultGameConfig } from '../../game/core/GameConfig';
import { NavigationService } from '../../services/NavigationService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { StorageService } from '../../services/StorageService';

interface PlayerSlotConfig {
  color: PlayerColor;
  name: string;
  type: PlayerType;
  pieceStyle: PieceStyleId;
}

export function createPlayerSetup(mode: GameModeType = 'Classic'): HTMLElement {
  const container = document.createElement('div');
  container.className = 'screen-view player-setup-screen active';
  container.id = 'screen-player-setup';

  const storage = StorageService.getInstance();
  const savedName = storage.getPlayerName();
  const savedStyle = normalizePieceStyleId(storage.getPieceStyle());

  let playerCount: 2 | 3 | 4 = 4;

  // Ordered for fair seatings: 2 players -> RED & YELLOW (opposite diagonal corners)
  const slotConfigs: Record<PlayerColor, PlayerSlotConfig> = {
    [PlayerColor.RED]: {
      color: PlayerColor.RED,
      name: savedName || 'Você',
      type: 'HUMAN',
      pieceStyle: savedStyle,
    },
    [PlayerColor.GREEN]: {
      color: PlayerColor.GREEN,
      name: 'Bot Luna',
      type: 'BOT_NORMAL',
      pieceStyle: DEFAULT_BOT_STYLES[PlayerColor.GREEN],
    },
    [PlayerColor.YELLOW]: {
      color: PlayerColor.YELLOW,
      name: 'Bot Thor',
      type: 'BOT_NORMAL',
      pieceStyle: DEFAULT_BOT_STYLES[PlayerColor.YELLOW],
    },
    [PlayerColor.BLUE]: {
      color: PlayerColor.BLUE,
      name: 'Bot Maya',
      type: 'BOT_NORMAL',
      pieceStyle: DEFAULT_BOT_STYLES[PlayerColor.BLUE],
    },
  };

  const getActiveColorsForCount = (count: 2 | 3 | 4): PlayerColor[] => {
    if (count === 2) return [PlayerColor.RED, PlayerColor.YELLOW];
    if (count === 3) return [PlayerColor.RED, PlayerColor.GREEN, PlayerColor.YELLOW];
    return [PlayerColor.RED, PlayerColor.GREEN, PlayerColor.YELLOW, PlayerColor.BLUE];
  };

  const colorHex: Record<PlayerColor, string> = {
    [PlayerColor.RED]: '#c82333',
    [PlayerColor.GREEN]: '#15803d',
    [PlayerColor.YELLOW]: '#d97706',
    [PlayerColor.BLUE]: '#1d4ed8',
  };

  const colorLabels: Record<PlayerColor, string> = {
    [PlayerColor.RED]: 'Rubi · Canto Superior Esquerdo',
    [PlayerColor.GREEN]: 'Esmeralda · Canto Superior Direito',
    [PlayerColor.YELLOW]: 'Âmbar · Canto Inferior Direito',
    [PlayerColor.BLUE]: 'Safira · Canto Inferior Esquerdo',
  };

  const modeLabels: Record<GameModeType, string> = {
    Classic: 'Clássico',
    Quick: 'Rápido',
    Blitz: 'Blitz',
    Power: 'Poderes',
  };

  container.innerHTML = `
    <header class="screen-top-nav">
      <button class="btn-icon" id="btn-setup-back" aria-label="Voltar">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
      </button>
      <div class="screen-title-group">
        <h2 class="screen-title">Configurar Mesa</h2>
        <span class="screen-subtitle">Modo ${modeLabels[mode] || mode} · Escolha sua criatura e golpe especial</span>
      </div>
      <div style="width: 44px;"></div>
    </header>

    <main class="setup-scroll-container">
      <section class="setup-section">
        <label class="setup-section-title">Participantes na Mesa</label>
        <div class="player-count-tabs" id="player-count-tabs">
          <button class="count-tab-btn" data-count="2">2 Jogadores</button>
          <button class="count-tab-btn" data-count="3">3 Jogadores</button>
          <button class="count-tab-btn active" data-count="4">4 Jogadores</button>
        </div>
      </section>

      <section class="setup-section">
        <label class="setup-section-title">Assentos, Criaturas Míticas e Golpes Especiais</label>
        <div class="slots-container" id="slots-list"></div>
      </section>
    </main>

    <footer class="mode-select-footer">
      <button class="btn-primary" id="btn-start-game">
        <span>Iniciar Partida</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <polygon points="5 3 19 12 5 21 5 3"/>
        </svg>
      </button>
    </footer>
  `;

  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const nav = NavigationService.getInstance();

  const slotsList = container.querySelector('#slots-list') as HTMLElement;
  const countTabs = container.querySelectorAll('.count-tab-btn');

  const renderSlots = () => {
    slotsList.innerHTML = '';
    const activeColors = getActiveColorsForCount(playerCount);

    activeColors.forEach((color, idx) => {
      const slot = slotConfigs[color];
      const styleMeta = getPieceStyleMeta(slot.pieceStyle);
      const slotCard = document.createElement('div');
      slotCard.className = 'slot-card slot-card-expanded';

      slotCard.innerHTML = `
        <div class="slot-main-row">
          <div class="slot-creature-hero-box" style="--team-color: ${colorHex[slot.color]};" title="${styleMeta.name}">
            <img class="slot-creature-hero-img" src="${getCreatureHeroPath(slot.pieceStyle)}" alt="${styleMeta.name}" />
          </div>
          <div class="slot-details">
            <div class="slot-header-row">
              <span class="slot-color-pip-mini" style="background: ${colorHex[slot.color]};"></span>
              <span class="slot-color-name">${colorLabels[slot.color]}</span>
            </div>
            <input type="text" class="slot-name-input" value="${slot.name}" maxlength="16" aria-label="Nome do jogador" />
            <span class="slot-kill-badge">
              <strong>${styleMeta.name}</strong> · Kill: <strong>${styleMeta.killTitle}</strong> — ${styleMeta.killDesc}
            </span>
          </div>
          <div class="slot-controls-col">
            <select class="slot-select slot-type-select" aria-label="Tipo de jogador">
              <option value="HUMAN" ${slot.type === 'HUMAN' ? 'selected' : ''}>Humano</option>
              <option value="BOT_EASY" ${slot.type === 'BOT_EASY' ? 'selected' : ''}>Bot Fácil</option>
              <option value="BOT_NORMAL" ${slot.type === 'BOT_NORMAL' ? 'selected' : ''}>Bot Normal</option>
              <option value="BOT_HARD" ${slot.type === 'BOT_HARD' ? 'selected' : ''}>Bot Difícil</option>
            </select>
          </div>
        </div>

        <div class="creature-picker-strip" role="radiogroup" aria-label="Selecionar criatura">
          ${PIECE_STYLES.map(
            (st) => `
              <button
                type="button"
                class="creature-pick-btn ${slot.pieceStyle === st.id ? 'active' : ''}"
                data-style-id="${st.id}"
                title="${st.name} · ${st.killTitle}"
              >
                <img class="creature-pick-thumb" src="${getCreatureHeroPath(st.id)}" alt="${st.name}" loading="lazy" />
                <span class="creature-pick-name">${st.name}</span>
              </button>
            `
          ).join('')}
        </div>
      `;

      const nameInput = slotCard.querySelector('.slot-name-input') as HTMLInputElement;
      nameInput.addEventListener('change', (e) => {
        slot.name = (e.target as HTMLInputElement).value.trim() || `Jogador ${idx + 1}`;
        if (idx === 0 && slot.type === 'HUMAN') {
          storage.savePlayerName(slot.name);
        }
      });

      const typeSelect = slotCard.querySelector('.slot-type-select') as HTMLSelectElement;
      typeSelect.addEventListener('change', (e) => {
        slot.type = (e.target as HTMLSelectElement).value as PlayerType;
        audio.playSfx('button');
        haptic.light();
        renderSlots();
      });

      slotCard.querySelectorAll('.creature-pick-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = normalizePieceStyleId(btn.getAttribute('data-style-id'));
          slot.pieceStyle = picked;
          if (idx === 0 && slot.type === 'HUMAN') {
            storage.savePieceStyle(picked);
          }
          audio.playSfx('button');
          haptic.light();
          renderSlots();
        });
      });

      slotsList.appendChild(slotCard);
    });
  };

  renderSlots();

  countTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      audio.playSfx('button');
      haptic.light();

      countTabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');

      playerCount = Number(tab.getAttribute('data-count')) as 2 | 3 | 4;
      renderSlots();
    });
  });

  container.querySelector('#btn-setup-back')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.goBack();
  });

  container.querySelector('#btn-start-game')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.medium();

    const config = getDefaultGameConfig(mode, playerCount);
    const activeColors = getActiveColorsForCount(playerCount);
    const players: Player[] = activeColors.map((color) => {
      const slot = slotConfigs[color];
      return createPlayer(
        `player-${slot.color.toLowerCase()}`,
        slot.name,
        slot.color,
        slot.type,
        config.piecesPerPlayer,
        slot.pieceStyle
      );
    });

    nav.navigate('GAME', {
      config,
      players,
    });
  });

  return container;
}
