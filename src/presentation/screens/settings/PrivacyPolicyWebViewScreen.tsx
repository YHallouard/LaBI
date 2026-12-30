import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, ActivityIndicator, View, Linking } from "react-native";
import { WebView } from "react-native-webview";
import { ScreenLayout } from "../../components/ScreenLayout";
import { StackNavigationProp } from "@react-navigation/stack";
import { HomeStackParamList } from "../../../types/navigation";
import {
  HeaderButtons,
  HeaderButton,
  Item,
} from "react-navigation-header-buttons";
import { Ionicons } from "@expo/vector-icons";
import { colorPalette } from "../../../config/themes";
import { useTabBarControls } from "../../contexts/TabBarContext";
import { useLanguage } from "../../i18n";

const PRIVACY_POLICY_URL =
  "https://yhallouard.github.io/LaBI/privacy-policy.html";

/* eslint-disable @typescript-eslint/no-explicit-any */
const IoniconsHeaderButton = (props: any) => (
  <HeaderButton
    IconComponent={Ionicons}
    iconSize={23}
    color={colorPalette.primary.main}
    {...props}
  />
);

type PrivacyPolicyWebViewScreenProps = {
  navigation: StackNavigationProp<HomeStackParamList, "PrivacyPolicyWebView">;
};

export const PrivacyPolicyWebViewScreen: React.FC<
  PrivacyPolicyWebViewScreenProps
> = ({ navigation }) => {
  const { t } = useLanguage();

  const [isLoading, setIsLoading] = useState(true);
  const webViewRef = useRef<WebView>(null);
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
        <HeaderButtons HeaderButtonComponent={IoniconsHeaderButton}>
          <Item
            title={t.privacy.openInBrowser}
            iconName="open-outline"
            onPress={() => {
              Linking.openURL(PRIVACY_POLICY_URL);
            }}
          />
        </HeaderButtons>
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
      <WebView
        ref={webViewRef}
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
  webview: {
    flex: 1,
  },
  loaderContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colorPalette.neutral.background,
    zIndex: 1,
  },
});
