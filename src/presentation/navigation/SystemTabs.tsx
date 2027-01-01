import React from "react";
import { Platform } from "react-native";
import { NativeTabs } from "expo-router/native-tabs";
import { colors } from "../../design-system/tokens";
import { useLanguage } from "../i18n";

/**
 * La barre d'onglets d'Apple (iOS 26). Rien ne s'y ajoute selon l'onglet : elle
 * garde sa taille, et la loupe y ouvre le champ de recherche du système. Sur
 * iPad, elle se déplie en menu latéral.
 */
export function SystemTabs() {
  const { t } = useLanguage();

  return (
    <NativeTabs
      tintColor={colors.primary}
      minimizeBehavior="onScrollDown"
      sidebarAdaptable={Platform.OS === "ios" && Platform.isPad}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon
          sf={{ default: "house", selected: "house.fill" }}
        />
        <NativeTabs.Trigger.Label>{t.tabs.home}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="charts">
        <NativeTabs.Trigger.Icon
          sf={{ default: "chart.bar", selected: "chart.bar.fill" }}
        />
        <NativeTabs.Trigger.Label>{t.tabs.charts}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="import">
        <NativeTabs.Trigger.Icon
          sf={{ default: "plus.circle", selected: "plus.circle.fill" }}
        />
        <NativeTabs.Trigger.Label>{t.tabs.upload}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="search" role="search">
        <NativeTabs.Trigger.Label>{t.tabs.search}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
