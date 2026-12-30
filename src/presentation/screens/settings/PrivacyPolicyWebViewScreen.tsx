import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import { ScreenLayout } from "../../components/ScreenLayout";
import { StackNavigationProp } from "@react-navigation/stack";
import { HomeStackParamList } from "../../../types/navigation";
import { Ionicons } from "@expo/vector-icons";
import { colorPalette } from "../../../config/themes";
import { useTabBarControls } from "../../contexts/TabBarContext";
import { useLanguage } from "../../i18n";

const PRIVACY_POLICY_URL =
  "https://yhallouard.github.io/LaBI/privacy-policy.html";

type PrivacyPolicyWebViewScreenProps = {
  navigation: StackNavigationProp<HomeStackParamList, "PrivacyPolicyWebView">;
};

export const PrivacyPolicyWebViewScreen: React.FC<
  PrivacyPolicyWebViewScreenProps
> = ({ navigation }) => {
  const { t } = useLanguage();

  const [isLoading, setIsLoading] = useState(true);
  const { hideTabBar, showTabBar } = useTabBarControls();

  useEffect(() => {
    hideTabBar();
    return () => {
      showTabBar();
    };
  }, [hideTabBar, showTabBar]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}
          accessibilityRole="button"
          accessibilityLabel={t.privacy.openInBrowser}
        >
          <Ionicons
            name="open-outline"
            size={23}
            color={colorPalette.primary.main}
          />
        </TouchableOpacity>
      ),
    });
  }, [navigation, t]);

  return (
    <ScreenLayout>
      {isLoading && (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={colorPalette.primary.main} />
        </View>
      )}
      <WebView<object>
        source={{ uri: PRIVACY_POLICY_URL }}
        style={styles.webview}
        automaticallyAdjustContentInsets={false}
        onLoadStart={() => setIsLoading(true)}
        onLoadEnd={() => setIsLoading(false)}
      />
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  headerButton: {
    padding: 10,
    marginRight: 6,
  },
  webview: {
    flex: 1,
  },
  loaderContainer: {
    ...StyleSheet.absoluteFill,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colorPalette.neutral.background,
    zIndex: 1,
  },
});
