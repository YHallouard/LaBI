import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  colors,
  ListSection,
  ModalGrabber,
  ScreenHeader,
  spacing,
  typography,
} from "../../../design-system";
import {
  Language,
  LANGUAGE_NAMES,
  LanguagePreference,
  useLanguage,
} from "../../i18n";

export function LanguageSettingsScreen() {
  const { t, preference, setPreference } = useLanguage();
  const router = useRouter();
  const languages = Object.keys(LANGUAGE_NAMES) as Language[];
  const choices: { value: LanguagePreference; label: string }[] = [
    { value: "system", label: t.language.system },
    ...languages.map((value) => ({ value, label: LANGUAGE_NAMES[value] })),
  ];

  return (
    <View style={styles.root}>
      <ModalGrabber />
      <ScreenHeader title={t.settings.language} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <ListSection title={t.settings.language}>
          {choices.map(({ value, label }, index) => {
            const isSelected = value === preference;
            return (
              <Pressable
                key={value}
                testID={`language-${value}`}
                style={[styles.choice, index > 0 && styles.divider]}
                onPress={() => setPreference(value)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                <Text style={[typography.body, styles.label]}>{label}</Text>
                {isSelected && (
                  <Ionicons name="checkmark" size={22} color={colors.primary} />
                )}
              </Pressable>
            );
          })}
        </ListSection>
        <Text style={[typography.small, styles.description]}>
          {t.language.description}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { paddingTop: spacing[2] },
  choice: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 52,
    paddingHorizontal: spacing[4],
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  label: { color: colors.textStrong },
  description: { paddingHorizontal: spacing[5] },
});
