import { Platform } from "react-native";
import { isLiquidGlassAvailable } from "expo-glass-effect";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { spacing } from "../../design-system/tokens";

/** La barre d'onglets d'Apple sur iOS 26 ; notre pilule partout ailleurs. */
export const hasSystemTabBar =
  Platform.OS === "ios" && isLiquidGlassAvailable();

/**
 * Marges du contenu défilant d'un onglet. Avec la barre d'Apple, iOS ajoute
 * lui-même l'encoche et la barre, à condition que la zone défilante soit le
 * premier élément de l'écran.
 */
export function useTabInsets(): { top: number; bottom: number } {
  const { top, bottom } = useSafeAreaInsets();
  return hasSystemTabBar
    ? { top: 0, bottom: spacing[6] }
    : { top, bottom: bottom + 120 };
}
