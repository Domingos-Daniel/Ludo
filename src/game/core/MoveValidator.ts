import { PieceModel, PieceState } from '../board/PieceState';
import { COLOR_PATHS } from '../board/BoardPath';
import { GameConfig } from './GameConfig';
import { Player } from '../players/Player';

export interface MoveEvaluation {
  canMove: boolean;
  targetState: PieceState;
  targetBoardPosition: number;
  targetHomeProgress: number;
  targetProgress: number;
  willCapture: boolean;
  capturedPieceId?: string;
  willFinish: boolean;
  reason?: string;
}

export class MoveValidator {
  private config: GameConfig;

  constructor(config: GameConfig) {
    this.config = config;
  }

  public evaluateMove(
    piece: PieceModel,
    diceValue: number,
    allPlayers: Player[]
  ): MoveEvaluation {
    const defaultFail: MoveEvaluation = {
      canMove: false,
      targetState: piece.state,
      targetBoardPosition: piece.boardPosition,
      targetHomeProgress: piece.homeProgress,
      targetProgress: piece.progress,
      willCapture: false,
      willFinish: false,
    };

    if (piece.state === PieceState.FINISHED) {
      return { ...defaultFail, reason: 'Peça já finalizada' };
    }

    if (piece.frozen) {
      return { ...defaultFail, reason: 'Peça congelada' };
    }

    const pathInfo = COLOR_PATHS[piece.color];

    // CASE 1: Piece is in BASE
    if (piece.state === PieceState.BASE) {
      if (this.config.needSixToLeaveBase && diceValue !== 6) {
        return { ...defaultFail, reason: 'Precisa de 6 para sair da base' };
      }

      const startCellIndex = pathInfo.startIndex;
      const ownPiecesAtStart = allPlayers
        .find((p) => p.id === piece.playerId)
        ?.pieces.filter(
          (p) => p.state === PieceState.BOARD && p.boardPosition === startCellIndex
        ) || [];

      if (ownPiecesAtStart.length >= 4) {
        return { ...defaultFail, reason: 'Limite de peças na casa de saída atingido' };
      }

      // Starting cells are safe zones: pieces coexist peacefully without capture
      return {
        canMove: true,
        targetState: PieceState.BOARD,
        targetBoardPosition: startCellIndex,
        targetHomeProgress: -1,
        targetProgress: 0,
        willCapture: false,
        willFinish: false,
      };
    }

    // CASE 2: Piece is on HOME_PATH
    if (piece.state === PieceState.HOME_PATH) {
      const nextHomeProgress = piece.homeProgress + diceValue;
      // 5 steps in home column: 0, 1, 2, 3, 4. Step 5 is the center finish!
      if (this.config.exactRollToFinish && nextHomeProgress > 5) {
        return { ...defaultFail, reason: 'Tirou mais do que o necessário para entrar no centro' };
      }

      const willFinish = nextHomeProgress >= 5;

      return {
        canMove: true,
        targetState: willFinish ? PieceState.FINISHED : PieceState.HOME_PATH,
        targetBoardPosition: -1,
        targetHomeProgress: willFinish ? 5 : nextHomeProgress,
        targetProgress: piece.progress + diceValue,
        willCapture: false,
        willFinish,
      };
    }

    // CASE 3: Piece is on main BOARD track
    if (piece.state === PieceState.BOARD) {
      const currentProgress = piece.progress;
      const newProgress = currentProgress + diceValue;

      // Check intermediate cells on the main track (up to progress 50) for opponent blockades
      const stepsOnMainTrack = newProgress > 50 ? Math.max(0, 50 - currentProgress) : diceValue;
      for (let s = 1; s <= stepsOnMainTrack; s++) {
        const checkPos = (piece.boardPosition + s) % 52;
        if (!this.isCellSafe(checkPos) && this.hasOpponentBlockade(checkPos, piece.playerId, allPlayers)) {
          return { ...defaultFail, reason: 'Passagem bloqueada por barreira adversária' };
        }
      }

      // If newProgress > 50, piece enters home path
      if (newProgress > 50) {
        const homeSteps = newProgress - 51; // 0..5
        if (this.config.exactRollToFinish && homeSteps > 5) {
          return { ...defaultFail, reason: 'Dado maior que o percurso restante' };
        }
        const willFinish = homeSteps >= 5;
        return {
          canMove: true,
          targetState: willFinish ? PieceState.FINISHED : PieceState.HOME_PATH,
          targetBoardPosition: -1,
          targetHomeProgress: willFinish ? 5 : homeSteps,
          targetProgress: newProgress,
          willCapture: false,
          willFinish,
        };
      }

      // Stays on main BOARD track
      const nextBoardPos = (piece.boardPosition + diceValue) % 52;

      // Check for capture of vulnerable single opponent piece(s)
      let willCapture = false;
      let capturedPieceId: string | undefined;

      if (this.config.captureEnabled && !this.isCellSafe(nextBoardPos)) {
        for (const opponent of allPlayers) {
          if (opponent.id === piece.playerId) continue;

          const enemyPiecesAtTarget = opponent.pieces.filter(
            (p) => p.state === PieceState.BOARD && p.boardPosition === nextBoardPos
          );

          if (enemyPiecesAtTarget.length === 1 && !enemyPiecesAtTarget[0].shielded) {
            willCapture = true;
            capturedPieceId = enemyPiecesAtTarget[0].id;
            break;
          }
        }
      }

      return {
        canMove: true,
        targetState: PieceState.BOARD,
        targetBoardPosition: nextBoardPos,
        targetHomeProgress: -1,
        targetProgress: newProgress,
        willCapture,
        capturedPieceId,
        willFinish: false,
      };
    }

    return defaultFail;
  }

  private hasOpponentBlockade(trackIndex: number, actingPlayerId: string, allPlayers: Player[]): boolean {
    for (const opponent of allPlayers) {
      if (opponent.id === actingPlayerId) continue;
      const enemyCount = opponent.pieces.filter(
        (p) => p.state === PieceState.BOARD && p.boardPosition === trackIndex
      ).length;
      if (enemyCount >= 2) {
        return true;
      }
    }
    return false;
  }

  public isCellSafe(trackIndex: number): boolean {
    const safeCells = [0, 8, 13, 21, 26, 34, 39, 47];
    return safeCells.includes(trackIndex);
  }

  public getValidMoves(player: Player, diceValue: number, allPlayers: Player[]): PieceModel[] {
    return player.pieces.filter((piece) => {
      const evalResult = this.evaluateMove(piece, diceValue, allPlayers);
      return evalResult.canMove;
    });
  }
}
