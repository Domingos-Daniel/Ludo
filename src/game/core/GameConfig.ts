export type GameModeType = 'Classic' | 'Quick' | 'Blitz' | 'Power';

export interface GameConfig {
  mode: GameModeType;
  playerCount: number; // 2, 3, or 4
  piecesPerPlayer: number; // 4 in Classic, 2 in Quick
  needSixToLeaveBase: boolean;
  extraTurnOnSix: boolean;
  maxConsecutiveSixes: number; // usually 3 (3rd 6 cancels turn)
  captureEnabled: boolean;
  extraTurnOnCapture: boolean;
  exactRollToFinish: boolean;
  timerEnabled: boolean;
  turnTimeLimitSeconds: number;
  powersEnabled: boolean;
  animationSpeedMultiplier: number; // 1x, 1.5x, 2x
}

export function getDefaultGameConfig(mode: GameModeType = 'Classic', playerCount: number = 4): GameConfig {
  return {
    mode,
    playerCount,
    piecesPerPlayer: mode === 'Quick' ? 2 : 4,
    needSixToLeaveBase: true,
    extraTurnOnSix: true,
    maxConsecutiveSixes: 3,
    captureEnabled: true,
    extraTurnOnCapture: true,
    exactRollToFinish: true,
    timerEnabled: mode === 'Blitz',
    turnTimeLimitSeconds: mode === 'Blitz' ? 15 : 30,
    powersEnabled: mode === 'Power',
    animationSpeedMultiplier: 1,
  };
}
