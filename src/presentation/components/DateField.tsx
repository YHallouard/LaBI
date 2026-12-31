import React, { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { colors, spacing, typography } from "../../design-system";
import { useLanguage } from "../i18n";

interface Props {
  value: Date;
  onChange: (date: Date) => void;
  minimumDate: Date;
}

const isIos = Platform.OS === "ios";

/** Une date passée, choisie avec le sélecteur du système. */
export function DateField({ value, onChange, minimumDate }: Props) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <View>
      <Pressable
        onPress={() => setIsOpen((open) => !open)}
        accessibilityRole="button"
        style={styles.button}
      >
        <Ionicons name="calendar-outline" size={18} color={colors.primary} />
        <Text style={[typography.body, styles.text]}>
          {value.toLocaleDateString(t.locale, { dateStyle: "long" })}
        </Text>
        <Ionicons name="chevron-down" size={16} color={colors.textBody} />
      </Pressable>
      {isOpen && (
        <View>
          <DateTimePicker
            testID="dateTimePicker"
            value={value}
            mode="date"
            locale={t.locale}
            themeVariant="light"
            display={isIos ? "spinner" : "default"}
            minimumDate={minimumDate}
            maximumDate={new Date()}
            onChange={(event, date) => {
              if (!isIos) setIsOpen(false);
              if (event.type !== "dismissed" && date) onChange(date);
            }}
            style={isIos ? styles.picker : undefined}
          />
          {isIos && (
            <Pressable
              onPress={() => setIsOpen(false)}
              accessibilityRole="button"
              style={styles.done}
            >
              <Text style={[typography.body, styles.doneText]}>
                {t.common.done}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    minHeight: 48,
    paddingHorizontal: spacing[4],
  },
  text: { flex: 1, color: colors.textStrong },
  picker: { height: 180 },
  done: { alignItems: "center", padding: spacing[3] },
  doneText: { color: colors.primary, fontWeight: "600" },
});
