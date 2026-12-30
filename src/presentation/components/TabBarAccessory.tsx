import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  ZoomIn,
  ZoomOut,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colorPalette, glass } from "../../config/themes";
import {
  TabBarAccessoryContent,
  TabBarAction,
  TabBarSegment,
} from "../contexts/TabBarContext";
import { GlassSurface } from "./glass/GlassSurface";

const HEIGHT = 52;
const GAP = 8;
const PADDING = 4;
const MAX_FONT_SCALE = 1.4;

const TABS_HEIGHT = 85;
const ANDROID_OFFSET = 15;

/** Place à réserver en bas d'un écran qui affiche un bandeau. */
export const useAccessoryBottomInset = (): number => {
  const { bottom } = useSafeAreaInsets();
  return (
    TABS_HEIGHT +
    (bottom || 10) +
    (Platform.OS === "android" ? ANDROID_OFFSET : 0) +
    HEIGHT +
    GAP
  );
};

const ACTION_COLORS = {
  default: colorPalette.primary.main,
  primary: colorPalette.neutral.white,
  destructive: colorPalette.feedback.error,
};

const RIPPLE = { color: "rgba(0, 0, 0, 0.12)" };

const ActionButton: React.FC<{ action: TabBarAction; iconOnly: boolean }> = ({
  action,
  iconOnly,
}) => {
  const { label, icon, role = "default", onPress, loading, disabled } = action;
  const color = ACTION_COLORS[role];
  const inactive = Boolean(disabled || loading);

  return (
    <View style={styles.itemClip}>
      <Pressable
        testID={`tab-bar-action-${action.key}`}
        onPress={onPress}
        disabled={inactive}
        android_ripple={RIPPLE}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: inactive, busy: Boolean(loading) }}
        style={({ pressed }) => [
          styles.item,
          role === "primary" && styles.primary,
          pressed && styles.pressed,
          inactive && styles.inactive,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={color} />
        ) : (
          <Ionicons name={icon} size={20} color={color} />
        )}
        {!iconOnly && (
          <Text
            style={[styles.label, { color }]}
            numberOfLines={1}
            maxFontSizeMultiplier={MAX_FONT_SCALE}
          >
            {label}
          </Text>
        )}
      </Pressable>
    </View>
  );
};

const Segments: React.FC<{ segments: TabBarSegment[] }> = ({ segments }) => {
  const [width, setWidth] = useState(0);
  const indicatorX = useSharedValue(0);
  const isPlaced = useRef(false);
  const segmentWidth = segments.length > 0 ? width / segments.length : 0;
  const selectedIndex = segments.findIndex((segment) => segment.selected);

  useEffect(() => {
    if (segmentWidth === 0) return;
    const target = Math.max(selectedIndex, 0) * segmentWidth;
    // À l'ouverture, la pastille est déjà à sa place : elle ne glisse qu'ensuite.
    indicatorX.value = isPlaced.current
      ? withTiming(target, { duration: 250 })
      : target;
    isPlaced.current = true;
  }, [selectedIndex, segmentWidth, indicatorX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
  }));

  return (
    <View
      style={styles.segments}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
    >
      {segmentWidth > 0 && selectedIndex >= 0 && (
        <Animated.View
          style={[styles.indicator, { width: segmentWidth }, indicatorStyle]}
        />
      )}
      {segments.map((segment) => (
        <View key={segment.key} style={styles.itemClip}>
          <Pressable
            testID={`tab-bar-segment-${segment.key}`}
            onPress={segment.onPress}
            android_ripple={RIPPLE}
            accessibilityRole="button"
            accessibilityLabel={segment.accessibilityLabel ?? segment.label}
            accessibilityState={{ selected: segment.selected }}
            style={({ pressed }) => [styles.item, pressed && styles.pressed]}
          >
            <Text
              style={[styles.label, segment.selected && styles.labelSelected]}
              numberOfLines={1}
              maxFontSizeMultiplier={MAX_FONT_SCALE}
            >
              {segment.label}
            </Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
};

/** Les commandes du bandeau, sans leur support : la barre système a le sien. */
export const AccessoryControls: React.FC<{
  content: TabBarAccessoryContent;
  iconsOnly?: boolean;
}> = ({ content, iconsOnly = false }) =>
  content.kind === "actions" ? (
    <>
      {content.actions.map((action) => (
        <ActionButton key={action.key} action={action} iconOnly={iconsOnly} />
      ))}
    </>
  ) : (
    <Segments segments={content.segments} />
  );

export const TabBarAccessory: React.FC<{ content: TabBarAccessoryContent }> = ({
  content,
}) => (
  <Animated.View
    testID="tab-bar-accessory"
    // Pas de fondu : iOS n'affiche pas le verre sous un parent d'opacité 0.
    entering={ZoomIn.duration(250)}
    exiting={ZoomOut.duration(200)}
    style={styles.container}
  >
    <GlassSurface
      intensity={glass.blur.thick}
      tint="systemChromeMaterial"
      radius={glass.radii.pill}
      overlayColor={glass.overlay.light}
      style={styles.surface}
    >
      <AccessoryControls content={content} />
    </GlassSurface>
  </Animated.View>
);

const styles = StyleSheet.create({
  container: {
    width: "100%",
    maxWidth: 420,
    height: HEIGHT,
    marginBottom: GAP,
    borderRadius: glass.radii.pill,
    // Android ne dessine l'ombre que sous un fond opaque.
    backgroundColor: Platform.select({
      android: colorPalette.neutral.white,
      default: "transparent",
    }),
    shadowColor: colorPalette.neutral.dark,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 20,
    shadowOpacity: 0.2,
    elevation: 8,
  },
  surface: {
    flex: 1,
    flexDirection: "row",
    padding: PADDING,
    gap: PADDING,
  },
  segments: {
    flex: 1,
    flexDirection: "row",
  },
  indicator: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colorPalette.primary.main,
    borderRadius: glass.radii.pill,
  },
  // L'ondulation d'Android ne suit l'arrondi que si le parent la découpe.
  itemClip: {
    flex: 1,
    borderRadius: glass.radii.pill,
    overflow: "hidden",
  },
  item: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 8,
    borderRadius: glass.radii.pill,
  },
  primary: {
    backgroundColor: colorPalette.primary.main,
  },
  pressed: {
    opacity: 0.7,
  },
  inactive: {
    opacity: 0.5,
  },
  label: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: "600",
    color: colorPalette.primary.main,
  },
  labelSelected: {
    color: colorPalette.neutral.white,
  },
});
