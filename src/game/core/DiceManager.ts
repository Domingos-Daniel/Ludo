import { RandomService } from '../../services/RandomService';

export class DiceManager {
  private randomService: RandomService;
  private currentRoll: number = 1;
  private isRolling: boolean = false;

  constructor(randomService: RandomService = RandomService.getInstance()) {
    this.randomService = randomService;
  }

  public roll(): number {
    this.isRolling = true;
    this.currentRoll = this.randomService.rollDie();
    this.isRolling = false;
    return this.currentRoll;
  }

  public getCurrentRoll(): number {
    return this.currentRoll;
  }

  public getIsRolling(): boolean {
    return this.isRolling;
  }
}
