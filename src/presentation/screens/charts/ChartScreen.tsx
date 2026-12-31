import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import {
  loadChartTimeRange,
  saveChartTimeRange,
} from "../../../infrastructure/preferences/chartPreferences";
import {
  Banner,
  colors,
  ScreenHeader,
  Segmented,
  spacing,
} from "../../../design-system";
import { EmptyState } from "../../components/EmptyState";
import { MarkerList } from "../../components/MarkerList";
import {
  buildCategories,
  CHART_RANGES,
  ChartRange,
  isChartRange,
  useMarkerCharts,
} from "../../hooks/useMarkerCharts";
import { useLanguage } from "../../i18n";

/** La dernière période choisie est reprise à l'ouverture suivante. */
function useSavedRange(): [ChartRange, (range: ChartRange) => void] {
  const [range, setRange] = useState<ChartRange>("1Y");

  useEffect(() => {
    let isCurrent = true;
    loadChartTimeRange().then((saved) => {
      if (isCurrent && isChartRange(saved)) setRange(saved);
    });
    return () => {
      isCurrent = false;
    };
  }, []);

  return [
    range,
    (next) => {
      setRange(next);
      saveChartTimeRange(next);
    },
  ];
}

export function ChartScreen() {
  const { t } = useLanguage();
  const { data, pinned, togglePin, error } = useMarkerCharts();
  const [range, setRange] = useSavedRange();
  const categories = useMemo(
    () => (data ? buildCategories(data, range) : []),
    [data, range]
  );

  return (
    <MarkerList
      categories={categories}
      pinned={pinned}
      onTogglePin={togglePin}
      header={
        <View>
          <ScreenHeader title={t.charts.title} subtitle={t.charts.subtitle} />
          <View style={styles.header}>
            <Segmented
              accessibilityLabel={t.charts.timeRange}
              options={CHART_RANGES.map((key) => ({
                key,
                label: t.charts.ranges[key],
              }))}
              value={range}
              onChange={setRange}
            />
            {error && <Banner kind="error">{error}</Banner>}
          </View>
        </View>
      }
      empty={
        data ? (
          <EmptyState title={t.charts.noDataTitle} hint={t.charts.noDataHint} />
        ) : (
          <View style={styles.loader}>
            {!error && <ActivityIndicator color={colors.primary} />}
          </View>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing[4], gap: spacing[3] },
  loader: { paddingVertical: spacing[8] },
});
