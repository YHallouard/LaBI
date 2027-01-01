import React from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../../design-system/tokens";
import { readableContent } from "./widths";

/** Centre une page de liste, de texte ou de formulaire sur un grand écran. */
export function ReadableScreen({ children }: { children: React.ReactNode }) {
  const { left, right } = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingLeft: left, paddingRight: right }]}>
      <View style={styles.page}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  page: { flex: 1, ...readableContent },
});
