import { PieceState } from '../board/PieceState';
import { Player } from '../players/Player';

export class WinManager {
  /**
   * Check if a player has successfully brought all their pieces to FINISHED state
   */
  public checkPlayerWin(player: Player): boolean {
    if (player.pieces.length === 0) return false;
    return player.pieces.every((piece) => piece.state === PieceState.FINISHED);
  }

  /**
   * Update ranks for winners
   */
  public registerWinner(player: Player, finishRankings: string[]): number {
    if (!player.isWinner) {
      player.isWinner = true;
      finishRankings.push(player.id);
      player.rank = finishRankings.length;
    }
    return player.rank!;
  }

  /**
   * Check if game should terminate (e.g. 1st winner reached in Quick/Classic or only 1 player remains)
   */
  public isGameComplete(_players: Player[], finishRankings: string[]): boolean {
    if (finishRankings.length >= 1) {
      // In casual mobile ludo, game concludes when 1st place wins, or when all but one finish
      return true;
    }
    return false;
  }
}
