import React from "react";
import { View, StyleSheet, LayoutChangeEvent, Platform } from "react-native";
import { useLinkBuilder } from "@react-navigation/native";
import {
  createBottomTabNavigator,
  BottomTabBarProps,
} from "@react-navigation/bottom-tabs";
import { RootTabParamList } from "../../types/navigation";
import { colorPalette, glass } from "../../config/themes";
import { TabBarButton } from "./TabBarButton";
import { useState, useEffect } from "react";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useTabBarState } from "../contexts/TabBarContext";
import { TabBarAccessory } from "./TabBarAccessory";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GlassSurface } from "./glass/GlassSurface";
import { useLanguage } from "../i18n";
import { isLiquidGlassAvailable } from "expo-glass-effect";

const Tab = createBottomTabNavigator<RootTabParamList>();

function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { buildHref } = useLinkBuilder();
  const insets = useSafeAreaInsets();
  const { accessory, isVisible, animatedPosition } = useTabBarState();

  const [dimensions, setDimensions] = useState({ height: 20, width: 100 });

  const buttonWidth = dimensions.width / state.routes.length;

  const onTabBarLayout = (e: LayoutChangeEvent) => {
    setDimensions({
      height: e.nativeEvent.layout.height,
      width: e.nativeEvent.layout.width,
    });
  };

  const tabPositionX = useSharedValue(0);

  useEffect(() => {
    tabPositionX.value = withTiming(buttonWidth * state.index - 2, {
      duration: 300,
    });
  }, [state.index, buttonWidth]);

  const animatedTabStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          translateX: tabPositionX.value,
        },
      ],
    };
  });

  const animatedTabBarStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          translateY: animatedPosition.value,
        },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.tabWrapper,
        { paddingBottom: insets.bottom || 10 },
        animatedTabBarStyle,
      ]}
    >
      {isVisible && accessory && (
        <TabBarAccessory key={accessory.owner} content={accessory.content} />
      )}

      <View pointerEvents="box-none" style={styles.tabBarRow}>
        <View style={styles.tabBarShadowContainer}>
          <View style={[styles.glassContainer, { gap: 8 }]}>
            <GlassSurface
              intensity={glass.blur.thick}
              tint="systemChromeMaterial"
              radius={glass.radii.pill}
              overlayColor={glass.overlay.light}
              style={styles.tabBar}
            >
              <View onLayout={onTabBarLayout} style={styles.tabBarInner}>
                <Animated.View
                  style={[
                    styles.currentTabIndicator,
                    { height: dimensions.height - 12, width: buttonWidth - 18 },
                    animatedTabStyle,
                  ]}
                />
                {state.routes.map((route, index) => {
                  const { options } = descriptors[route.key];
                  const label =
                    options.tabBarLabel !== undefined
                      ? options.tabBarLabel
                      : options.title !== undefined
                      ? options.title
                      : route.name;

                  const isFocused = state.index === index;

                  const onPress = () => {
                    const event = navigation.emit({
                      type: "tabPress",
                      target: route.key,
                      canPreventDefault: true,
                    });

                    if (!isFocused && !event.defaultPrevented) {
                      navigation.navigate(route.name, route.params);
                    }
                  };

                  const onLongPress = () => {
                    navigation.emit({
                      type: "tabLongPress",
                      target: route.key,
                    });
                  };

                  let labelString: string;
                  if (typeof label === "function") {
                    const labelResult = label({
                      focused: isFocused,
                      color: isFocused
                        ? colorPalette.neutral.white
                        : colorPalette.primary.main,
                      position: "below-icon",
                      children: route.name,
                    });
                    labelString =
                      typeof labelResult === "string"
                        ? labelResult
                        : route.name;
                  } else {
                    labelString =
                      typeof label === "string" ? label : route.name;
                  }

                  return (
                    <TabBarButton
                      key={route.name}
                      href={buildHref(route.name, route.params)}
                      accessibilityState={
                        isFocused ? { selected: true } : undefined
                      }
                      accessibilityLabel={options.tabBarAccessibilityLabel}
                      testID={options.tabBarButtonTestID}
                      onPress={onPress}
                      onLongPress={onLongPress}
                      isFocused={isFocused}
                      routeName={route.name}
                      color={
                        isFocused
                          ? colorPalette.neutral.white
                          : colorPalette.primary.main
                      }
                      label={labelString}
                    />
                  );
                })}
              </View>
            </GlassSurface>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

// Export TabBar for testing
export { TabBar };

export interface TabLayoutProps {
  homeStack: () => React.ReactElement;
  uploadStack: () => React.ReactElement;
  chartStack: () => React.ReactElement;
}

const CustomTabLayout: React.FC<TabLayoutProps> = ({
  homeStack,
  uploadStack,
  chartStack,
}) => {
  const { t } = useLanguage();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
      }}
      sceneContainerStyle={{ backgroundColor: "transparent" }}
      tabBar={(props) => <TabBar {...props} />}
    >
      <Tab.Screen
        name="Home"
        component={homeStack}
        options={{ title: t.tabs.home }}
      />
      <Tab.Screen
        name="Upload"
        component={uploadStack}
        options={{ title: t.tabs.upload }}
      />
      <Tab.Screen
        name="Charts"
        component={chartStack}
        options={{ title: t.tabs.charts }}
      />
    </Tab.Navigator>
  );
};

// La barre du système n'a son bandeau et son verre qu'à partir d'iOS 26.
const USE_SYSTEM_TAB_BAR = Platform.OS === "ios" && isLiquidGlassAvailable();

export const TabLayout: React.FC<TabLayoutProps> = USE_SYSTEM_TAB_BAR
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    (require("./SystemTabLayout") as typeof import("./SystemTabLayout"))
      .SystemTabLayout
  : CustomTabLayout;

const styles = StyleSheet.create({
  tabWrapper: {
    alignItems: "center",
    position: "absolute",
    bottom: Platform.OS === "android" ? 15 : 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 10,
    backgroundColor: "transparent",
  },
  tabBarRow: {
    alignSelf: "stretch",
    flexDirection: "row",
    justifyContent: "center",
    paddingHorizontal: 60,
  },
  tabBarShadowContainer: {
    flex: 1,
    maxWidth: 800,
    borderRadius: glass.radii.pill,
    // Android ne dessine l'ombre que sous un fond opaque.
    backgroundColor: Platform.select({
      android: colorPalette.neutral.white,
      default: "transparent",
    }),
    shadowColor: colorPalette.neutral.dark,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowRadius: 20,
    shadowOpacity: 0.2,
    elevation: 8,
  },
  glassContainer: {
    borderRadius: glass.radii.pill,
  },
  tabBar: {
    borderRadius: glass.radii.pill,
  },
  tabBarInner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
  },
  currentTabIndicator: {
    position: "absolute",
    backgroundColor: colorPalette.primary.main,
    borderRadius: 30,
    marginHorizontal: 12,
    shadowColor: colorPalette.neutral.dark,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
  },
});
