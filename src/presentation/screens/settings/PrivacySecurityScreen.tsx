import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { ScreenLayout } from "../../components/ScreenLayout";
import { Ionicons } from "@expo/vector-icons";
import { StackNavigationProp } from "@react-navigation/stack";
import { HomeStackParamList } from "../../../types/navigation";
import { colorPalette, generateAlpha } from "../../../config/themes";

type PrivacySecurityScreenProps = {
  navigation: StackNavigationProp<HomeStackParamList, "PrivacySecurityScreen">;
};

export const PrivacySecurityScreen: React.FC<PrivacySecurityScreenProps> = ({
  navigation,
}) => {
  const openPrivacyPolicy = () => {
    navigation.navigate("PrivacyPolicyWebView");
  };

  return (
    <ScreenLayout scrollable={true}>
      <View style={styles.container}>
        <Ionicons
          name="shield-outline"
          size={80}
          color={colorPalette.primary.main}
          style={styles.icon}
        />

        <Text style={styles.title}>Privacy & Security</Text>

        <View style={styles.policySection}>
          <Ionicons
            name="phone-portrait-outline"
            size={24}
            color={colorPalette.primary.main}
            style={styles.sectionIcon}
          />
          <Text style={styles.sectionTitle}>Local Storage Only</Text>
          <Text style={styles.sectionText}>
            All your analyses and personal data are stored exclusively on your
            device. We do not upload or store any of your health data in the
            cloud.
          </Text>
        </View>

        <View style={styles.policySection}>
          <Ionicons
            name="document-text-outline"
            size={24}
            color={colorPalette.primary.main}
            style={styles.sectionIcon}
          />
          <Text style={styles.sectionTitle}>Document Reading</Text>
          <Text style={styles.sectionText}>
            Your PDFs and photos are read on your device and are never sent
            anywhere. The model that reads them ships inside the app.
          </Text>
        </View>

        <View style={styles.summaryContainer}>
          <Text style={styles.summaryText}>
            Your privacy is our priority. The application is designed to keep
            your health data private and secure.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.privacyButton}
          onPress={openPrivacyPolicy}
        >
          <Ionicons
            name="document-text"
            size={20}
            color={colorPalette.neutral.white}
            style={styles.buttonIcon}
          />
          <Text style={styles.buttonText}>View Privacy Policy</Text>
        </TouchableOpacity>
      </View>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    alignItems: "center",
  },
  icon: {
    marginBottom: 20,
    marginTop: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: colorPalette.neutral.main,
    marginBottom: 30,
    textAlign: "center",
  },
  policySection: {
    width: "100%",
    backgroundColor: colorPalette.neutral.background,
    borderRadius: 8,
    padding: 20,
    marginBottom: 20,
    alignItems: "center",
  },
  sectionIcon: {
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: colorPalette.neutral.main,
    marginBottom: 10,
    textAlign: "center",
  },
  sectionText: {
    fontSize: 16,
    color: colorPalette.neutral.light,
    textAlign: "center",
    lineHeight: 22,
  },
  summaryContainer: {
    backgroundColor: generateAlpha(colorPalette.primary.main, 0.1),
    padding: 15,
    borderRadius: 8,
    marginVertical: 20,
  },
  summaryText: {
    fontSize: 16,
    color: colorPalette.primary.main,
    textAlign: "center",
    lineHeight: 22,
    fontWeight: "500",
  },
  privacyButton: {
    backgroundColor: colorPalette.primary.main,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginVertical: 15,
    width: "100%",
  },
  buttonText: {
    color: colorPalette.neutral.white,
    fontSize: 16,
    fontWeight: "600",
  },
  buttonIcon: {
    marginRight: 8,
  },
});
