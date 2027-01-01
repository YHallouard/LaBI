import React from "react";
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";
import { BlurView } from "expo-blur";
import { colors, glass, radii } from "../tokens";

interface Props {
  children?: React.ReactNode;
  /** Flou des iPhone sans Liquid Glass. */
  intensity?: number;
  style?: StyleProp<ViewStyle>;
  radius?: number;
  borderColor?: string;
  /** Voile posé sur le verre, pour la lisibilité du contenu. */
  overlayColor?: string;
  /** Le verre réagit au toucher (boutons). */
  interactive?: boolean;
}

/**
 * Liquid Glass sur iOS 26, flou avant, blanc opaque sur Android.
 *
 * Ne jamais la placer sous un parent d'opacité 0 : iOS n'y dessine pas le verre.
 */
export function GlassSurface({
  children,
  intensity = glass.blur.thick,
  style,
  radius = radii.xl,
  borderColor = colors.glassBorder,
  overlayColor,
  interactive = false,
}: Props) {
  const container: ViewStyle = {
    borderRadius: radius,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor,
  };
  const overlay = overlayColor ? (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: overlayColor }]}
    />
  ) : null;

  if (Platform.OS !== "ios") {
    return (
      <View
        style={[container, { backgroundColor: glass.overlay.android }, style]}
      >
        {children}
      </View>
    );
  }

  if (isLiquidGlassAvailable()) {
    return (
      <GlassView
        glassEffectStyle="regular"
        colorScheme="light"
        isInteractive={interactive}
        style={[container, style]}
      >
        {overlay}
        {children}
      </GlassView>
    );
  }

  return (
    <BlurView
      intensity={intensity}
      tint="systemUltraThinMaterialLight"
      style={[container, style]}
    >
      {overlay}
      {children}
    </BlurView>
  );
}
