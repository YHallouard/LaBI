import React, { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LAB_VALUE_KEYS } from "../../../config/LabConfig";
import type {
  BiologicalAnalysis,
  LabValue,
} from "../../../domain/entities/BiologicalAnalysis";
import {
  AnalysisCard,
  Banner,
  colors,
  ScreenHeader,
  spacing,
} from "../../../design-system";
import { EmptyState } from "../../components/EmptyState";
import { useUseCases } from "../../contexts/UseCasesContext";
import {
  isOutOfRange,
  useReferenceRanges,
} from "../../hooks/useReferenceRanges";
import { useLanguage } from "../../i18n";

export function AllAnalysesScreen() {
  const { t } = useLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { bundle } = useUseCases();
  const getRange = useReferenceRanges();
  const [analyses, setAnalyses] = useState<BiologicalAnalysis[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!bundle) return;
      let isCurrent = true;
      bundle.getAnalyses
        .execute("desc")
        .then((loaded) => {
          if (!isCurrent) return;
          setAnalyses(loaded);
          setHasFailed(false);
        })
        .catch((error) => {
          console.error("Failed to load the analyses", error);
          if (isCurrent) setHasFailed(true);
        });
      return () => {
        isCurrent = false;
      };
    }, [bundle])
  );

  const isLoading = !analyses || !getRange;

  const renderAnalysis = ({ item }: { item: BiologicalAnalysis }) => {
    const date = new Date(item.date);
    const read = LAB_VALUE_KEYS.flatMap((key) => {
      const value = (item[key] as LabValue | null | undefined)?.value;
      return value == null ? [] : [{ key, value }];
    });
    const alerts = read.filter(
      ({ key, value }) => getRange && isOutOfRange(value, getRange(key, date))
    ).length;

    return (
      <AnalysisCard
        date={date.toLocaleDateString(t.locale, {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}
        label={
          read.length > 0
            ? t.analysis.markers(read.length)
            : t.analysis.fallback
        }
        value={alerts > 0 ? t.analysis.outOfRange(alerts) : t.analysis.normal}
        unit=""
        alert={alerts > 0}
        onPress={() => router.push(`/analyses/${item.id}`)}
      />
    );
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScreenHeader title={t.home.allAnalyses} onBack={() => router.back()} />
      {hasFailed && (
        <View style={styles.error}>
          <Banner kind="error">{t.analysis.loadError}</Banner>
        </View>
      )}
      <FlatList
        data={isLoading ? [] : analyses}
        keyExtractor={({ id }) => id}
        renderItem={renderAnalysis}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + spacing[8] },
        ]}
        ListEmptyComponent={
          hasFailed ? undefined : isLoading ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <EmptyState hint={t.analysis.empty} />
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  error: { paddingHorizontal: spacing[4] },
  list: { paddingHorizontal: spacing[4], paddingTop: spacing[2] },
});
