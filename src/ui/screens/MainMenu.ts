import { NavigationService } from '../../services/NavigationService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { StorageService } from '../../services/StorageService';
import {
  PIECE_STYLES,
  PieceStyleId,
  getPieceStyleMeta,
  getCreatureHeroPath,
  normalizePieceStyleId,
} from '../../game/board/PieceCatalog';
import { getGuardianConfig } from '../../game/board/guardians.config';

const MUSIC_ON_SVG = `
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
    <path d="M9 18V5l12-2v13"/>
    <circle cx="6" cy="18" r="3"/>
    <circle cx="18" cy="16" r="3"/>
  </svg>
`;

const MUSIC_OFF_SVG = `
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
    <path d="M9 18V5l12-2v13"/>
    <circle cx="6" cy="18" r="3"/>
    <circle cx="18" cy="16" r="3"/>
    <line x1="3" y1="3" x2="21" y2="21"/>
  </svg>
`;

export function createMainMenu(): HTMLElement {
  const container = document.createElement('div');
  container.className = 'screen-view menu-screen menu-realms-screen active';
  container.id = 'screen-main-menu';

  const storage = StorageService.getInstance();
  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const nav = NavigationService.getInstance();

  const playerName = storage.getPlayerName();
  const stats = storage.getStats();
  let selectedStyle: PieceStyleId = normalizePieceStyleId(storage.getPieceStyle());

  const initials =
    playerName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'LA';

  const renderGuardianStage = (meta = getPieceStyleMeta(selectedStyle)) => {
    const guardian = getGuardianConfig(meta.id);
    return `
      <div class="guardian-plaque" style="--guardian-accent: ${guardian.corPrimaria};">
        <span class="guardian-plaque-title">Guardião Atual · ${guardian.raridade}</span>
      </div>

      <div class="guardian-pedestal-stage" style="--guardian-accent: ${guardian.corPrimaria};">
        <div class="guardian-aura" aria-hidden="true"></div>
        <img
          class="guardian-hero-float"
          id="menu-guardian-hero"
          src="${getCreatureHeroPath(meta.id)}"
          alt="${meta.name}"
          referrerPolicy="no-referrer"
        />
        <div class="guardian-rune-ring" aria-hidden="true"></div>
      </div>

      <div class="guardian-roster-card" style="--guardian-accent: ${guardian.corPrimaria};">
        <div class="guardian-carousel-row">
          <button class="guardian-arrow-btn" id="btn-guardian-prev" aria-label="Guardião anterior">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>

          <div class="guardian-mini-strip" role="radiogroup" aria-label="Escolher guardião ativo">
            ${PIECE_STYLES.map(
              (st) => `
                <button
                  type="button"
                  class="guardian-mini-tile ${st.id === selectedStyle ? 'active' : ''}"
                  data-guardian-id="${st.id}"
                  title="${st.name} · ${st.killTitle}"
                >
                  <img src="${getCreatureHeroPath(st.id)}" alt="${st.name}" referrerPolicy="no-referrer" />
                </button>
              `
            ).join('')}
          </div>

          <button class="guardian-arrow-btn" id="btn-guardian-next" aria-label="Próximo guardião">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </button>
        </div>

        <div class="guardian-caption-box">
          <h3 class="guardian-active-name" id="menu-guardian-name">${meta.name}</h3>
          <p class="guardian-active-sub" id="menu-guardian-sub">${meta.subtitle} · Fatality: <strong>${meta.killTitle}</strong></p>
          <button type="button" class="guardian-preview-btn" id="btn-preview-fatality">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <polygon points="5 3 19 12 5 21 5 3"/>
            </svg>
            <span>Preview Fatality</span>
          </button>
        </div>
      </div>
    `;
  };

  const musicMuted = audio.isMusicMuted();

  container.innerHTML = `
    <div class="realms-menu-shell">
      <header class="realms-menu-topbar">
        <button class="realms-profile-plate" id="user-badge" aria-label="Abrir perfil e estatísticas">
          <div class="avatar-circle">${initials}</div>
          <div class="user-info">
            <span class="user-name">${playerName}</span>
            <span class="user-level tabular-nums">${stats.gamesWon} vitórias · ${stats.gamesPlayed} partidas</span>
          </div>
        </button>

        <div class="realms-topbar-actions">
          <button
            class="btn-icon ${musicMuted ? '' : 'is-music-on'}"
            id="btn-toggle-music-menu"
            aria-label="${musicMuted ? 'Ativar trilha sonora' : 'Silenciar trilha sonora'}"
            title="Trilha Sonora"
          >
            ${musicMuted ? MUSIC_OFF_SVG : MUSIC_ON_SVG}
          </button>
          <button class="btn-icon" id="nav-profile" aria-label="Perfil e histórico">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="8" r="5"/>
              <path d="M20 21a8 8 0 0 0-16 0"/>
            </svg>
          </button>
          <button class="btn-icon" id="btn-quick-settings" aria-label="Configurações">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="3"/>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
            </svg>
          </button>
        </div>
      </header>

      <div class="realms-mobile-brand" aria-hidden="true">
        <span class="realms-mobile-title">LUDO</span>
        <span class="realms-mobile-sub">EXOTIC REALMS</span>
      </div>

      <div class="realms-menu-stage">
        <aside class="realms-nav-panel">
          <div class="realms-crest-lockup">
            <svg class="realms-crest-wings" viewBox="0 0 180 42" fill="none" aria-hidden="true">
              <path d="M90 6L98 18L90 32L82 18L90 6Z" fill="#c084fc" stroke="#fde68a" stroke-width="1.6"/>
              <path d="M74 18C52 12 30 6 10 10C24 18 36 22 52 24C36 25 22 24 12 28C30 31 54 29 74 24" stroke="#eab308" stroke-width="2" stroke-linecap="round"/>
              <path d="M106 18C128 12 150 6 170 10C156 18 144 22 128 24C144 25 158 24 168 28C150 31 126 29 106 24" stroke="#eab308" stroke-width="2" stroke-linecap="round"/>
            </svg>
            <h1 class="realms-main-title">Ludo</h1>
            <p class="realms-sub-title">Exotic Realms</p>
            <span class="realms-tagline">Batalha dos Seis Guardiões</span>
          </div>

          <div class="realms-nav-buttons">
            <button class="btn-primary realms-play-cta" id="btn-play" aria-label="Configurar e iniciar partida">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3"/>
              </svg>
              <span>Jogar</span>
            </button>

            <button class="realms-rail-btn" id="btn-modes" aria-label="Escolher modo de jogo">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect width="7" height="7" x="3" y="3" rx="1"/>
                <rect width="7" height="7" x="14" y="3" rx="1"/>
                <rect width="7" height="7" x="14" y="14" rx="1"/>
                <rect width="7" height="7" x="3" y="14" rx="1"/>
              </svg>
              <span>Modos</span>
            </button>

            <button class="realms-rail-btn" id="btn-classic-quick" aria-label="Escolher mesa e bots">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
              <span>Guardiões</span>
            </button>

            <button class="realms-rail-btn" id="btn-menu-profile" aria-label="Ver perfil e conquistas">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/>
                <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
                <path d="M4 22h16"/>
                <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>
                <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>
                <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
              </svg>
              <span>Perfil</span>
            </button>

            <button class="realms-rail-btn" id="nav-settings" aria-label="Configurações de áudio e vibração">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="4" y1="21" x2="4" y2="14"/>
                <line x1="4" y1="10" x2="4" y2="3"/>
                <line x1="12" y1="21" x2="12" y2="12"/>
                <line x1="12" y1="8" x2="12" y2="3"/>
                <line x1="20" y1="21" x2="20" y2="16"/>
                <line x1="20" y1="12" x2="20" y2="3"/>
                <line x1="1" y1="14" x2="7" y2="14"/>
                <line x1="9" y1="8" x2="15" y2="8"/>
                <line x1="17" y1="16" x2="23" y2="16"/>
              </svg>
              <span>Ajustes</span>
            </button>
          </div>
        </aside>

        <section class="realms-guardian-showcase" id="guardian-showcase-mount">
          ${renderGuardianStage()}
        </section>
      </div>
    </div>

    <div class="modal-backdrop" id="fatality-preview-modal">
      <div class="modal-card fatality-preview-card" id="fatality-preview-card">
        <span class="fatality-banner-tag">PREVIEW FATALITY</span>
        <h3 class="modal-title" id="preview-guardian-title">Chrono-Scarab</h3>
        <p class="fatality-preview-move" id="preview-fatality-name">Temporal Disintegration</p>
        <div class="fatality-preview-stage">
          <img id="preview-fatality-img" src="" alt="" />
        </div>
        <span class="fatality-preview-step" id="preview-fatality-step">Fase 1</span>
        <p class="modal-desc" id="preview-fatality-desc"></p>
        <div class="modal-actions">
          <button type="button" class="btn-primary" id="btn-replay-fatality-preview">Reproduzir Sequência</button>
          <button type="button" class="btn-secondary" id="btn-close-fatality-preview">Fechar</button>
        </div>
      </div>
    </div>
  `;

  const showcaseMount = container.querySelector('#guardian-showcase-mount') as HTMLElement;
  const musicBtn = container.querySelector('#btn-toggle-music-menu') as HTMLButtonElement | null;
  const previewModal = container.querySelector('#fatality-preview-modal') as HTMLElement;
  const previewCard = container.querySelector('#fatality-preview-card') as HTMLElement;
  const previewTitle = container.querySelector('#preview-guardian-title') as HTMLElement;
  const previewMove = container.querySelector('#preview-fatality-name') as HTMLElement;
  const previewImg = container.querySelector('#preview-fatality-img') as HTMLImageElement;
  const previewStep = container.querySelector('#preview-fatality-step') as HTMLElement;
  const previewDesc = container.querySelector('#preview-fatality-desc') as HTMLElement;
  let previewTimers: Array<ReturnType<typeof setTimeout>> = [];

  const stopPreviewTimers = () => {
    previewTimers.forEach((t) => clearTimeout(t));
    previewTimers = [];
  };

  const playFatalityPreview = () => {
    stopPreviewTimers();
    const guardian = getGuardianConfig(selectedStyle);
    previewCard?.style.setProperty('--guardian-accent', guardian.corPrimaria);
    if (previewTitle) previewTitle.textContent = `${guardian.nome} · ${guardian.raridade}`;
    if (previewMove) previewMove.textContent = guardian.fatalityNome;
    if (previewDesc) previewDesc.textContent = guardian.fatalityDesc;

    audio.playSfx(guardian.sfxKey);
    haptic.medium();

    let elapsed = 0;
    guardian.fatalityFrames.forEach((frame, idx) => {
      const t = setTimeout(() => {
        if (previewImg) {
          previewImg.src = frame.path;
          previewImg.alt = `${guardian.nome} - ${frame.label}`;
        }
        if (previewStep) {
          previewStep.textContent = `Etapa ${idx + 1}/${guardian.fatalityFrames.length} · ${frame.label}`;
        }
      }, elapsed);
      previewTimers.push(t);
      elapsed += Math.max(420, frame.durationMs + 220);
    });
  };

  container.querySelector('#btn-replay-fatality-preview')?.addEventListener('click', () => {
    playFatalityPreview();
  });

  container.querySelector('#btn-close-fatality-preview')?.addEventListener('click', () => {
    audio.playSfx('button');
    stopPreviewTimers();
    previewModal?.classList.remove('open');
  });

  musicBtn?.addEventListener('click', () => {
    haptic.light();
    const isNowPlaying = audio.toggleMusic();
    musicBtn.innerHTML = isNowPlaying ? MUSIC_ON_SVG : MUSIC_OFF_SVG;
    musicBtn.classList.toggle('is-music-on', isNowPlaying);
    musicBtn.setAttribute('aria-label', isNowPlaying ? 'Silenciar trilha sonora' : 'Ativar trilha sonora');
    if (isNowPlaying) audio.playSfx('button');
  });

  const updateSelectedGuardian = (newId: PieceStyleId) => {
    selectedStyle = normalizePieceStyleId(newId);
    storage.savePieceStyle(selectedStyle);
    if (showcaseMount) {
      showcaseMount.innerHTML = renderGuardianStage(getPieceStyleMeta(selectedStyle));
      bindGuardianListeners();
    }
  };

  const bindGuardianListeners = () => {
    showcaseMount.querySelectorAll('.guardian-mini-tile').forEach((btn) => {
      btn.addEventListener('click', () => {
        const gid = btn.getAttribute('data-guardian-id') as PieceStyleId;
        audio.playSfx('button');
        haptic.light();
        updateSelectedGuardian(gid);
      });
    });

    showcaseMount.querySelector('#btn-guardian-prev')?.addEventListener('click', () => {
      const idx = PIECE_STYLES.findIndex((s) => s.id === selectedStyle);
      const prev = PIECE_STYLES[(idx - 1 + PIECE_STYLES.length) % PIECE_STYLES.length];
      audio.playSfx('button');
      haptic.light();
      updateSelectedGuardian(prev.id);
    });

    showcaseMount.querySelector('#btn-guardian-next')?.addEventListener('click', () => {
      const idx = PIECE_STYLES.findIndex((s) => s.id === selectedStyle);
      const next = PIECE_STYLES[(idx + 1) % PIECE_STYLES.length];
      audio.playSfx('button');
      haptic.light();
      updateSelectedGuardian(next.id);
    });

    showcaseMount.querySelector('#btn-preview-fatality')?.addEventListener('click', () => {
      previewModal?.classList.add('open');
      playFatalityPreview();
    });
  };

  bindGuardianListeners();

  container.querySelector('#btn-play')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.medium();
    nav.navigate('PLAYER_SETUP', { mode: 'Classic' });
  });

  container.querySelector('#btn-classic-quick')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.navigate('PLAYER_SETUP', { mode: 'Classic' });
  });

  container.querySelector('#btn-modes')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.navigate('MODE_SELECT');
  });

  container.querySelector('#user-badge')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.navigate('PROFILE');
  });

  container.querySelector('#nav-profile')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.navigate('PROFILE');
  });

  container.querySelector('#btn-menu-profile')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.navigate('PROFILE');
  });

  container.querySelector('#btn-quick-settings')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.navigate('SETTINGS');
  });

  container.querySelector('#nav-settings')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.navigate('SETTINGS');
  });

  return container;
}
