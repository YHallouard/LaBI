import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { UserProfile } from "../../../domain/UserProfile";
import type { HealthMagnitudeDataPoint } from "../../../domain/usecases/CalculateHealthMagnitudeUseCase";
import {
  Banner,
  colors,
  GlassCard,
  PrimaryButton,
  radii,
  spacing,
  typography,
} from "../../../design-system";
import { EmptyState } from "../../components/EmptyState";
import { useUseCases } from "../../contexts/UseCasesContext";
import { buildCategories, useMarkerCharts } from "../../hooks/useMarkerCharts";
import { useLanguage } from "../../i18n";
import { CardRow, toRows } from "../../layout/CardRow";
import { wideContent } from "../../layout/widths";
import {
  hasSystemTabBar,
  tabInsetAdjustment,
  useTabColumns,
  useTabInsets,
} from "../../navigation/tabs";
import { BalanceCard } from "./BalanceCard";
import { PinnedChartCard } from "./PinnedChartCard";
import { CompactBar, ProfileHero } from "./ProfileHero";

const COMPACT_START = 50;
const COMPACT_DISTANCE = 60;
/** Dépasse en haut, pour le rebond d'iOS. */
const GRADIENT_OVERFLOW = 200;

function useHealthSummary() {
  const { bundle } = useUseCases();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [magnitudes, setMagnitudes] = useState<HealthMagnitudeDataPoint[]>([]);

  useFocusEffect(
    useCallback(() => {
      if (!bundle) return;
      let isCurrent = true;
      Promise.all([
        bundle.retrieveUserProfileUseCase.execute(),
        bundle.calculateHealthMagnitudeUseCase.execute(),
      ])
        .then(([nextProfile, nextMagnitudes]) => {
          if (!isCurrent) return;
          setProfile(nextProfile);
          setMagnitudes(nextMagnitudes);
        })
        .catch((error) => console.error("Failed to load the summary", error));
      return () => {
        isCurrent = false;
      };
    }, [bundle])
  );

  const age =
    bundle && profile ? bundle.getUserAgeUseCase.execute(profile) : null;
  return { profile, magnitudes, age };
}

export function HomeScreen() {
  const { t } = useLanguage();
  const router = useRouter();
  const safeArea = useSafeAreaInsets();
  const insets = useTabInsets();
  const columns = useTabColumns();
  const { data, pinned, togglePin, error } = useMarkerCharts();
  const { profile, magnitudes, age } = useHealthSummary();

  // Avec la barre d'Apple, le défilement part de la hauteur de l'encoche.
  const startOffset = hasSystemTabBar ? -safeArea.top : 0;
  const compactProgress = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler(
    (event) => {
      const scrolled = event.contentOffset.y - startOffset - COMPACT_START;
      compactProgress.value = Math.min(
        1,
        Math.max(0, scrolled / COMPACT_DISTANCE)
      );
    },
    [startOffset]
  );

  const pinnedSeries = useMemo(() => {
    if (!data) return [];
    const series = buildCategories(data, "Tout", (key) =>
      pinned.includes(key)
    ).flatMap((category) => category.data);
    return series.sort((a, b) => pinned.indexOf(a.key) - pinned.indexOf(b.key));
  }, [data, pinned]);

  const openSettings = () => router.push("/settings");
  const count = data?.analyses.length ?? 0;

  const renderContent = () => {
    if (error) return <Banner kind="error">{error}</Banner>;
    if (!data) return <ActivityIndicator color={colors.primary} />;
    if (count === 0) {
      return (
        <EmptyState title={t.home.noAnalysis} hint={t.home.noAnalysisHint}>
          <PrimaryButton onPress={() => router.push("/upload")}>
            {t.home.importReport}
          </PrimaryButton>
        </EmptyState>
      );
    }
    return (
      <>
        <BalanceCard data={magnitudes} />
        <Pressable
          onPress={() => router.push("/analyses")}
          accessibilityRole="button"
        >
          <GlassCard style={styles.allAnalyses}>
            <View style={styles.icon}>
              <Ionicons
                name="document-text-outline"
                size={18}
                color={colors.primary}
              />
            </View>
            <View style={styles.allAnalysesText}>
              <Text style={typography.lead}>{t.home.allAnalyses}</Text>
              <Text style={typography.small}>{t.home.imported(count)}</Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.textBody}
            />
          </GlassCard>
        </Pressable>
        <Text style={typography.label}>{t.home.pinned}</Text>
        {pinnedSeries.length === 0 ? (
          <EmptyState hint={t.home.noPinned}>
            <PrimaryButton
              size="sm"
              variant="ghost"
              onPress={() => router.push("/charts")}
            >
              {t.home.browseCharts}
            </PrimaryButton>
          </EmptyState>
        ) : (
          toRows(pinnedSeries, columns).map((row) => (
            <CardRow key={row[0].key} columns={columns}>
              {row.map((series) => (
                <PinnedChartCard
                  key={series.key}
                  series={series}
                  onUnpin={togglePin}
                />
              ))}
            </CardRow>
          ))
        )}
      </>
    );
  };

  return (
    <View style={styles.root}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior={tabInsetAdjustment}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + spacing[3],
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        }}
      >
        <LinearGradient
          pointerEvents="none"
          colors={[
            "rgba(44,123,229,0.72)",
            "rgba(44,123,229,0.60)",
            "rgba(44,123,229,0.28)",
            "rgba(44,123,229,0.10)",
            "rgba(248,249,250,0)",
          ]}
          locations={[0, 0.3, 0.55, 0.75, 1]}
          style={styles.gradient}
        />
        <View style={styles.content}>
          <ProfileHero
            profile={profile}
            age={age}
            analysesCount={count}
            onOpenSettings={openSettings}
          />
          {renderContent()}
        </View>
      </Animated.ScrollView>
      <CompactBar
        progress={compactProgress}
        profile={profile}
        onOpenSettings={openSettings}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { ...wideContent, paddingHorizontal: spacing[4], gap: spacing[4] },
  gradient: {
    position: "absolute",
    top: -GRADIENT_OVERFLOW,
    left: 0,
    right: 0,
    height: 580 + GRADIENT_OVERFLOW,
  },
  allAnalyses: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    padding: spacing[4],
  },
  icon: {
    width: 34,
    height: 34,
    borderRadius: radii.lg,
    backgroundColor: colors.bgBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  allAnalysesText: { flex: 1 },
});
