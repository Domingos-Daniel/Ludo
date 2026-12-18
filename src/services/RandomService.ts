export class RandomService {
  private static instance: RandomService;
  private forcedRolls: number[] = [];

  private constructor() {}

  public static getInstance(): RandomService {
    if (!RandomService.instance) {
      RandomService.instance = new RandomService();
    }
    return RandomService.instance;
  }

  /**
   * For testing & dev debug: force the next dice rolls
   */
  public forceNextRoll(...values: number[]): void {
    this.forcedRolls.push(...values);
  }

  public clearForcedRolls(): void {
    this.forcedRolls = [];
  }

  /**
   * Roll a d6 die (1 to 6)
   */
  public rollDie(): number {
    if (this.forcedRolls.length > 0) {
      const forced = this.forcedRolls.shift()!;
      return Math.max(1, Math.min(6, Math.floor(forced)));
    }
    return Math.floor(Math.random() * 6) + 1;
  }

  /**
   * Return integer between min and max (inclusive)
   */
  public range(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /**
   * Return random element from array
   */
  public pick<T>(items: T[]): T {
    return items[Math.floor(Math.random() * items.length)];
  }
}
