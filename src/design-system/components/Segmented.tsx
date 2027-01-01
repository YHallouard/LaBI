import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "../tokens";

interface Props<K extends string> {
  options: readonly { key: K; label: string }[];
  value: K;
  onChange: (key: K) => void;
  accessibilityLabel: string;
}

export function Segmented<K extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: Props<K>) {
  return (
    <View
      style={styles.track}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
    >
      {options.map(({ key, label }) => {
        const isActive = key === value;
        return (
          <Pressable
            key={key}
            onPress={() => onChange(key)}
            accessibilityRole="radio"
            accessibilityState={{ checked: isActive }}
            style={[styles.segment, isActive && styles.active]}
          >
            <Text
              style={[styles.text, isActive && styles.activeText]}
              numberOfLines={1}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    backgroundColor: "#E9ECEF",
    borderRadius: 10,
    padding: 3,
  },
  segment: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 9,
    borderRadius: 8,
  },
  active: {
    backgroundColor: colors.bgElevated,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  text: { fontSize: 13, fontWeight: "600", color: colors.textBody },
  activeText: { color: colors.textStrong },
});
