export type ScreenName =
  | 'MAIN_MENU'
  | 'MODE_SELECT'
  | 'PLAYER_SETUP'
  | 'GAME'
  | 'RESULTS'
  | 'SETTINGS'
  | 'PROFILE';

export type NavigationListener = (screen: ScreenName, params?: Record<string, unknown>) => void;

export class NavigationService {
  private static instance: NavigationService;
  private currentScreen: ScreenName = 'MAIN_MENU';
  private history: ScreenName[] = [];
  private listeners: NavigationListener[] = [];

  public static getInstance(): NavigationService {
    if (!NavigationService.instance) {
      NavigationService.instance = new NavigationService();
    }
    return NavigationService.instance;
  }

  public getCurrentScreen(): ScreenName {
    return this.currentScreen;
  }

  public navigate(to: ScreenName, params?: Record<string, unknown>): void {
    if (this.currentScreen === to) return;
    this.history.push(this.currentScreen);
    this.currentScreen = to;
    this.notify(to, params);
  }

  public goBack(): boolean {
    if (this.history.length === 0) return false;
    const prev = this.history.pop()!;
    this.currentScreen = prev;
    this.notify(prev);
    return true;
  }

  public subscribe(listener: NavigationListener): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(screen: ScreenName, params?: Record<string, unknown>): void {
    for (const listener of this.listeners) {
      listener(screen, params);
    }
  }
}
