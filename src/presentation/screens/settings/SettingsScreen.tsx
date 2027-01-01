import React from "react";
import { View, ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  colors,
  spacing,
  ScreenHeader,
  ListSection,
  ListRow,
  HemeaWordmark,
  ModalGrabber,
} from "../../../design-system";
import { LANGUAGE_NAMES, useLanguage } from "../../i18n";

export function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, preference } = useLanguage();

  return (
    <View style={styles.root}>
      <ModalGrabber />
      <ScreenHeader title={t.settings.title} onBack={() => router.back()} />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <ListSection title={t.settings.account}>
          <ListRow
            icon="person-outline"
            title={t.settings.profile}
            onPress={() => router.push("/settings/profile")}
          />
          <ListRow
            icon="language-outline"
            title={t.settings.language}
            detail={
              preference === "system" ? undefined : LANGUAGE_NAMES[preference]
            }
            onPress={() => router.push("/settings/language")}
            isLast
          />
        </ListSection>

        <ListSection title={t.settings.data}>
          <ListRow
            icon="sync-outline"
            title={t.settings.sync}
            onPress={() => router.push("/settings/sync")}
          />
          <ListRow
            icon="server-outline"
            title={t.settings.database}
            onPress={() => router.push("/settings/database")}
            isLast
          />
        </ListSection>

        <ListSection title={t.settings.support}>
          <ListRow
            icon="shield-outline"
            title={t.settings.privacy}
            onPress={() => router.push("/settings/privacy")}
          />
          <ListRow
            icon="sparkles-outline"
            title={t.settings.contribute}
            onPress={() => router.push("/settings/contribute")}
          />
          <ListRow
            icon="help-circle-outline"
            title={t.settings.help}
            onPress={() => router.push("/settings/help")}
          />
          <ListRow
            icon="information-circle-outline"
            title={t.settings.about}
            onPress={() => router.push("/settings/about")}
            isLast
          />
        </ListSection>

        <View style={styles.footer}>
          <HemeaWordmark size={14} color={colors.textFaint} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { paddingTop: spacing[2] },
  footer: { alignItems: "center", paddingVertical: spacing[6] },
});
