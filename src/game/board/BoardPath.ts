import { PlayerColor } from './PieceState';

/**
 * Standard Ludo board layout (15x15 grid)
 * Total main track cells = 52
 * Each quadrant has 13 track steps
 *
 * Color entry on track:
 * RED: track cell 0 (grid (1, 6))
 * GREEN: track cell 13 (grid (8, 1))
 * YELLOW: track cell 26 (grid (13, 8))
 * BLUE: track cell 39 (grid (6, 13))
 *
 * Safe cells:
 * - 4 Start cells: 0, 13, 26, 39
 * - 4 Star safe cells (8 steps after start): 8, 21, 34, 47
 *
 * Home path entry occurs after 50 steps around the board:
 * - RED enters red home path after cell 50 (turn into col 7)
 * - GREEN enters green home path after cell 11 (turn into row 7)
 * - YELLOW enters yellow home path after cell 24 (turn into col 7)
 * - BLUE enters blue home path after cell 37 (turn into row 7)
 * Total steps to finish = 56 (50 main track steps + 5 home path steps + 1 into center)
 */

export interface ColorPathInfo {
  readonly color: PlayerColor;
  readonly startIndex: number; // Index on main path where piece leaves base
  readonly homeEntryTrackIndex: number; // Last cell on main path before entering home path
  readonly homePathGridCoords: Array<{ gridX: number; gridY: number }>;
  readonly baseCoords: Array<{ gridX: number; gridY: number }>;
  readonly centerCoord: { gridX: number; gridY: number };
}

// 52 Main track grid coordinates (x: 0..14, y: 0..14)
export const MAIN_PATH_GRID_COORDS: Array<{ gridX: number; gridY: number }> = [
  // RED track segment (0..12)
  { gridX: 1, gridY: 6 }, // 0: RED START (Safe)
  { gridX: 2, gridY: 6 }, // 1
  { gridX: 3, gridY: 6 }, // 2
  { gridX: 4, gridY: 6 }, // 3
  { gridX: 5, gridY: 6 }, // 4
  { gridX: 6, gridY: 5 }, // 5
  { gridX: 6, gridY: 4 }, // 6
  { gridX: 6, gridY: 3 }, // 7
  { gridX: 6, gridY: 2 }, // 8: STAR SAFE
  { gridX: 6, gridY: 1 }, // 9
  { gridX: 6, gridY: 0 }, // 10
  { gridX: 7, gridY: 0 }, // 11
  { gridX: 8, gridY: 0 }, // 12

  // GREEN track segment (13..25)
  { gridX: 8, gridY: 1 }, // 13: GREEN START (Safe)
  { gridX: 8, gridY: 2 }, // 14
  { gridX: 8, gridY: 3 }, // 15
  { gridX: 8, gridY: 4 }, // 16
  { gridX: 8, gridY: 5 }, // 17
  { gridX: 9, gridY: 6 }, // 18
  { gridX: 10, gridY: 6 }, // 19
  { gridX: 11, gridY: 6 }, // 20
  { gridX: 12, gridY: 6 }, // 21: STAR SAFE
  { gridX: 13, gridY: 6 }, // 22
  { gridX: 14, gridY: 6 }, // 23
  { gridX: 14, gridY: 7 }, // 24
  { gridX: 14, gridY: 8 }, // 25

  // YELLOW track segment (26..38)
  { gridX: 13, gridY: 8 }, // 26: YELLOW START (Safe)
  { gridX: 12, gridY: 8 }, // 27
  { gridX: 11, gridY: 8 }, // 28
  { gridX: 10, gridY: 8 }, // 29
  { gridX: 9, gridY: 8 }, // 30
  { gridX: 8, gridY: 9 }, // 31
  { gridX: 8, gridY: 10 }, // 32
  { gridX: 8, gridY: 11 }, // 33
  { gridX: 8, gridY: 12 }, // 34: STAR SAFE
  { gridX: 8, gridY: 13 }, // 35
  { gridX: 8, gridY: 14 }, // 36
  { gridX: 7, gridY: 14 }, // 37
  { gridX: 6, gridY: 14 }, // 38

  // BLUE track segment (39..51)
  { gridX: 6, gridY: 13 }, // 39: BLUE START (Safe)
  { gridX: 6, gridY: 12 }, // 40
  { gridX: 6, gridY: 11 }, // 41
  { gridX: 6, gridY: 10 }, // 42
  { gridX: 6, gridY: 9 }, // 43
  { gridX: 5, gridY: 8 }, // 44
  { gridX: 4, gridY: 8 }, // 45
  { gridX: 3, gridY: 8 }, // 46
  { gridX: 2, gridY: 8 }, // 47: STAR SAFE
  { gridX: 1, gridY: 8 }, // 48
  { gridX: 0, gridY: 8 }, // 49
  { gridX: 0, gridY: 7 }, // 50
  { gridX: 0, gridY: 6 }, // 51
];

export const SAFE_CELL_INDICES: number[] = [0, 8, 13, 21, 26, 34, 39, 47];

export const COLOR_PATHS: Record<PlayerColor, ColorPathInfo> = {
  [PlayerColor.RED]: {
    color: PlayerColor.RED,
    startIndex: 0,
    homeEntryTrackIndex: 50,
    homePathGridCoords: [
      { gridX: 1, gridY: 7 },
      { gridX: 2, gridY: 7 },
      { gridX: 3, gridY: 7 },
      { gridX: 4, gridY: 7 },
      { gridX: 5, gridY: 7 },
    ],
    baseCoords: [
      { gridX: 1.5, gridY: 1.5 },
      { gridX: 3.5, gridY: 1.5 },
      { gridX: 1.5, gridY: 3.5 },
      { gridX: 3.5, gridY: 3.5 },
    ],
    centerCoord: { gridX: 7, gridY: 7 },
  },
  [PlayerColor.GREEN]: {
    color: PlayerColor.GREEN,
    startIndex: 13,
    homeEntryTrackIndex: 11,
    homePathGridCoords: [
      { gridX: 7, gridY: 1 },
      { gridX: 7, gridY: 2 },
      { gridX: 7, gridY: 3 },
      { gridX: 7, gridY: 4 },
      { gridX: 7, gridY: 5 },
    ],
    baseCoords: [
      { gridX: 10.5, gridY: 1.5 },
      { gridX: 12.5, gridY: 1.5 },
      { gridX: 10.5, gridY: 3.5 },
      { gridX: 12.5, gridY: 3.5 },
    ],
    centerCoord: { gridX: 7, gridY: 7 },
  },
  [PlayerColor.YELLOW]: {
    color: PlayerColor.YELLOW,
    startIndex: 26,
    homeEntryTrackIndex: 24,
    homePathGridCoords: [
      { gridX: 13, gridY: 7 },
      { gridX: 12, gridY: 7 },
      { gridX: 11, gridY: 7 },
      { gridX: 10, gridY: 7 },
      { gridX: 9, gridY: 7 },
    ],
    baseCoords: [
      { gridX: 10.5, gridY: 10.5 },
      { gridX: 12.5, gridY: 10.5 },
      { gridX: 10.5, gridY: 12.5 },
      { gridX: 12.5, gridY: 12.5 },
    ],
    centerCoord: { gridX: 7, gridY: 7 },
  },
  [PlayerColor.BLUE]: {
    color: PlayerColor.BLUE,
    startIndex: 39,
    homeEntryTrackIndex: 37,
    homePathGridCoords: [
      { gridX: 7, gridY: 13 },
      { gridX: 7, gridY: 12 },
      { gridX: 7, gridY: 11 },
      { gridX: 7, gridY: 10 },
      { gridX: 7, gridY: 9 },
    ],
    baseCoords: [
      { gridX: 1.5, gridY: 10.5 },
      { gridX: 3.5, gridY: 10.5 },
      { gridX: 1.5, gridY: 12.5 },
      { gridX: 3.5, gridY: 12.5 },
    ],
    centerCoord: { gridX: 7, gridY: 7 },
  },
};
