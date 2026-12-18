import { PlayerColor, PieceModel } from '../board/PieceState';
import { PieceStyleId, DEFAULT_BOT_STYLES, normalizePieceStyleId } from '../board/PieceCatalog';

export type PlayerType = 'HUMAN' | 'BOT_EASY' | 'BOT_NORMAL' | 'BOT_HARD';

export interface Player {
  readonly id: string;
  readonly name: string;
  readonly color: PlayerColor;
  readonly type: PlayerType;
  readonly avatar: string;
  readonly pieceStyle: PieceStyleId;
  pieces: PieceModel[];
  score: number;
  rank?: number;
  isWinner: boolean;
  consecutiveSixes: number;
  energy: number;
  stats: {
    sixesRolled: number;
    piecesCaptured: number;
    piecesLost: number;
    piecesFinished: number;
    turnsPlayed: number;
  };
}

export function createPlayer(
  id: string,
  name: string,
  color: PlayerColor,
  type: PlayerType,
  piecesCount: number = 4,
  pieceStyle?: PieceStyleId
): Player {
  const pieces: PieceModel[] = [];
  for (let i = 0; i < piecesCount; i++) {
    pieces.push({
      id: `${color.toLowerCase()}-piece-${i}`,
      playerId: id,
      color,
      index: i,
      state: 'BASE' as any,
      boardPosition: -1,
      homeProgress: -1,
      progress: 0,
      shielded: false,
      frozen: false,
    });
  }

  const resolvedStyle: PieceStyleId = pieceStyle
    ? normalizePieceStyleId(pieceStyle)
    : type === 'HUMAN'
      ? 'SCARAB'
      : DEFAULT_BOT_STYLES[color];

  return {
    id,
    name,
    color,
    type,
    avatar: color.toLowerCase(),
    pieceStyle: resolvedStyle,
    pieces,
    score: 0,
    isWinner: false,
    consecutiveSixes: 0,
    energy: 100,
    stats: {
      sixesRolled: 0,
      piecesCaptured: 0,
      piecesLost: 0,
      piecesFinished: 0,
      turnsPlayed: 0,
    },
  };
}
