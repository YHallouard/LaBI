import React from "react";
import { StyleSheet, View } from "react-native";
import { createNativeBottomTabNavigator } from "@react-navigation/bottom-tabs/unstable";
import { RootTabParamList } from "../../types/navigation";
import { colorPalette } from "../../config/themes";
import { useTabBarState } from "../contexts/TabBarContext";
import { useLanguage } from "../i18n";
import { AccessoryControls } from "./TabBarAccessory";
import type { TabLayoutProps } from "./TabBar";

const Tab = createNativeBottomTabNavigator<RootTabParamList>();

/**
 * La barre d'onglets d'iOS 26 : elle se réduit au défilement et place le
 * bandeau de l'écran elle-même. L'API est instable chez React Navigation : ne
 * l'utiliser que dans ce fichier.
 */
export const SystemTabLayout: React.FC<TabLayoutProps> = ({
  homeStack,
  uploadStack,
  chartStack,
}) => {
  const { t } = useLanguage();
  const { accessory, isVisible } = useTabBarState();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        lazy: true,
        tabBarActiveTintColor: colorPalette.primary.main,
        tabBarMinimizeBehavior: "onScrollDown",
        tabBarStyle: isVisible ? undefined : { display: "none" },
        // Les écrans réservent déjà la place de la barre.
        overrideScrollViewContentInsetAdjustmentBehavior: false,
        // iOS dessine ce contenu deux fois (barre normale et réduite) : il ne
        // doit garder aucun état.
        bottomAccessory:
          accessory && isVisible
            ? ({ placement }) => (
                <View style={styles.accessory}>
                  <AccessoryControls
                    content={accessory.content}
                    iconsOnly={placement === "inline"}
                  />
                </View>
              )
            : undefined,
      }}
    >
      <Tab.Screen
        name="Home"
        component={homeStack}
        options={{
          title: t.tabs.home,
          tabBarIcon: { type: "sfSymbol", name: "house" },
        }}
      />
      <Tab.Screen
        name="Upload"
        component={uploadStack}
        options={{
          title: t.tabs.upload,
          tabBarIcon: { type: "sfSymbol", name: "plus.circle" },
        }}
      />
      <Tab.Screen
        name="Charts"
        component={chartStack}
        options={{
          title: t.tabs.charts,
          tabBarIcon: { type: "sfSymbol", name: "chart.bar" },
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  accessory: {
    flex: 1,
    flexDirection: "row",
    gap: 4,
    padding: 4,
  },
});
