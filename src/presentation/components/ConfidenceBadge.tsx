import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { ReadingConfidence } from "../../domain/entities/ReadingConfidence";
import { useLanguage } from "../i18n";

const CONFIDENCE_STYLES = {
  high: { icon: "checkmark-circle", color: "#1B7A43", background: "#E3F6EA" },
  medium: { icon: "alert-circle", color: "#8A5A00", background: "#FFF3CD" },
  low: { icon: "warning", color: "#B3261E", background: "#FDE7E8" },
} as const;

export function ConfidenceBadge({
  confidence,
}: {
  confidence: ReadingConfidence;
}) {
  const { t } = useLanguage();
  const { icon, color, background } = CONFIDENCE_STYLES[confidence];

  return (
    <View
      testID={`confidence-${confidence}`}
      style={[styles.badge, { backgroundColor: background }]}
    >
      <Ionicons name={icon} size={14} color={color} />
      <Text style={[styles.text, { color }]}>
        {t.analysis.confidence[confidence]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  text: { fontSize: 12, fontWeight: "600" },
});
