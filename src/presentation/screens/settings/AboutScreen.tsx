import React from "react";
import { View, Text, ScrollView, StyleSheet, Linking } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import {
  APP_VERSION,
  EXPO_SDK_LABEL,
  REACT_NATIVE_LABEL,
} from "../../../utils/appConstants";
import {
  colors,
  spacing,
  radii,
  elevation,
  typography,
  ScreenHeader,
  ListRow,
  ListSection,
  HemeaWordmark,
  ModalGrabber,
} from "../../../design-system";
import { useLanguage } from "../../i18n";

export function AboutScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();

  return (
    <View style={styles.root}>
      <ModalGrabber />
      <ScreenHeader
        title={t.settings.about}
        subtitle="Héméa"
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Logo + version */}
        <View style={styles.logoSection}>
          <HemeaWordmark size={28} />
          <Text
            style={[
              typography.caption,
              { color: colors.textMuted, marginTop: spacing[2] },
            ]}
          >
            {t.about.version(APP_VERSION)}
          </Text>
          <Text
            style={[
              typography.caption,
              { color: colors.textMuted, marginTop: 4 },
            ]}
          >
            {t.about.storage}
          </Text>
        </View>

        {/* App description */}
        <View style={styles.descCard}>
          <Text
            style={[
              typography.small,
              { color: colors.textBody, lineHeight: 20, textAlign: "center" },
            ]}
          >
            {t.about.description}
          </Text>
        </View>

        {/* Links */}
        <ListSection title={t.about.creator}>
          <ListRow
            icon="person-outline"
            title="Yann Hallouard"
            detail="LinkedIn"
            onPress={() =>
              Linking.openURL("https://www.linkedin.com/in/yann-hallouard/")
            }
            isLast
          />
        </ListSection>

        <ListSection title={t.about.technical}>
          <ListRow
            icon="code-slash-outline"
            title={EXPO_SDK_LABEL}
            detail={REACT_NATIVE_LABEL}
          />
          <ListRow
            icon="server-outline"
            title="SQLite"
            detail={t.about.encrypted}
          />
          <ListRow
            icon="scan-outline"
            title={t.about.reading}
            detail={t.about.onDevice}
            isLast
          />
        </ListSection>

        {/* Footer */}
        <Text
          style={[
            typography.caption,
            {
              color: colors.textFaint,
              textAlign: "center",
              paddingHorizontal: spacing[4],
            },
          ]}
        >
          {`© 2024-2026 Yann Hallouard · ${t.about.footer}`}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[2],
    gap: spacing[4],
  },
  logoSection: {
    alignItems: "center",
    paddingVertical: spacing[6],
    gap: 0,
  },
  descCard: {
    backgroundColor: colors.bgElevated,
    borderRadius: radii.xl,
    padding: spacing[4],
    ...elevation[1],
  },
});
