import React from "react";
import { useRouter } from "expo-router";
import { ReadableScreen } from "../src/presentation/layout/ReadableScreen";
import { ProfileScreen } from "../src/presentation/screens/settings/ProfileScreen";

export default function OnboardingScreen() {
  const router = useRouter();
  return (
    <ReadableScreen>
      <ProfileScreen
        onboarding
        onProfileSaved={() => router.replace("/(tabs)")}
      />
    </ReadableScreen>
  );
}
