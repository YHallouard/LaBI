import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Linking,
  TouchableOpacity,
} from "react-native";
import { ScreenLayout } from "../../components/ScreenLayout";
import { Ionicons } from "@expo/vector-icons";
import { colorPalette } from "../../../config/themes";
import { useLanguage } from "../../i18n";

export const HelpCenterScreen: React.FC = () => {
  const { t } = useLanguage();

  const handleEmailPress = () => {
    Linking.openURL("mailto:hemea@gmail.com");
  };

  return (
    <ScreenLayout>
      <View style={styles.container}>
        <Ionicons
          name="help-circle-outline"
          size={80}
          color={colorPalette.primary.main}
          style={styles.icon}
        />

        <Text style={styles.title}>{t.help.title}</Text>

        <Text style={styles.description}>{t.help.description}</Text>

        <TouchableOpacity
          style={styles.emailContainer}
          onPress={handleEmailPress}
        >
          <Ionicons
            name="mail-outline"
            size={24}
            color={colorPalette.primary.main}
            style={styles.emailIcon}
          />
          <Text style={styles.emailText}>contact.hemea@gmail.com</Text>
        </TouchableOpacity>

        <Text style={styles.responseText}>{t.help.answer}</Text>
      </View>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: colorPalette.neutral.main,
    marginBottom: 20,
    textAlign: "center",
  },
  description: {
    fontSize: 16,
    color: colorPalette.neutral.light,
    textAlign: "center",
    marginBottom: 30,
    lineHeight: 22,
  },
  emailContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colorPalette.neutral.background,
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  emailIcon: {
    marginRight: 10,
  },
  emailText: {
    fontSize: 18,
    color: colorPalette.primary.main,
    fontWeight: "500",
  },
  responseText: {
    fontSize: 14,
    color: colorPalette.neutral.light,
    textAlign: "center",
    marginBottom: 20,
  },
});
