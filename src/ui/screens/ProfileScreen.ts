import { NavigationService } from '../../services/NavigationService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { StorageService } from '../../services/StorageService';

export function createProfileScreen(): HTMLElement {
  const container = document.createElement('div');
  container.className = 'screen-view player-setup-screen active';
  container.id = 'screen-profile';

  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const nav = NavigationService.getInstance();
  const storage = StorageService.getInstance();

  const stats = storage.getStats();
  const playerName = storage.getPlayerName();
  const initials = playerName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'LA';
  const winRate = stats.gamesPlayed > 0 ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) : 0;

  container.innerHTML = `
    <header class="screen-top-nav">
      <button class="btn-icon" id="btn-profile-back" aria-label="Voltar">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
      </button>
      <div class="screen-title-group">
        <h2 class="screen-title">Perfil e Histórico</h2>
        <span class="screen-subtitle">Desempenho salvo localmente</span>
      </div>
      <div style="width: 44px;"></div>
    </header>

    <main class="setup-scroll-container">
      <div class="results-header" style="margin-top: 8px;">
        <div class="avatar-circle" style="width: 72px; height: 72px; font-size: 1.5rem; margin-bottom: 10px;">
          ${initials}
        </div>
        <h2 class="screen-title">${playerName}</h2>
        <div class="meta-inline" style="margin-top: 4px;">
          <span class="tabular-nums">${winRate}% aproveitamento</span>
          <span class="meta-sep" aria-hidden="true">·</span>
          <span class="tabular-nums">${stats.piecesFinished} peças finalizadas</span>
        </div>
      </div>

      <section class="setup-section" style="margin-top: 12px;">
        <label class="setup-section-title" for="profile-name-input">Nome na Mesa</label>
        <div class="slot-card slot-toggle-row">
          <input
            type="text"
            id="profile-name-input"
            class="slot-name-input"
            value="${playerName}"
            maxlength="16"
            aria-label="Editar nome do jogador"
          />
          <button class="btn-secondary" id="btn-save-profile-name">Salvar</button>
        </div>
      </section>

      <section class="setup-section">
        <label class="setup-section-title">Estatísticas Gerais</label>
        <div class="match-stats-grid">
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${stats.gamesPlayed}</span>
            <span class="stat-lbl">Partidas</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${stats.gamesWon}</span>
            <span class="stat-lbl">Vitórias</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${stats.captures}</span>
            <span class="stat-lbl">Capturas</span>
          </div>
        </div>
      </section>
    </main>
  `;

  container.querySelector('#btn-profile-back')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.goBack();
  });

  const nameInput = container.querySelector('#profile-name-input') as HTMLInputElement;
  container.querySelector('#btn-save-profile-name')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    storage.savePlayerName(nameInput.value);
    const toast = document.createElement('div');
    toast.className = 'quick-toast';
    toast.textContent = 'Nome salvo com sucesso.';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2200);
  });

  return container;
}
