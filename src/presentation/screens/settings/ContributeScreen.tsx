import React, { useEffect, useState } from "react";
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { StoredReadingStats } from "../../../adapters/services/StoredReadingStats";
import {
  colors,
  elevation,
  ModalGrabber,
  PrimaryButton,
  radii,
  ScreenHeader,
  spacing,
  typography,
} from "../../../design-system";
import type { ReadingStat } from "../../../ports/services/ReadingStats";
import { useLanguage } from "../../i18n";
import {
  CONTACT_EMAIL,
  contributionMailto,
  describeStats,
} from "./contributionEmail";

const readingStats = new StoredReadingStats();

export function ContributeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [stats, setStats] = useState<ReadingStat[] | null>(null);

  const [enabled, setEnabled] = useState<boolean | null>(null);

  useEffect(() => {
    readingStats
      .isEnabled()
      .then(setEnabled)
      .catch((error) => console.error("Failed to load the setting", error));
    readingStats
      .list()
      .then(setStats)
      .catch((error) => {
        console.error("Failed to load reading stats", error);
        setStats([]);
      });
  }, []);

  const changeEnabled = async (next: boolean) => {
    setEnabled(next);
    try {
      await readingStats.setEnabled(next);
      if (!next) setStats([]);
    } catch (error) {
      console.error("Failed to save the setting", error);
      setEnabled(!next);
    }
  };

  const summary = stats?.length ? describeStats(stats, t.contribute) : null;

  const openDraft = (text: string) =>
    Linking.openURL(contributionMailto(text, t.contribute)).catch(() =>
      Alert.alert(
        t.contribute.noMailTitle,
        t.contribute.noMailText(CONTACT_EMAIL)
      )
    );

  return (
    <View style={styles.root}>
      <ModalGrabber />
      <ScreenHeader
        title={t.settings.contribute}
        subtitle={t.contribute.subtitle}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {t.contribute.sections.map((section) => (
          <View key={section.title} style={styles.card}>
            <Text style={[typography.small, styles.title]}>
              {section.title}
            </Text>
            <Text style={[typography.small, styles.text]}>{section.text}</Text>
          </View>
        ))}

        {enabled !== null ? (
          <View style={[styles.card, styles.switchRow]}>
            <View style={styles.switchText}>
              <Text style={[typography.small, styles.title]}>
                {t.contribute.keepStats}
              </Text>
              <Text style={[typography.small, styles.text]}>
                {t.contribute.keepStatsHint}
              </Text>
            </View>
            <Switch
              accessibilityLabel={t.contribute.keepStats}
              value={enabled}
              onValueChange={changeEnabled}
            />
          </View>
        ) : null}

        {summary ? (
          <>
            <View style={styles.card}>
              <Text style={[typography.small, styles.title]}>
                {t.contribute.preview}
              </Text>
              <Text selectable style={[typography.small, styles.text]}>
                {summary}
              </Text>
            </View>
            <PrimaryButton onPress={() => openDraft(summary)}>
              {t.contribute.openDraft}
            </PrimaryButton>
          </>
        ) : null}
        {enabled && stats?.length === 0 ? (
          <Text style={[typography.small, styles.empty]}>
            {t.contribute.empty}
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[2],
    gap: spacing[3],
  },
  card: {
    backgroundColor: colors.bgElevated,
    borderRadius: radii.lg,
    padding: spacing[4],
    ...elevation[1],
  },
  switchRow: { flexDirection: "row", alignItems: "center", gap: spacing[3] },
  switchText: { flex: 1 },
  title: { fontWeight: "700", color: colors.textStrong, marginBottom: 4 },
  text: { color: colors.textBody, lineHeight: 19 },
  empty: {
    color: colors.textMuted,
    textAlign: "center",
    paddingVertical: spacing[3],
  },
});
