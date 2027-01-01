import React, { useEffect, useState } from "react";
import { Keyboard, Pressable, StyleSheet, Text, View } from "react-native";
import { Tabs, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GlassSurface } from "../../design-system/components/GlassSurface";
import { colors, radii } from "../../design-system/tokens";
import { useLanguage } from "../i18n";
import { SIDE_BAR_WIDTH, useHasSideBar } from "./tabs";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

const PILL_TABS = [
  { name: "index", labelKey: "home", active: "home", inactive: "home-outline" },
  {
    name: "charts",
    labelKey: "charts",
    active: "bar-chart",
    inactive: "bar-chart-outline",
  },
] as const satisfies readonly {
  name: string;
  labelKey: string;
  active: IoniconName;
  inactive: IoniconName;
}[];

const GLASS_BORDER = "rgba(255,255,255,0.65)";

export interface PillTabBarProps {
  state: { index: number; routes: { key: string; name: string }[] };
  emitter: {
    emit: (event: {
      type: "tabPress";
      target: string;
      canPreventDefault: true;
    }) => { defaultPrevented: boolean };
  };
  navigateToTab: (routeKey: string) => void;
}

function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () =>
      setVisible(true)
    );
    const hide = Keyboard.addListener("keyboardDidHide", () =>
      setVisible(false)
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return visible;
}

/**
 * Android et iOS avant la version 26 : les mêmes accès que la barre d'Apple.
 * En bas sur un téléphone, à gauche dans une fenêtre large.
 */
export function PillTabBar({ state, emitter, navigateToTab }: PillTabBarProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const hasSideBar = useHasSideBar();
  const isKeyboardVisible = useKeyboardVisible();

  // À gauche, la barre ne gêne pas la saisie : la cacher décalerait la page.
  if (isKeyboardVisible && !hasSideBar) return null;

  const isFocused = (name: string) => state.routes[state.index].name === name;

  const open = (name: string) => {
    const route = state.routes.find((r) => r.name === name);
    if (!route) return;
    const event = emitter.emit({
      type: "tabPress",
      target: route.key,
      canPreventDefault: true,
    });
    if (!isFocused(name) && !event.defaultPrevented) navigateToTab(route.key);
  };

  return (
    <View
      style={
        hasSideBar
          ? [
              styles.sideBar,
              {
                width: SIDE_BAR_WIDTH + insets.left,
                paddingLeft: insets.left,
                paddingTop: insets.top,
                paddingBottom: insets.bottom,
              },
            ]
          : [styles.bar, { bottom: Math.max(insets.bottom + 6, 22) }]
      }
      pointerEvents="box-none"
    >
      <View style={styles.shadow}>
        <GlassSurface
          radius={radii.pill}
          borderColor={GLASS_BORDER}
          style={[styles.pill, hasSideBar && styles.column]}
        >
          {PILL_TABS.map(({ name, labelKey, active, inactive }) => {
            const focused = isFocused(name);
            const color = focused ? colors.primary : colors.textBody;
            return (
              <Pressable
                key={name}
                onPress={() => open(name)}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                style={[styles.tab, focused && styles.focused]}
              >
                <Ionicons
                  name={focused ? active : inactive}
                  size={22}
                  color={color}
                />
                <Text style={[styles.label, { color }]}>
                  {t.tabs[labelKey]}
                </Text>
              </Pressable>
            );
          })}
        </GlassSurface>
      </View>

      <View style={[styles.actions, hasSideBar && styles.column]}>
        <Pressable
          onPress={() => open("search")}
          accessibilityRole="tab"
          accessibilityLabel={t.tabs.search}
          accessibilityState={{ selected: isFocused("search") }}
          style={styles.shadow}
        >
          <GlassSurface
            radius={radii.pill}
            borderColor={GLASS_BORDER}
            style={styles.round}
          >
            <Ionicons
              name={isFocused("search") ? "search" : "search-outline"}
              size={24}
              color={isFocused("search") ? colors.primary : colors.textBody}
            />
          </GlassSurface>
        </Pressable>
        <Pressable
          onPress={() => router.push("/upload")}
          accessibilityRole="button"
          accessibilityLabel={t.tabs.upload}
          style={({ pressed }) => [
            styles.round,
            styles.fab,
            { opacity: pressed ? 0.82 : 1 },
          ]}
        >
          <Ionicons name="add" size={28} color={colors.textOnColor} />
        </Pressable>
      </View>
    </View>
  );
}

export function PillTabs() {
  const hasSideBar = useHasSideBar();

  return (
    <Tabs
      tabBar={(props) => <PillTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarPosition: hasSideBar ? "left" : "bottom",
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="charts" />
      <Tabs.Screen name="search" />
      {/* Ici, l'import s'ouvre par le bouton « + ». */}
      <Tabs.Screen name="import" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 18,
    right: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    zIndex: 100,
  },
  sideBar: {
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: colors.bg,
  },
  column: { flexDirection: "column" },
  shadow: {
    borderRadius: radii.pill,
    shadowColor: "#12263F",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.1,
    shadowRadius: 30,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    padding: 5,
  },
  tab: {
    width: 78,
    paddingTop: 7,
    paddingBottom: 6,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    gap: 1,
  },
  focused: {
    backgroundColor: colors.bgElevated,
    shadowColor: "#12263F",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  label: { fontSize: 11, fontWeight: "600" },
  actions: { flexDirection: "row", alignItems: "center", gap: 10 },
  round: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  fab: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
    elevation: 8,
  },
});
