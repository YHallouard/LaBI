import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, GlassCard, spacing, typography } from "../../../design-system";
import { PinButton } from "../../components/PinButton";
import { TrendChart } from "../../components/TrendChart";
import type { MarkerSeries } from "../../hooks/useMarkerCharts";
import { isOutOfRange } from "../../hooks/useReferenceRanges";
import { useLanguage } from "../../i18n";

interface Props {
  series: MarkerSeries;
  onUnpin: (labKey: string) => void;
}

export function PinnedChartCard({ series, onUnpin }: Props) {
  const { t } = useLanguage();
  const { key, unit, refMin, refMax, points } = series;
  const latest = points[points.length - 1].v;

  return (
    <GlassCard style={styles.card}>
      <View style={styles.header}>
        <View style={styles.title}>
          <Text style={[typography.small, styles.name]}>{t.lab.name(key)}</Text>
          <Text style={[typography.caption, styles.latest]}>
            {t.charts.latest}{" "}
            <Text
              style={{
                color: isOutOfRange(latest, { min: refMin, max: refMax })
                  ? colors.danger
                  : colors.textStrong,
              }}
            >
              {latest.toLocaleString(t.locale, { maximumFractionDigits: 2 })}
            </Text>{" "}
            {unit}
            {refMin !== undefined && refMax !== undefined
              ? ` · ${t.charts.range(refMin, refMax)}`
              : ""}
          </Text>
        </View>
        <PinButton labKey={key} isPinned onToggle={onUnpin} />
      </View>
      {points.length > 1 && (
        <TrendChart
          points={points}
          refMin={refMin}
          refMax={refMax}
          height={60}
        />
      )}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing[3], gap: spacing[1] },
  header: { flexDirection: "row", alignItems: "flex-start", gap: spacing[2] },
  title: { flex: 1, minWidth: 0 },
  name: { fontWeight: "700", color: colors.textStrong },
  latest: { color: colors.textBody, marginTop: 1 },
});
