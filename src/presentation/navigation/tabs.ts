import { Platform, useWindowDimensions } from "react-native";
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

/** Largeur de notre barre quand elle passe à gauche, hors encoche. */
export const SIDE_BAR_WIDTH = 96;
const SIDE_BAR_MIN_WINDOW = 600;
const TWO_COLUMNS_MIN_WIDTH = 680;

/**
 * Notre barre passe à gauche dans une fenêtre large. C'est la fenêtre qui
 * compte, pas l'appareil : rotation et écran partagé sont donc suivis.
 */
export function useHasSideBar(): boolean {
  const { width } = useWindowDimensions();
  return !hasSystemTabBar && width >= SIDE_BAR_MIN_WINDOW;
}

/**
 * Marges du contenu défilant d'un onglet, en plus de `tabInsetAdjustment`.
 * À gauche, notre barre latérale prend déjà l'encoche à sa charge.
 */
export function useTabInsets() {
  const { top, bottom, left, right } = useSafeAreaInsets();
  const hasSideBar = useHasSideBar();
  if (hasSystemTabBar) return { top: 0, bottom: spacing[6], left, right };
  return hasSideBar
    ? { top, bottom: bottom + spacing[6], left: 0, right }
    : { top, bottom: bottom + 120, left, right };
}

/** Nombre de cartes côte à côte dans un onglet. */
export function useTabColumns(): 1 | 2 {
  const { width } = useWindowDimensions();
  const safeArea = useSafeAreaInsets();
  const sideBar = useHasSideBar() ? SIDE_BAR_WIDTH : 0;
  const available = width - safeArea.left - safeArea.right - sideBar;
  return available >= TWO_COLUMNS_MIN_WIDTH ? 2 : 1;
}
