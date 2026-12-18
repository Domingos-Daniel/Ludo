import { NavigationService } from '../../services/NavigationService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';
import { StorageService } from '../../services/StorageService';

export function createSettingsScreen(): HTMLElement {
  const container = document.createElement('div');
  container.className = 'screen-view player-setup-screen active';
  container.id = 'screen-settings';

  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const storage = StorageService.getInstance();
  const nav = NavigationService.getInstance();

  const settings = storage.getSettings();

  container.innerHTML = `
    <header class="screen-top-nav">
      <button class="btn-icon" id="btn-settings-back" aria-label="Voltar">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
      </button>
      <div class="screen-title-group">
        <h2 class="screen-title">Ajustes da Mesa</h2>
        <span class="screen-subtitle">Trilha sonora, efeitos e vibração</span>
      </div>
      <div style="width: 44px;"></div>
    </header>

    <main class="setup-scroll-container">
      <div class="setup-section">
        <label class="setup-section-title">Trilha Sonora &amp; Efeitos</label>
        <div class="slots-container">
          <label class="slot-card slot-toggle-row" for="toggle-music">
            <div class="slot-details">
              <span class="ranking-player-name">Trilha Sonora Exotic Realms</span>
              <span class="slot-color-name">Música temática mística no menu e batalha épica na arena</span>
            </div>
            <input type="checkbox" class="realms-switch" id="toggle-music" ${settings.musicVolume > 0 ? 'checked' : ''} />
          </label>

          <label class="slot-card slot-toggle-row" for="toggle-sfx">
            <div class="slot-details">
              <span class="ranking-player-name">Efeitos Sonoros</span>
              <span class="slot-color-name">Dado, saltos, golpes especiais e vitória</span>
            </div>
            <input type="checkbox" class="realms-switch" id="toggle-sfx" ${settings.sfxVolume > 0 ? 'checked' : ''} />
          </label>

          <label class="slot-card slot-toggle-row" for="toggle-haptic">
            <div class="slot-details">
              <span class="ranking-player-name">Resposta Tátil</span>
              <span class="slot-color-name">Vibração leve nos movimentos e impactos</span>
            </div>
            <input type="checkbox" class="realms-switch" id="toggle-haptic" ${settings.hapticsEnabled ? 'checked' : ''} />
          </label>
        </div>
      </div>

      <div class="setup-section">
        <label class="setup-section-title" for="select-fatality-mode">Fatalities &amp; Acessibilidade</label>
        <div class="slots-container">
          <div class="slot-card slot-toggle-row">
            <div class="slot-details">
              <span class="ranking-player-name">Modo de Fatalities</span>
              <span class="slot-color-name">Controle a intensidade cinematográfica das capturas</span>
            </div>
            <select class="slot-select" id="select-fatality-mode" aria-label="Modo de Fatalities">
              <option value="ALWAYS" ${settings.fatalityMode === 'ALWAYS' ? 'selected' : ''}>Sempre</option>
              <option value="CRITICAL_ONLY" ${settings.fatalityMode === 'CRITICAL_ONLY' ? 'selected' : ''}>Apenas Captura Crítica</option>
              <option value="REDUCED" ${settings.fatalityMode === 'REDUCED' ? 'selected' : ''}>Reduzido</option>
              <option value="OFF" ${settings.fatalityMode === 'OFF' ? 'selected' : ''}>Desativado</option>
            </select>
          </div>
        </div>
      </div>

      <div class="setup-section">
        <label class="setup-section-title">Dados Locais</label>
        <div class="slot-card slot-toggle-row">
          <div class="slot-details">
            <span class="ranking-player-name">Zerar Histórico de Partidas</span>
            <span class="slot-color-name">Reinicia contadores de vitórias e capturas</span>
          </div>
          <button class="btn-secondary" id="btn-reset-stats">Limpar</button>
        </div>
      </div>
    </main>
  `;

  container.querySelector('#btn-settings-back')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    nav.goBack();
  });

  container.querySelector('#toggle-music')?.addEventListener('change', (e) => {
    const enabled = (e.target as HTMLInputElement).checked;
    storage.saveSettings({ musicVolume: enabled ? 0.65 : 0 });
    audio.refreshMusicVolume();
    if (enabled) {
      audio.startMusic('MENU');
      audio.playSfx('button');
    } else {
      audio.stopMusic();
    }
  });

  container.querySelector('#toggle-sfx')?.addEventListener('change', (e) => {
    const enabled = (e.target as HTMLInputElement).checked;
    storage.saveSettings({ sfxVolume: enabled ? 0.8 : 0 });
    if (enabled) audio.playSfx('button');
  });

  container.querySelector('#toggle-haptic')?.addEventListener('change', (e) => {
    const enabled = (e.target as HTMLInputElement).checked;
    storage.saveSettings({ hapticsEnabled: enabled });
    if (enabled) haptic.light();
  });

  container.querySelector('#select-fatality-mode')?.addEventListener('change', (e) => {
    const mode = (e.target as HTMLSelectElement).value as any;
    storage.saveSettings({ fatalityMode: mode });
    audio.playSfx('button');
    haptic.light();
  });

  container.querySelector('#btn-reset-stats')?.addEventListener('click', () => {
    audio.playSfx('button');
    haptic.light();
    storage.saveStats({
      gamesPlayed: 0,
      gamesWon: 0,
      gamesLost: 0,
      captures: 0,
      piecesFinished: 0,
      sixesRolled: 0,
    });
    const toast = document.createElement('div');
    toast.className = 'quick-toast';
    toast.textContent = 'Estatísticas reiniciadas.';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2200);
  });

  return container;
}
