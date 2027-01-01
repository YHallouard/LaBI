import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  runOnJS,
  SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { UserProfile } from "../../../domain/UserProfile";
import {
  colors,
  GlassFAB,
  HemeaWordmark,
  PersonAvatar,
  spacing,
} from "../../../design-system";
import { resolveProfileImageUri } from "../../../infrastructure/profile/profileImageStorage";
import { useLanguage } from "../../i18n";
import { useTabInsets } from "../../navigation/tabs";

const COMPACT_BAR_HEIGHT = 58;

interface HeaderProps {
  profile: UserProfile | null;
  onOpenSettings: () => void;
}

interface HeroProps extends HeaderProps {
  age: number | null;
  analysesCount: number;
}

function useIdentity(profile: UserProfile | null) {
  const { t } = useLanguage();
  return {
    displayName: profile?.firstName || t.home.you,
    avatar: {
      name: profile?.name,
      imageUri: resolveProfileImageUri(profile?.profileImage),
    },
  };
}

function SettingsButton({
  size,
  onPress,
}: {
  size: number;
  onPress: () => void;
}) {
  const { t } = useLanguage();
  return (
    <GlassFAB
      size={size}
      onPress={onPress}
      accessibilityLabel={t.settings.title}
    >
      <Ionicons name="settings-outline" size={18} color={colors.textStrong} />
    </GlassFAB>
  );
}

/** Défile avec la page. */
export function ProfileHero({
  profile,
  age,
  analysesCount,
  onOpenSettings,
}: HeroProps) {
  const { t } = useLanguage();
  const { displayName, avatar } = useIdentity(profile);
  const sex =
    profile && (profile.gender === "female" ? t.home.female : t.home.male);

  return (
    <View style={styles.hero}>
      <HemeaWordmark size={26} />
      <View style={styles.heroRow}>
        <PersonAvatar {...avatar} size={104} />
        <View style={styles.heroText}>
          <Text style={styles.hello}>{t.home.hello}</Text>
          <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit>
            {displayName}
          </Text>
          <Text style={styles.meta}>
            {[
              age !== null && `${age} ${t.home.years}`,
              sex,
              `${analysesCount} ${t.home.analyses(analysesCount)}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </Text>
        </View>
        <SettingsButton size={44} onPress={onOpenSettings} />
      </View>
    </View>
  );
}

interface CompactBarProps extends HeaderProps {
  /** De 0 (en-tête visible) à 1 (en-tête sorti de l'écran). */
  progress: SharedValue<number>;
}

/** Remplace l'en-tête une fois qu'il est sorti de l'écran. */
export function CompactBar({
  progress,
  profile,
  onOpenSettings,
}: CompactBarProps) {
  const { top } = useSafeAreaInsets();
  const { left, right } = useTabInsets();
  const { displayName, avatar } = useIdentity(profile);
  const [isMounted, setIsMounted] = useState(false);

  // iOS ne dessine pas le verre du bouton sous une opacité nulle : la barre
  // n'existe donc que lorsqu'elle se voit.
  useAnimatedReaction(
    () => progress.value > 0.05,
    (isVisible, wasVisible) => {
      if (isVisible !== wasVisible) runOnJS(setIsMounted)(isVisible);
    }
  );
  const animated = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (progress.value - 1) * 8 }],
  }));

  if (!isMounted) return null;

  return (
    <Animated.View
      style={[
        styles.compact,
        {
          height: COMPACT_BAR_HEIGHT + top,
          paddingTop: top,
          paddingLeft: spacing[4] + left,
          paddingRight: spacing[4] + right,
        },
        animated,
      ]}
    >
      <HemeaWordmark size={18} />
      <View style={styles.compactDivider} />
      <PersonAvatar {...avatar} size={28} />
      <Text style={styles.compactName} numberOfLines={1}>
        {displayName}
      </Text>
      <SettingsButton size={40} onPress={onOpenSettings} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hero: {
    paddingHorizontal: spacing[1],
    paddingBottom: spacing[2],
    gap: spacing[5],
  },
  heroRow: { flexDirection: "row", alignItems: "center", gap: 18 },
  heroText: { flex: 1, minWidth: 0, gap: 2 },
  hello: { fontSize: 13, fontWeight: "600", color: colors.textBody },
  name: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "800",
    color: colors.textStrong,
    letterSpacing: -0.6,
  },
  meta: { fontSize: 13, fontWeight: "600", color: colors.textStrong },
  compact: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.bgElevated,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(18,38,63,0.08)",
  },
  compactDivider: {
    width: 1,
    height: 18,
    backgroundColor: "rgba(18,38,63,0.12)",
  },
  compactName: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: colors.textStrong,
  },
});
