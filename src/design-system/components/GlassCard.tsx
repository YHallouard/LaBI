import React from "react";
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { colors, elevation, glass } from "../tokens";
import { GlassSurface } from "./GlassSurface";

interface Props {
  children: React.ReactNode;
  radius?: number;
  /** Style du contenu : marges internes, disposition. */
  style?: StyleProp<ViewStyle>;
}

/** La carte de toute l'app : même verre, même voile, même ombre. */
export function GlassCard({ children, radius = 18, style }: Props) {
  return (
    <View style={[styles.shadow, { borderRadius: radius }]}>
      <GlassSurface
        radius={radius}
        overlayColor={glass.overlay.light}
        style={style}
      >
        {children}
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    ...elevation[2],
    // Android ne dessine l'ombre que sous un fond opaque.
    ...(Platform.OS === "android" && { backgroundColor: colors.bgElevated }),
  },
});
