import React from "react";
import { View, ScrollView, StyleSheet, Linking } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  colors,
  spacing,
  ScreenHeader,
  ListRow,
  ListSection,
  ModalGrabber,
} from "../../../design-system";
import { useLanguage } from "../../i18n";

export function HelpCenterScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useLanguage();

  return (
    <View style={styles.root}>
      <ModalGrabber />
      <ScreenHeader
        title={t.settings.help}
        subtitle={t.help.subtitle}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <ListSection title={t.help.importSection}>
          <ListRow
            icon="document-text-outline"
            title={t.help.formats}
            detail={t.help.formatsDetail}
            isLast
          />
        </ListSection>

        <ListSection title={t.help.contact}>
          <ListRow
            icon="mail-outline"
            title={t.help.email}
            detail="contact.hemea@gmail.com"
            onPress={() => Linking.openURL("mailto:contact.hemea@gmail.com")}
            isLast
          />
        </ListSection>

        <ListSection title={t.help.legal}>
          <ListRow
            icon="shield-outline"
            title={t.help.privacySecurity}
            onPress={() => router.push("/settings/privacy")}
          />
          <ListRow
            icon="document-outline"
            title={t.privacy.policy}
            onPress={() => router.push("/settings/privacy-policy")}
            isLast
          />
        </ListSection>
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
});
