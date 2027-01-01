import React, { useMemo, useState } from "react";
import { Pressable, SectionList, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  BottomSheet,
  colors,
  GlassCard,
  radii,
  spacing,
  StatCard,
  typography,
} from "../../design-system";
import { useLanguage } from "../i18n";
import type { MarkerCategory, MarkerSeries } from "../hooks/useMarkerCharts";
import { isOutOfRange } from "../hooks/useReferenceRanges";
import { CardRow, toRows } from "../layout/CardRow";
import { wideContent } from "../layout/widths";
import {
  tabInsetAdjustment,
  useTabColumns,
  useTabInsets,
} from "../navigation/tabs";
import { PinButton } from "./PinButton";
import { TrendChart } from "./TrendChart";

interface CardProps {
  series: MarkerSeries;
  isPinned: boolean;
  onTogglePin: (labKey: string) => void;
  onOpenInfo: (series: MarkerSeries) => void;
}

function MarkerCard({ series, isPinned, onTogglePin, onOpenInfo }: CardProps) {
  const { t } = useLanguage();
  const { key, unit, refMin, refMax, points } = series;
  const values = points.map(({ v }) => v);
  const latest = values[values.length - 1];
  const range = { min: refMin, max: refMax };
  const format = (value: number) =>
    value.toLocaleString(t.locale, { maximumFractionDigits: 2 });
  const stats = [
    { label: t.charts.min, value: Math.min(...values) },
    {
      label: t.charts.average,
      value: values.reduce((sum, v) => sum + v, 0) / values.length,
    },
    { label: t.charts.max, value: Math.max(...values) },
  ];

  return (
    <GlassCard radius={radii.xl} style={styles.cardContent}>
      <View style={styles.header}>
        <Pressable
          onPress={() => onOpenInfo(series)}
          accessibilityRole="button"
          style={styles.title}
        >
          <View style={styles.name}>
            <Text style={[typography.lead, styles.nameText]}>
              {t.lab.name(key)}
            </Text>
            <Ionicons
              name="information-circle-outline"
              size={16}
              color={colors.textBody}
            />
          </View>
          <Text
            style={[
              typography.caption,
              styles.latest,
              isOutOfRange(latest, range) && { color: colors.danger },
            ]}
          >
            {format(latest)} {unit}
            {refMin !== undefined && refMax !== undefined
              ? ` · ${t.charts.range(refMin, refMax)}`
              : ""}
          </Text>
        </Pressable>
        <PinButton labKey={key} isPinned={isPinned} onToggle={onTogglePin} />
      </View>
      <View style={styles.stats}>
        {stats.map(({ label, value }) => (
          <StatCard
            key={label}
            label={label}
            value={format(value)}
            unit={unit}
            alert={isOutOfRange(value, range)}
          />
        ))}
      </View>
      {points.length > 1 && (
        <TrendChart
          points={points}
          refMin={refMin}
          refMax={refMax}
          height={130}
          axes="full"
        />
      )}
    </GlassCard>
  );
}

function MarkerInfo({ series }: { series: MarkerSeries }) {
  const { t } = useLanguage();
  const { key, unit, refMin, refMax } = series;

  return (
    <View style={styles.sheet}>
      <Text style={typography.label}>{t.charts.aboutMarker}</Text>
      <Text style={typography.h3}>{t.lab.name(key)}</Text>
      <Text style={typography.body}>
        {t.lab.explanation(key) ?? t.charts.noDescription}
      </Text>
      {refMin !== undefined && refMax !== undefined && (
        <View style={styles.sheetRange}>
          <Text style={[typography.small, { fontWeight: "600" }]}>
            {t.charts.normalRange}
          </Text>
          <Text style={[typography.small, styles.sheetRangeValue]}>
            {refMin} – {refMax} {unit}
          </Text>
        </View>
      )}
      <Text style={[typography.caption, styles.disclaimer]}>
        {t.charts.disclaimer}
      </Text>
    </View>
  );
}

interface Props {
  categories: MarkerCategory[];
  pinned: string[];
  onTogglePin: (labKey: string) => void;
  header?: React.ReactElement;
  empty: React.ReactElement;
}

export function MarkerList({
  categories,
  pinned,
  onTogglePin,
  header,
  empty,
}: Props) {
  const { t } = useLanguage();
  const insets = useTabInsets();
  const columns = useTabColumns();
  const [info, setInfo] = useState<MarkerSeries | null>(null);
  const sections = useMemo(
    () =>
      categories.map(({ title, data }) => ({
        title,
        data: toRows(data, columns),
      })),
    [categories, columns]
  );

  return (
    <View style={styles.root}>
      <SectionList
        sections={sections}
        keyExtractor={([first]) => first.key}
        style={{ marginLeft: insets.left, marginRight: insets.right }}
        contentInsetAdjustmentBehavior={tabInsetAdjustment}
        contentContainerStyle={[
          wideContent,
          { paddingTop: insets.top, paddingBottom: insets.bottom },
        ]}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={4}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        renderSectionHeader={({ section }) => (
          <Text style={[typography.label, styles.category]}>
            {t.lab.category(section.title)}
          </Text>
        )}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <CardRow columns={columns}>
              {item.map((series) => (
                <MarkerCard
                  key={series.key}
                  series={series}
                  isPinned={pinned.includes(series.key)}
                  onTogglePin={onTogglePin}
                  onOpenInfo={setInfo}
                />
              ))}
            </CardRow>
          </View>
        )}
      />
      <BottomSheet visible={info !== null} onClose={() => setInfo(null)}>
        {info && <MarkerInfo series={info} />}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  category: {
    paddingHorizontal: spacing[5],
    paddingTop: spacing[5],
    paddingBottom: spacing[2],
  },
  row: { paddingHorizontal: spacing[4], paddingBottom: spacing[3] },
  cardContent: { padding: spacing[4], gap: spacing[3] },
  header: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
  title: { flex: 1 },
  name: { flexDirection: "row", alignItems: "center", gap: 4 },
  nameText: { flexShrink: 1 },
  latest: { color: colors.textBody, marginTop: 1 },
  stats: { flexDirection: "row", gap: spacing[2] },
  sheet: {
    paddingHorizontal: spacing[5],
    paddingTop: spacing[2],
    paddingBottom: spacing[8],
    gap: spacing[3],
  },
  sheetRange: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.bgBlue,
    borderRadius: radii.lg,
    padding: spacing[3],
  },
  sheetRangeValue: {
    fontWeight: "700",
    color: colors.textStrong,
    fontVariant: ["tabular-nums"],
  },
  disclaimer: { color: colors.textBody, textAlign: "center" },
});
