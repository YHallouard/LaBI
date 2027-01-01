import type { ViewStyle } from "react-native";

const centered = (maxWidth: number): ViewStyle => ({
  width: "100%",
  maxWidth,
  alignSelf: "center",
});

/** Cartes et graphiques, sur deux colonnes dans une fenêtre large. */
export const wideContent = centered(1100);

/** Listes, textes et formulaires : au-delà, les lignes deviennent trop longues. */
export const readableContent = centered(700);
