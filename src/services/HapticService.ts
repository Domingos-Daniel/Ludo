import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StorageService } from './StorageService';

export class HapticService {
  private static instance: HapticService;

  public static getInstance(): HapticService {
    if (!HapticService.instance) {
      HapticService.instance = new HapticService();
    }
    return HapticService.instance;
  }

  private isEnabled(): boolean {
    return StorageService.getInstance().getSettings().hapticsEnabled;
  }

  public async light(): Promise<void> {
    if (!this.isEnabled()) return;
    try {
      await Haptics.impact({ style: ImpactStyle.Light });
    } catch {
      // Browser fallback
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(10);
      }
    }
  }

  public async medium(): Promise<void> {
    if (!this.isEnabled()) return;
    try {
      await Haptics.impact({ style: ImpactStyle.Medium });
    } catch {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(25);
      }
    }
  }

  public async heavy(): Promise<void> {
    if (!this.isEnabled()) return;
    try {
      await Haptics.impact({ style: ImpactStyle.Heavy });
    } catch {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(50);
      }
    }
  }

  public async success(): Promise<void> {
    if (!this.isEnabled()) return;
    try {
      await Haptics.notification({ type: NotificationType.Success });
    } catch {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([30, 40, 30]);
      }
    }
  }
}
