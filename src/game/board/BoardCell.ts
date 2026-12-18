import { PlayerColor } from './PieceState';

export enum CellType {
  NORMAL = 'NORMAL',
  SAFE = 'SAFE',
  START = 'START',
  HOME_PATH = 'HOME_PATH',
  FINAL = 'FINAL',
  BASE = 'BASE',
}

export interface BoardCell {
  readonly id: string;
  readonly index: number; // 0..51 for main path, or special index
  readonly type: CellType;
  readonly isSafe: boolean;
  readonly ownerColor?: PlayerColor;
  readonly gridX: number; // 0..14 on standard 15x15 Ludo grid
  readonly gridY: number; // 0..14 on standard 15x15 Ludo grid
}
