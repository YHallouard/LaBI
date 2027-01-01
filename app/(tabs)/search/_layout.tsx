import React from "react";
import { Stack } from "expo-router";
import { colors } from "../../../src/design-system/tokens";
import { hasSystemTabBar } from "../../../src/presentation/navigation/tabs";

/** iOS 26 range le champ de recherche de cet en-tête dans la barre d'onglets. */
export default function SearchLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: hasSystemTabBar,
        headerTransparent: true,
        contentStyle: { backgroundColor: colors.bg },
      }}
    />
  );
}
