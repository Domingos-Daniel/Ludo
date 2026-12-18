import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';

export interface GameModeInfo {
  id: 'Classic' | 'Quick' | 'Blitz' | 'Power';
  title: string;
  subtitle: string;
  description: string;
  iconSvg: string;
  accentColor: string;
  enabled: boolean;
  tag?: string;
}

export interface GameModeCardOptions {
  mode: GameModeInfo;
  isSelected: boolean;
  onSelect: (modeId: GameModeInfo['id']) => void;
}

export function createGameModeCard(options: GameModeCardOptions): HTMLElement {
  const { mode, isSelected, onSelect } = options;

  const card = document.createElement('div');
  card.className = `mode-card ${isSelected ? 'selected' : ''} ${!mode.enabled ? 'disabled' : ''}`;
  card.id = `mode-card-${mode.id.toLowerCase()}`;
  card.setAttribute('role', 'button');
  card.setAttribute('tabindex', mode.enabled ? '0' : '-1');
  card.setAttribute('aria-label', `${mode.title} - ${mode.description}`);
  card.style.setProperty('--mode-accent', mode.accentColor);

  const statusText = mode.enabled
    ? `<span class="mode-status-text active">${mode.tag || 'Disponível'}</span>`
    : `<span class="mode-status-text">Em breve</span>`;

  card.innerHTML = `
    <div class="mode-card-header">
      <div class="mode-card-icon">
        ${mode.iconSvg}
      </div>
      ${statusText}
    </div>
    <div class="mode-card-content">
      <h3 class="mode-card-title">${mode.title}</h3>
      <p class="mode-card-subtitle">${mode.subtitle}</p>
      <p class="mode-card-desc">${mode.description}</p>
    </div>
  `;

  if (mode.enabled) {
    const handleTrigger = () => {
      AudioService.getInstance().playSfx('button');
      HapticService.getInstance().light();
      onSelect(mode.id);
    };

    card.addEventListener('click', handleTrigger);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleTrigger();
      }
    });
  } else {
    card.addEventListener('click', () => {
      HapticService.getInstance().light();
      const toast = document.createElement('div');
      toast.className = 'quick-toast';
      toast.textContent = `O modo ${mode.title} será desbloqueado na próxima fase.`;
      document.body.appendChild(toast);
      setTimeout(() => toast.remove(), 2200);
    });
  }

  return card;
}
