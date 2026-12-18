import { PieceModel, PieceState } from '../board/PieceState';
import { Player } from '../players/Player';

export interface CaptureResult {
  hasCaptured: boolean;
  capturedPiece?: PieceModel;
  capturedPlayer?: Player;
  capturedPieces: Array<{ piece: PieceModel; player: Player }>;
  bonusTurnAwarded: boolean;
}

export class CaptureManager {
  private extraTurnOnCapture: boolean;

  constructor(extraTurnOnCapture: boolean = true) {
    this.extraTurnOnCapture = extraTurnOnCapture;
  }

  public executeCapture(
    targetBoardPos: number,
    actingPlayer: Player,
    allPlayers: Player[]
  ): CaptureResult {
    const capturedPieces: Array<{ piece: PieceModel; player: Player }> = [];

    for (const opponent of allPlayers) {
      if (opponent.id === actingPlayer.id) continue;

      const atTarget = opponent.pieces.filter(
        (p) => p.state === PieceState.BOARD && p.boardPosition === targetBoardPos
      );

      // Only single, unshielded opponent pieces can be captured (2+ form a blockade)
      if (atTarget.length === 1 && !atTarget[0].shielded) {
        const opPiece = atTarget[0];
        opPiece.state = PieceState.BASE;
        opPiece.boardPosition = -1;
        opPiece.homeProgress = -1;
        opPiece.progress = 0;
        opPiece.shielded = false;

        actingPlayer.stats.piecesCaptured++;
        opponent.stats.piecesLost++;

        capturedPieces.push({ piece: opPiece, player: opponent });
      }
    }

    if (capturedPieces.length > 0) {
      return {
        hasCaptured: true,
        capturedPiece: capturedPieces[0].piece,
        capturedPlayer: capturedPieces[0].player,
        capturedPieces,
        bonusTurnAwarded: this.extraTurnOnCapture,
      };
    }

    return {
      hasCaptured: false,
      capturedPieces: [],
      bonusTurnAwarded: false,
    };
  }
}
