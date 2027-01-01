import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  ReadingStat,
  ReadingStats,
} from "../../ports/services/ReadingStats";

const STORAGE_KEY = "hemea_reading_stats";
const DISABLED_KEY = "hemea_reading_stats_disabled";
export const MAX_STATS = 10;

/**
 * Les dernières lectures, sur l'appareil uniquement. Désactivée, la mesure
 * n'enregistre plus rien et ce qui était gardé est effacé.
 */
export class StoredReadingStats implements ReadingStats {
  // Une écriture à la fois, même entre la lecture en cours et l'écran de
  // réglage : rien ne doit réapparaître après une désactivation.
  private static pending: Promise<void> = Promise.resolve();

  private enqueue(write: () => Promise<void>): Promise<void> {
    const done = StoredReadingStats.pending.then(write);
    StoredReadingStats.pending = done.catch(() => undefined);
    return done;
  }

  async isEnabled(): Promise<boolean> {
    return (await AsyncStorage.getItem(DISABLED_KEY)) === null;
  }

  setEnabled(enabled: boolean): Promise<void> {
    return this.enqueue(async () => {
      if (enabled) {
        await AsyncStorage.removeItem(DISABLED_KEY);
      } else {
        await AsyncStorage.setItem(DISABLED_KEY, "1");
        await AsyncStorage.removeItem(STORAGE_KEY);
      }
    });
  }

  save(stat: ReadingStat): Promise<void> {
    return this.enqueue(async () => {
      if (!(await this.isEnabled())) return;
      const others = (await this.list()).filter(
        (other) => other.startedAt !== stat.startedAt
      );
      const stats = [stat, ...others]
        .sort((a, b) => b.startedAt - a.startedAt)
        .slice(0, MAX_STATS);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
    });
  }

  async list(): Promise<ReadingStat[]> {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    try {
      const stats: unknown = JSON.parse(stored);
      return Array.isArray(stats) ? stats : [];
    } catch {
      return [];
    }
  }
}
