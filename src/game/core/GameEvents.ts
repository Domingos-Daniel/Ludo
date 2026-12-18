export type EventCallback<T = any> = (data: T) => void;

export enum GameEventType {
  GAME_STARTED = 'GAME_STARTED',
  TURN_STARTED = 'TURN_STARTED',
  DICE_ROLLED = 'DICE_ROLLED',
  VALID_MOVES_UPDATED = 'VALID_MOVES_UPDATED',
  PIECE_SELECTED = 'PIECE_SELECTED',
  PIECE_MOVED = 'PIECE_MOVED',
  PIECE_CAPTURED = 'PIECE_CAPTURED',
  FATALITY_STARTED = 'FATALITY_STARTED',
  FATALITY_CLIMAX = 'FATALITY_CLIMAX',
  FATALITY_ENDED = 'FATALITY_ENDED',
  PIECE_FINISHED = 'PIECE_FINISHED',
  EXTRA_TURN_AWARDED = 'EXTRA_TURN_AWARDED',
  NO_VALID_MOVES = 'NO_VALID_MOVES',
  TURN_ENDED = 'TURN_ENDED',
  PLAYER_FINISHED = 'PLAYER_FINISHED',
  GAME_FINISHED = 'GAME_FINISHED',
  TIMER_TICK = 'TIMER_TICK',
  TIMER_EXPIRED = 'TIMER_EXPIRED',
}

export class GameEventBus {
  private listeners: Map<string, Set<EventCallback>> = new Map();

  public on<T = any>(event: GameEventType | string, callback: EventCallback<T>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);

    return () => this.off(event, callback);
  }

  public off(event: GameEventType | string, callback: EventCallback): void {
    const set = this.listeners.get(event);
    if (set) {
      set.delete(callback);
      if (set.size === 0) {
        this.listeners.delete(event);
      }
    }
  }

  public emit<T = any>(event: GameEventType | string, data?: T): void {
    const set = this.listeners.get(event);
    if (set) {
      set.forEach((cb) => {
        try {
          cb(data);
        } catch (err) {
          console.error(`Error in event listener for ${event}:`, err);
        }
      });
    }
  }

  public clear(): void {
    this.listeners.clear();
  }
}
