export enum PlayerColor {
  RED = 'RED',
  GREEN = 'GREEN',
  YELLOW = 'YELLOW',
  BLUE = 'BLUE',
}

export enum PieceState {
  BASE = 'BASE',
  BOARD = 'BOARD',
  HOME_PATH = 'HOME_PATH',
  FINISHED = 'FINISHED',
}

export interface PieceModel {
  readonly id: string;
  readonly playerId: string;
  readonly color: PlayerColor;
  readonly index: number; // 0..3
  state: PieceState;
  boardPosition: number; // 0..51 when in BOARD, -1 in BASE/FINISHED
  homeProgress: number; // 0..5 when in HOME_PATH (5 is final center)
  progress: number; // Total step count from starting cell (0..56)
  shielded: boolean;
  frozen: boolean;
}
