import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { type Href, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  colors,
  GlassCard,
  ModalGrabber,
  ScreenHeader,
  spacing,
  typography,
} from "../../../design-system";
import { useLanguage } from "../../i18n";
import { readableContent } from "../../layout/widths";
import { tabInsetAdjustment, useTabInsets } from "../../navigation/tabs";

function UploadChoices() {
  const { t } = useLanguage();
  const router = useRouter();
  const choices: {
    href: Href;
    icon: "scan" | "create-outline";
    isMain: boolean;
    title: string;
    text: string;
    tags: string[];
  }[] = [
    {
      href: "/upload/ai-import",
      icon: "scan",
      isMain: true,
      title: t.upload.aiTitle,
      text: t.upload.aiText,
      tags: t.upload.aiTags,
    },
    {
      href: "/upload/manual",
      icon: "create-outline",
      isMain: false,
      title: t.upload.manualTitle,
      text: t.upload.manualText,
      tags: t.upload.manualTags,
    },
  ];

  return (
    <View style={styles.choices}>
      {choices.map(({ href, icon, isMain, title, text, tags }) => (
        <Pressable
          key={title}
          onPress={() => router.push(href)}
          accessibilityRole="button"
        >
          <GlassCard style={styles.card}>
            <View style={[styles.icon, isMain && styles.mainIcon]}>
              <Ionicons
                name={icon}
                size={26}
                color={isMain ? colors.textOnColor : colors.primary}
              />
            </View>
            <View style={styles.cardText}>
              <Text style={[typography.lead, styles.cardTitle]}>{title}</Text>
              <Text style={typography.small}>{text}</Text>
              <View style={styles.tags}>
                {tags.map((tag) => (
                  <Text key={tag} style={styles.tag}>
                    {tag}
                  </Text>
                ))}
              </View>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.textBody}
            />
          </GlassCard>
        </Pressable>
      ))}
      <Text style={[typography.caption, styles.footer]}>{t.upload.footer}</Text>
    </View>
  );
}

/** Ouvert en fenêtre par le bouton « + ». */
export function UploadScreen() {
  const { t } = useLanguage();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <ModalGrabber />
      <ScreenHeader
        title={t.upload.title}
        subtitle={t.upload.choose}
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: bottom }}>
        <UploadChoices />
      </ScrollView>
    </View>
  );
}

/** Le même choix dans l'onglet « Importer » de la barre d'Apple. */
export function UploadTabScreen() {
  const { t } = useLanguage();
  const { top, bottom, left, right } = useTabInsets();

  return (
    <ScrollView
      style={[styles.root, { paddingLeft: left, paddingRight: right }]}
      contentInsetAdjustmentBehavior={tabInsetAdjustment}
      contentContainerStyle={[
        readableContent,
        { paddingTop: top, paddingBottom: bottom },
      ]}
    >
      <ScreenHeader title={t.upload.title} subtitle={t.upload.choose} />
      <UploadChoices />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  choices: { padding: spacing[4], gap: spacing[4] },
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing[5],
    gap: spacing[3],
  },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bgBlue,
  },
  mainIcon: { backgroundColor: colors.primary },
  cardText: { flex: 1, gap: 4 },
  cardTitle: { fontWeight: "700" },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6 },
  tag: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.primary,
    backgroundColor: colors.bgBlue,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 999,
    overflow: "hidden",
  },
  footer: { textAlign: "center", color: colors.textBody },
});
