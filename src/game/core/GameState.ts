import { Player } from '../players/Player';
import { GameConfig } from './GameConfig';

export enum TurnPhase {
  WAITING_FOR_ROLL = 'WAITING_FOR_ROLL',
  ROLLING = 'ROLLING',
  SELECTING_PIECE = 'SELECTING_PIECE',
  ANIMATING_MOVE = 'ANIMATING_MOVE',
  RESOLVING = 'RESOLVING',
  TURN_END = 'TURN_END',
  GAME_OVER = 'GAME_OVER',
}

export interface GameState {
  config: GameConfig;
  players: Player[];
  activePlayerIndex: number;
  currentTurn: number;
  phase: TurnPhase;
  lastDiceValue: number | null;
  consecutiveSixes: number;
  validPieceIds: string[];
  winnerPlayerId: string | null;
  finishRankings: string[]; // Player IDs in order of finish
  turnTimeRemaining: number;
  history: Array<{
    turn: number;
    playerId: string;
    diceValue: number;
    pieceId?: string;
    action: 'MOVE' | 'CAPTURE' | 'LEAVE_BASE' | 'FINISH' | 'PASS';
  }>;
}
