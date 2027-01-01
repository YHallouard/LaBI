import React from "react";
import { Stack } from "expo-router";
import { colors } from "../../src/design-system/tokens";
import { ReadableScreen } from "../../src/presentation/layout/ReadableScreen";

export default function SettingsLayout() {
  return (
    <Stack
      screenLayout={({ children }) => (
        <ReadableScreen>{children}</ReadableScreen>
      )}
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="sync" options={{ presentation: "modal" }} />
    </Stack>
  );
}
