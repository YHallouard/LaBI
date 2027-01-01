import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Link } from "expo-router";
import { colors, spacing, typography } from "../src/design-system";
import { useLanguage } from "../src/presentation/i18n";

export default function NotFoundScreen() {
  const { t } = useLanguage();

  return (
    <View style={styles.root}>
      <Text style={typography.h2}>{t.common.pageNotFound}</Text>
      <Link href="/">
        <Text style={[typography.body, { color: colors.primary }]}>
          {t.common.backHome}
        </Text>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
    gap: spacing[4],
  },
});
