import React from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  colors,
  spacing,
  radii,
  elevation,
  typography,
  ScreenHeader,
  ListRow,
  ListSection,
  ModalGrabber,
} from "../../../design-system";
import { useLanguage } from "../../i18n";

export function PrivacySecurityScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useLanguage();

  return (
    <View style={styles.root}>
      <ModalGrabber />
      <ScreenHeader
        title={t.settings.privacy}
        subtitle={t.privacy.subtitle}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {t.privacy.sections.map((s) => (
          <View key={s.title} style={styles.infoCard}>
            <Text
              style={[
                typography.small,
                {
                  fontWeight: "700",
                  color: colors.textStrong,
                  marginBottom: 4,
                },
              ]}
            >
              {s.title}
            </Text>
            <Text
              style={[
                typography.small,
                { color: colors.textBody, lineHeight: 19 },
              ]}
            >
              {s.text}
            </Text>
          </View>
        ))}

        <ListSection title={t.privacy.documents}>
          <ListRow
            icon="document-outline"
            title={t.privacy.policy}
            onPress={() => router.push("/settings/privacy-policy")}
            isLast
          />
        </ListSection>

        <Text
          style={[
            typography.caption,
            {
              color: colors.textMuted,
              textAlign: "center",
              paddingHorizontal: spacing[4],
            },
          ]}
        >
          {t.privacy.disclaimer}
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
    gap: spacing[3],
  },
  infoCard: {
    backgroundColor: colors.bgElevated,
    borderRadius: radii.lg,
    padding: spacing[4],
    ...elevation[1],
  },
});
