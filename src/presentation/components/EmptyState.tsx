import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, spacing, typography } from "../../design-system";

interface Props {
  title?: string;
  hint: string;
  children?: React.ReactNode;
}

export function EmptyState({ title, hint, children }: Props) {
  return (
    <View style={styles.box}>
      {title && <Text style={[typography.lead, styles.text]}>{title}</Text>}
      <Text style={[typography.small, styles.text]}>{hint}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    marginHorizontal: spacing[4],
    marginTop: spacing[3],
    padding: spacing[6],
    gap: spacing[2],
    alignItems: "center",
    backgroundColor: colors.bgElevated,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.border,
  },
  text: { textAlign: "center" },
});
