import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colorPalette } from "../../../config/themes";
import { ScreenLayout } from "../../components/ScreenLayout";
import {
  Language,
  LANGUAGE_NAMES,
  LanguagePreference,
  useLanguage,
} from "../../i18n";

export const LanguageSettingsScreen: React.FC = () => {
  const { t, preference, setPreference } = useLanguage();

  const languages = Object.keys(LANGUAGE_NAMES) as Language[];
  const choices: { value: LanguagePreference; label: string }[] = [
    { value: "system", label: t.language.system },
    ...languages.map((value) => ({ value, label: LANGUAGE_NAMES[value] })),
  ];

  return (
    <ScreenLayout scrollable={true}>
      <View style={styles.container}>
        <View style={styles.choices}>
          {choices.map(({ value, label }, index) => {
            const isSelected = value === preference;
            return (
              <TouchableOpacity
                key={value}
                testID={`language-${value}`}
                style={[styles.choice, index > 0 && styles.divider]}
                onPress={() => setPreference(value)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                <Text style={styles.label}>{label}</Text>
                {isSelected && (
                  <Ionicons
                    name="checkmark"
                    size={22}
                    color={colorPalette.primary.main}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
        <Text style={styles.description}>{t.language.description}</Text>
      </View>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  choices: {
    backgroundColor: colorPalette.neutral.white,
    borderRadius: 12,
    overflow: "hidden",
  },
  choice: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 52,
    paddingHorizontal: 16,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colorPalette.neutral.light,
  },
  label: {
    fontSize: 16,
    color: colorPalette.neutral.main,
  },
  description: {
    fontSize: 13,
    color: colorPalette.neutral.main,
    marginTop: 12,
    paddingHorizontal: 4,
  },
});
