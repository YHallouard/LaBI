import "../src/infrastructure/polyfills";
import React from "react";
import { ActivityIndicator, StatusBar, StyleSheet, View } from "react-native";
import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { BottomSheetModalProvider } from "@expo/ui/community/bottom-sheet";
import {
  UseCasesProvider,
  useUseCases,
} from "../src/presentation/contexts/UseCasesContext";
import { useProfileGuard } from "../src/presentation/hooks/useProfileGuard";
import { LanguageProvider, useLanguage } from "../src/presentation/i18n";
import { Banner } from "../src/design-system/components/Banner";
import { colors, spacing } from "../src/design-system/tokens";

function NavigationGate() {
  const { t } = useLanguage();
  const { hasFailed } = useUseCases();
  const { checking } = useProfileGuard();

  if (hasFailed) {
    return (
      <View style={styles.center}>
        <Banner kind="error">{t.common.initFailed}</Banner>
      </View>
    );
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="analyses" />
        <Stack.Screen name="upload" options={{ presentation: "modal" }} />
        <Stack.Screen name="settings" options={{ presentation: "modal" }} />
        <Stack.Screen
          name="onboarding"
          options={{ presentation: "fullScreenModal", gestureEnabled: false }}
        />
        <Stack.Screen name="+not-found" />
      </Stack>
      {/* Par-dessus, et non à la place : une redirection demande un navigateur monté. */}
      {checking && (
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <ActivityIndicator color={colors.primary} />
        </View>
      )}
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaProvider>
        <LanguageProvider>
          <BottomSheetModalProvider>
            <UseCasesProvider>
              <NavigationGate />
            </UseCasesProvider>
          </BottomSheetModalProvider>
        </LanguageProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing[5],
    backgroundColor: colors.bg,
  },
});
