import type { FatalityMode } from '../game/fatality/FatalityDirector';

export interface UserSettings {
  musicVolume: number;
  sfxVolume: number;
  hapticsEnabled: boolean;
  animationSpeed: 'NORMAL' | 'FAST';
  fatalityMode: FatalityMode;
  language: 'pt-BR' | 'en-US';
}

export interface UserStats {
  gamesPlayed: number;
  gamesWon: number;
  gamesLost: number;
  captures: number;
  piecesFinished: number;
  sixesRolled: number;
  favoriteMode: string;
  totalPlayTime: number;
}

const DEFAULT_SETTINGS: UserSettings = {
  musicVolume: 0.7,
  sfxVolume: 0.8,
  hapticsEnabled: true,
  animationSpeed: 'NORMAL',
  fatalityMode: 'ALWAYS',
  language: 'pt-BR',
};

const DEFAULT_STATS: UserStats = {
  gamesPlayed: 0,
  gamesWon: 0,
  gamesLost: 0,
  captures: 0,
  piecesFinished: 0,
  sixesRolled: 0,
  favoriteMode: 'Classic',
  totalPlayTime: 0,
};

import { PieceStyleId, normalizePieceStyleId } from '../game/board/PieceCatalog';

const STORAGE_KEYS = {
  SETTINGS: 'ludo_arena_settings',
  STATS: 'ludo_arena_stats',
  PLAYER_NAME: 'ludo_arena_player_name',
  PIECE_STYLE: 'ludo_arena_piece_style',
  TUTORIAL_COMPLETED: 'ludo_arena_tutorial',
};

export class StorageService {
  private static instance: StorageService;

  public static getInstance(): StorageService {
    if (!StorageService.instance) {
      StorageService.instance = new StorageService();
    }
    return StorageService.instance;
  }

  public getSettings(): UserSettings {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      return data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  }

  public saveSettings(settings: Partial<UserSettings>): void {
    try {
      const current = this.getSettings();
      const updated = { ...current, ...settings };
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updated));
    } catch (err) {
      console.warn('StorageService: failed to save settings', err);
    }
  }

  public getStats(): UserStats {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.STATS);
      return data ? { ...DEFAULT_STATS, ...JSON.parse(data) } : DEFAULT_STATS;
    } catch {
      return DEFAULT_STATS;
    }
  }

  public saveStats(stats: Partial<UserStats>): void {
    try {
      const current = this.getStats();
      const updated = { ...current, ...stats };
      localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(updated));
    } catch (err) {
      console.warn('StorageService: failed to save stats', err);
    }
  }

  public getPlayerName(): string {
    try {
      return localStorage.getItem(STORAGE_KEYS.PLAYER_NAME) || 'Jogador 1';
    } catch {
      return 'Jogador 1';
    }
  }

  public savePlayerName(name: string): void {
    try {
      localStorage.setItem(STORAGE_KEYS.PLAYER_NAME, name.trim() || 'Jogador 1');
    } catch (err) {
      console.warn('StorageService: failed to save player name', err);
    }
  }

  public getPieceStyle(): PieceStyleId {
    try {
      const val = localStorage.getItem(STORAGE_KEYS.PIECE_STYLE);
      return normalizePieceStyleId(val);
    } catch {
      return 'SCARAB';
    }
  }

  public savePieceStyle(style: PieceStyleId): void {
    try {
      localStorage.setItem(STORAGE_KEYS.PIECE_STYLE, style);
    } catch (err) {
      console.warn('StorageService: failed to save piece style', err);
    }
  }
}
