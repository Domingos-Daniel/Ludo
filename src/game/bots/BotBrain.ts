import { PieceModel, PieceState } from '../board/PieceState';
import { Player } from '../players/Player';
import { MoveValidator } from '../core/MoveValidator';

export interface BotDecision {
  pieceId: string;
  reason: string;
  score: number;
}

export class BotBrain {
  private moveValidator: MoveValidator;

  constructor(moveValidator: MoveValidator) {
    this.moveValidator = moveValidator;
  }

  /**
   * Decide which piece to move based on bot difficulty
   */
  public selectBestMove(
    botPlayer: Player,
    validPieces: PieceModel[],
    diceValue: number,
    allPlayers: Player[]
  ): PieceModel | null {
    if (validPieces.length === 0) return null;
    if (validPieces.length === 1) return validPieces[0];

    switch (botPlayer.type) {
      case 'BOT_EASY':
        return this.decideEasy(validPieces);
      case 'BOT_NORMAL':
        return this.decideNormal(validPieces, diceValue, allPlayers);
      case 'BOT_HARD':
      default:
        return this.decideHard(botPlayer, validPieces, diceValue, allPlayers);
    }
  }

  /**
   * Easy: completely random choice among valid pieces
   */
  private decideEasy(validPieces: PieceModel[]): PieceModel {
    const randomIndex = Math.floor(Math.random() * validPieces.length);
    return validPieces[randomIndex];
  }

  /**
   * Normal: Simple rule-based priority
   * 1. Finish a piece
   * 2. Capture an opponent
   * 3. Leave base if 6
   * 4. Land on safe cell
   * 5. Move furthest piece
   */
  private decideNormal(
    validPieces: PieceModel[],
    diceValue: number,
    allPlayers: Player[]
  ): PieceModel {
    for (const piece of validPieces) {
      const evaluation = this.moveValidator.evaluateMove(piece, diceValue, allPlayers);
      if (evaluation.willFinish) return piece;
    }

    for (const piece of validPieces) {
      const evaluation = this.moveValidator.evaluateMove(piece, diceValue, allPlayers);
      if (evaluation.willCapture) return piece;
    }

    // Leave base if possible
    const basePiece = validPieces.find((p) => p.state === PieceState.BASE);
    if (basePiece && diceValue === 6) return basePiece;

    // Land on safe cell
    for (const piece of validPieces) {
      const evaluation = this.moveValidator.evaluateMove(piece, diceValue, allPlayers);
      if (
        evaluation.targetState === PieceState.BOARD &&
        this.moveValidator.isCellSafe(evaluation.targetBoardPosition)
      ) {
        return piece;
      }
    }

    // Move piece with highest progress
    return [...validPieces].sort((a, b) => b.progress - a.progress)[0];
  }

  /**
   * Hard: Heuristic scoring with risk calculation
   */
  private decideHard(
    _botPlayer: Player,
    validPieces: PieceModel[],
    diceValue: number,
    allPlayers: Player[]
  ): PieceModel {
    let bestPiece = validPieces[0];
    let highestScore = -Infinity;

    for (const piece of validPieces) {
      const evaluation = this.moveValidator.evaluateMove(piece, diceValue, allPlayers);
      let score = 0;

      // 1. Finishing a piece is highest priority
      if (evaluation.willFinish) {
        score += 1000;
      }

      // 2. Capturing an opponent piece
      if (evaluation.willCapture) {
        score += 500;
      }

      // 3. Entering home path (immune to capture)
      if (piece.state === PieceState.BOARD && evaluation.targetState === PieceState.HOME_PATH) {
        score += 250;
      }

      // 4. Leaving base on roll 6
      if (piece.state === PieceState.BASE) {
        score += 180;
      }

      // 5. Landing on a safe cell
      if (
        evaluation.targetState === PieceState.BOARD &&
        this.moveValidator.isCellSafe(evaluation.targetBoardPosition)
      ) {
        score += 120;
      }

      // 6. Evading an opponent close behind
      if (piece.state === PieceState.BOARD && !this.moveValidator.isCellSafe(piece.boardPosition)) {
        const isThreatened = this.isThreatenedByOpponents(piece, allPlayers);
        if (isThreatened) {
          score += 150; // High incentive to run
        }
      }

      // 7. Base progress incentive (move forward)
      score += evaluation.targetProgress * 2;

      if (score > highestScore) {
        highestScore = score;
        bestPiece = piece;
      }
    }

    return bestPiece;
  }

  private isThreatenedByOpponents(piece: PieceModel, allPlayers: Player[]): boolean {
    for (const opponent of allPlayers) {
      if (opponent.id === piece.playerId) continue;

      for (const opPiece of opponent.pieces) {
        if (opPiece.state === PieceState.BOARD) {
          // Check if distance behind is between 1 and 6
          const dist = (piece.boardPosition - opPiece.boardPosition + 52) % 52;
          if (dist >= 1 && dist <= 6) {
            return true;
          }
        }
      }
    }
    return false;
  }
}
