import './index.css';
import { NavigationService, ScreenName } from './services/NavigationService';
import { AudioService } from './services/AudioService';
import { createMainMenu } from './ui/screens/MainMenu';
import { createModeSelect } from './ui/screens/ModeSelect';
import { createPlayerSetup } from './ui/screens/PlayerSetup';
import { createGameScreen } from './ui/screens/GameScreen';
import { createResultsScreen, ResultsScreenData } from './ui/screens/ResultsScreen';
import { createSettingsScreen } from './ui/screens/SettingsScreen';
import { createProfileScreen } from './ui/screens/ProfileScreen';
import { GameModeType, GameConfig } from './game/core/GameConfig';
import { Player } from './game/players/Player';

class App {
  private appRoot: HTMLElement;
  private appContainer: HTMLElement;
  private screensContainer: HTMLElement;
  private currentScreenElement: HTMLElement | null = null;

  constructor() {
    const root = document.getElementById('app');
    if (!root) {
      throw new Error('Element with id #app not found in document');
    }
    this.appRoot = root;

    // Build the mobile portrait shell
    this.appContainer = document.createElement('div');
    this.appContainer.className = 'app-container';
    this.appContainer.id = 'app-viewport';

    this.screensContainer = document.createElement('div');
    this.screensContainer.id = 'screens-container';
    this.screensContainer.style.width = '100%';
    this.screensContainer.style.height = '100%';
    this.screensContainer.style.position = 'relative';

    this.appContainer.appendChild(this.screensContainer);
    this.appRoot.appendChild(this.appContainer);

    this.setupServices();
    this.setupNavigation();
    this.renderScreen('MAIN_MENU');
  }

  private setupServices(): void {
    const audio = AudioService.getInstance();
    // Warm up audio & start Exotic Realms soundtrack on first user touch or click
    const unlockAudio = () => {
      audio.init();
      audio.startMusic('MENU');
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
    };
    window.addEventListener('click', unlockAudio, { passive: true });
    window.addEventListener('touchstart', unlockAudio, { passive: true });
  }

  private setupNavigation(): void {
    const nav = NavigationService.getInstance();
    nav.subscribe((screen: ScreenName, params?: Record<string, unknown>) => {
      this.renderScreen(screen, params);
    });

    // Listen for hardware/browser back events
    window.addEventListener('popstate', () => {
      nav.goBack();
    });
  }

  private renderScreen(screen: ScreenName, params?: Record<string, unknown>): void {
    // Clear previous screen element
    if (this.currentScreenElement) {
      this.currentScreenElement.remove();
      this.currentScreenElement = null;
    }

    const audio = AudioService.getInstance();
    if (screen === 'GAME') {
      audio.startMusic('ARENA');
    } else {
      audio.startMusic('MENU');
    }

    switch (screen) {
      case 'MAIN_MENU': {
        const mainMenu = createMainMenu();
        this.screensContainer.appendChild(mainMenu);
        this.currentScreenElement = mainMenu;
        break;
      }
      case 'MODE_SELECT': {
        const modeSelect = createModeSelect();
        this.screensContainer.appendChild(modeSelect);
        this.currentScreenElement = modeSelect;
        break;
      }
      case 'PLAYER_SETUP': {
        const mode = (params?.mode as GameModeType) || 'Classic';
        const setup = createPlayerSetup(mode);
        this.screensContainer.appendChild(setup);
        this.currentScreenElement = setup;
        break;
      }
      case 'GAME': {
        const config = params?.config as GameConfig | undefined;
        const players = params?.players as Player[] | undefined;
        const game = createGameScreen(config, players);
        this.screensContainer.appendChild(game);
        this.currentScreenElement = game;
        break;
      }
      case 'RESULTS': {
        const resultsData = params as unknown as ResultsScreenData;
        const results = createResultsScreen(resultsData);
        this.screensContainer.appendChild(results);
        this.currentScreenElement = results;
        break;
      }
      case 'SETTINGS': {
        const settings = createSettingsScreen();
        this.screensContainer.appendChild(settings);
        this.currentScreenElement = settings;
        break;
      }
      case 'PROFILE': {
        const profile = createProfileScreen();
        this.screensContainer.appendChild(profile);
        this.currentScreenElement = profile;
        break;
      }
      default: {
        const placeholder = document.createElement('div');
        placeholder.className = 'screen-view active';
        placeholder.style.padding = '24px';
        placeholder.style.display = 'flex';
        placeholder.style.flexDirection = 'column';
        placeholder.style.alignItems = 'center';
        placeholder.style.justifyContent = 'center';
        placeholder.style.textAlign = 'center';
        placeholder.style.gap = '16px';

        placeholder.innerHTML = `
          <h2 style="font-size: 1.5rem; color: var(--accent);">${screen}</h2>
          <button class="btn-secondary" id="btn-back-to-menu">
            &larr; Voltar ao Menu
          </button>
        `;

        placeholder.querySelector('#btn-back-to-menu')?.addEventListener('click', () => {
          NavigationService.getInstance().navigate('MAIN_MENU');
        });

        this.screensContainer.appendChild(placeholder);
        this.currentScreenElement = placeholder;
        break;
      }
    }
  }
}

// Bootstrap application when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new App());
} else {
  new App();
}
