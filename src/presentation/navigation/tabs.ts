import { Platform } from "react-native";
import { isLiquidGlassAvailable } from "expo-glass-effect";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { spacing } from "../../design-system/tokens";

/** La barre d'onglets d'Apple sur iOS 26 ; notre pilule partout ailleurs. */
export const hasSystemTabBar =
  Platform.OS === "ios" && isLiquidGlassAvailable();

/**
 * À donner à la zone défilante de chaque onglet. Avec la barre d'Apple, iOS y
 * ajoute l'encoche et la barre. Il faut le demander : la barre ne le fait
 * d'elle-même qu'au montage de l'onglet, avant que la page ne soit affichée.
 */
export const tabInsetAdjustment = hasSystemTabBar ? "automatic" : undefined;

/** Marges du contenu défilant d'un onglet, en plus de `tabInsetAdjustment`. */
export function useTabInsets(): { top: number; bottom: number } {
  const { top, bottom } = useSafeAreaInsets();
  return hasSystemTabBar
    ? { top: 0, bottom: spacing[6] }
    : { top, bottom: bottom + 120 };
}
