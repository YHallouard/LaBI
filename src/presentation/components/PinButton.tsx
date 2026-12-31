import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../design-system/tokens";
import { useLanguage } from "../i18n";

interface Props {
  labKey: string;
  isPinned: boolean;
  onToggle: (labKey: string) => void;
}

export function PinButton({ labKey, isPinned, onToggle }: Props) {
  const { t } = useLanguage();
  const name = t.lab.name(labKey);
  const color = isPinned ? colors.primary : colors.textBody;

  return (
    <Pressable
      onPress={() => onToggle(labKey)}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={
        isPinned ? t.charts.unpinMarker(name) : t.charts.pinMarker(name)
      }
      style={[styles.button, isPinned && styles.pinned]}
    >
      <Ionicons
        name={isPinned ? "pin" : "pin-outline"}
        size={13}
        color={color}
      />
      <Text style={[styles.text, { color }]}>
        {isPinned ? t.charts.pinned : t.charts.pin}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    flexShrink: 0,
  },
  pinned: { backgroundColor: colors.bgBlue, borderColor: colors.bgBlue },
  text: { fontSize: 11, fontWeight: "600" },
});
