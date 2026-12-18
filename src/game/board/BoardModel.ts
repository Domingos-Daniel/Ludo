import { BoardCell, CellType } from './BoardCell';
import { PlayerColor, PieceModel, PieceState } from './PieceState';
import { MAIN_PATH_GRID_COORDS, SAFE_CELL_INDICES, COLOR_PATHS } from './BoardPath';

export interface BoardPixelCoord {
  x: number;
  y: number;
}

export class BoardModel {
  public readonly size: number; // e.g. 720
  public readonly cellSize: number; // size / 15
  public readonly cells: BoardCell[] = [];

  constructor(size: number = 720) {
    this.size = size;
    this.cellSize = size / 15;
    this.initCells();
  }

  private initCells(): void {
    MAIN_PATH_GRID_COORDS.forEach((coord, idx) => {
      let type = CellType.NORMAL;
      let ownerColor: PlayerColor | undefined;
      const isSafe = SAFE_CELL_INDICES.includes(idx);

      if (idx === 0) {
        type = CellType.START;
        ownerColor = PlayerColor.RED;
      } else if (idx === 13) {
        type = CellType.START;
        ownerColor = PlayerColor.GREEN;
      } else if (idx === 26) {
        type = CellType.START;
        ownerColor = PlayerColor.YELLOW;
      } else if (idx === 39) {
        type = CellType.START;
        ownerColor = PlayerColor.BLUE;
      } else if (isSafe) {
        type = CellType.SAFE;
      }

      this.cells.push({
        id: `track-${idx}`,
        index: idx,
        type,
        isSafe,
        ownerColor,
        gridX: coord.gridX,
        gridY: coord.gridY,
      });
    });
  }

  public gridToPixel(gridX: number, gridY: number): BoardPixelCoord {
    return {
      x: (gridX + 0.5) * this.cellSize,
      y: (gridY + 0.5) * this.cellSize,
    };
  }

  public getPiecePixelPosition(
    piece: PieceModel,
    allPieces?: PieceModel[]
  ): BoardPixelCoord & { scale: number } {
    const pathInfo = COLOR_PATHS[piece.color];

    if (piece.state === PieceState.BASE) {
      const baseCoord = pathInfo.baseCoords[piece.index] || pathInfo.baseCoords[0];
      const p = this.gridToPixel(baseCoord.gridX, baseCoord.gridY);
      return { x: p.x, y: p.y, scale: 1.0 };
    }

    if (piece.state === PieceState.BOARD) {
      const coord = MAIN_PATH_GRID_COORDS[piece.boardPosition];
      const p = this.gridToPixel(coord.gridX, coord.gridY);

      if (allPieces) {
        const sharing = allPieces.filter(
          (other) => other.state === PieceState.BOARD && other.boardPosition === piece.boardPosition
        );
        if (sharing.length > 1) {
          const idx = sharing.findIndex((other) => other.id === piece.id);
          const offset = this.calculateStackOffset(idx, sharing.length);
          return { x: p.x + offset.x, y: p.y + offset.y, scale: offset.scale };
        }
      }
      return { x: p.x, y: p.y, scale: 1.0 };
    }

    if (piece.state === PieceState.HOME_PATH) {
      const step = Math.min(piece.homeProgress, 4);
      const coord = pathInfo.homePathGridCoords[step];
      const p = this.gridToPixel(coord.gridX, coord.gridY);

      if (allPieces) {
        const sharing = allPieces.filter(
          (other) =>
            other.state === PieceState.HOME_PATH &&
            other.color === piece.color &&
            other.homeProgress === piece.homeProgress
        );
        if (sharing.length > 1) {
          const idx = sharing.findIndex((other) => other.id === piece.id);
          const offset = this.calculateStackOffset(idx, sharing.length);
          return { x: p.x + offset.x, y: p.y + offset.y, scale: offset.scale };
        }
      }
      return { x: p.x, y: p.y, scale: 1.0 };
    }

    // FINISHED - Center of the board (spread neatly in color triangle)
    const center = this.gridToPixel(pathInfo.centerCoord.gridX, pathInfo.centerCoord.gridY);
    if (allPieces) {
      const finishedSameColor = allPieces.filter(
        (other) => other.state === PieceState.FINISHED && other.color === piece.color
      );
      const idx = finishedSameColor.findIndex((other) => other.id === piece.id);
      const offset = this.calculateCenterOffset(piece.color, idx);
      return { x: center.x + offset.x, y: center.y + offset.y, scale: 0.82 };
    }
    return { x: center.x, y: center.y, scale: 0.82 };
  }

  private calculateStackOffset(index: number, total: number): { x: number; y: number; scale: number } {
    const shift = 10;
    if (total === 2) {
      return index === 0 ? { x: -shift, y: 0, scale: 0.85 } : { x: shift, y: 0, scale: 0.85 };
    }
    if (total === 3) {
      if (index === 0) return { x: -shift, y: -shift, scale: 0.78 };
      if (index === 1) return { x: shift, y: -shift, scale: 0.78 };
      return { x: 0, y: shift, scale: 0.78 };
    }
    // 4 pieces
    const x = index % 2 === 0 ? -shift : shift;
    const y = index < 2 ? -shift : shift;
    return { x, y, scale: 0.75 };
  }

  private calculateCenterOffset(color: PlayerColor, index: number): { x: number; y: number } {
    const d = 16;
    switch (color) {
      case PlayerColor.RED:
        return { x: -d + (index % 2) * 8, y: -8 + Math.floor(index / 2) * 16 };
      case PlayerColor.GREEN:
        return { x: -8 + Math.floor(index / 2) * 16, y: -d + (index % 2) * 8 };
      case PlayerColor.YELLOW:
        return { x: d - (index % 2) * 8, y: -8 + Math.floor(index / 2) * 16 };
      case PlayerColor.BLUE:
        return { x: -8 + Math.floor(index / 2) * 16, y: d - (index % 2) * 8 };
    }
  }

  public getStepsForPieceMove(piece: PieceModel, diceValue: number): BoardPixelCoord[] {
    const pathInfo = COLOR_PATHS[piece.color];
    const steps: BoardPixelCoord[] = [];

    if (piece.state === PieceState.BASE) {
      // Direct jump from base to start cell
      const startCoord = MAIN_PATH_GRID_COORDS[pathInfo.startIndex];
      steps.push(this.gridToPixel(startCoord.gridX, startCoord.gridY));
      return steps;
    }

    let currPos = piece.boardPosition;
    let currState = piece.state;
    let currHomeProgress = piece.homeProgress;

    for (let i = 1; i <= diceValue; i++) {
      if (currState === PieceState.BOARD) {
        if (currPos === pathInfo.homeEntryTrackIndex) {
          currState = PieceState.HOME_PATH;
          currHomeProgress = 0;
          const homeCoord = pathInfo.homePathGridCoords[0];
          steps.push(this.gridToPixel(homeCoord.gridX, homeCoord.gridY));
        } else {
          currPos = (currPos + 1) % 52;
          const coord = MAIN_PATH_GRID_COORDS[currPos];
          steps.push(this.gridToPixel(coord.gridX, coord.gridY));
        }
      } else if (currState === PieceState.HOME_PATH) {
        currHomeProgress++;
        if (currHomeProgress >= 5) {
          steps.push(this.gridToPixel(pathInfo.centerCoord.gridX, pathInfo.centerCoord.gridY));
        } else {
          const homeCoord = pathInfo.homePathGridCoords[currHomeProgress];
          steps.push(this.gridToPixel(homeCoord.gridX, homeCoord.gridY));
        }
      }
    }

    return steps;
  }
}
