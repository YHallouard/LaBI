import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { HealthMagnitudeDataPoint } from "../../../domain/usecases/CalculateHealthMagnitudeUseCase";
import {
  BottomSheet,
  colors,
  GlassCard,
  Segmented,
  spacing,
  typography,
} from "../../../design-system";
import { TrendChart } from "../../components/TrendChart";
import { useLanguage } from "../../i18n";

/** Au-dessus, l'indice sort de la zone d'équilibre. */
const EQUILIBRIUM_MAX = 0.5;
const DAY_MS = 24 * 60 * 60 * 1000;

const RANGE_DAYS = { "6M": 180, Y: 365, "3Y": 1095, Max: Infinity };
type BalanceRange = keyof typeof RANGE_DAYS;
const RANGES = Object.keys(RANGE_DAYS) as BalanceRange[];

export function BalanceCard({ data }: { data: HealthMagnitudeDataPoint[] }) {
  const { t } = useLanguage();
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [range, setRange] = useState<BalanceRange>("Max");

  if (data.length === 0) return null;

  const all = data
    .map(({ date, magnitude }) => ({
      t: new Date(date).getTime(),
      v: magnitude,
    }))
    .sort((a, b) => a.t - b.t);
  const recent = all.filter(
    (point) => point.t >= Date.now() - RANGE_DAYS[range] * DAY_MS
  );
  // Une courbe demande deux points : sinon, on garde tout l'historique.
  const points = recent.length > 1 ? recent : all;

  const latest = all[all.length - 1].v;
  const isBalanced = latest <= EQUILIBRIUM_MAX;
  const badgeColor = isBalanced ? colors.successDeep : colors.danger;
  const format = (value: number) =>
    value.toLocaleString(t.locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const threshold = format(EQUILIBRIUM_MAX);

  return (
    <>
      <Pressable
        onPress={() => setIsInfoOpen(true)}
        accessibilityRole="button"
        accessibilityHint={t.balance.openInfo}
      >
        <GlassCard style={styles.card}>
          <View style={styles.header}>
            <View style={styles.title}>
              <Text style={typography.label}>{t.balance.label}</Text>
              <Text style={typography.h3}>{t.balance.title}</Text>
              <Text style={typography.small}>{t.balance.subtitle}</Text>
            </View>
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: isBalanced
                    ? colors.successTint
                    : colors.dangerTint,
                },
              ]}
            >
              <Text style={[styles.badgeValue, { color: badgeColor }]}>
                {format(latest)}
              </Text>
              <Text style={[styles.badgeText, { color: badgeColor }]}>
                {t.balance.current}
              </Text>
            </View>
          </View>
          <TrendChart
            points={points}
            refMin={0}
            refMax={EQUILIBRIUM_MAX}
            height={110}
            axes="dates"
            isSmooth
            isFromZero
          />
          <View style={styles.legend}>
            <View style={styles.swatch} />
            <Text style={[typography.caption, styles.legendText]}>
              {t.balance.zone(threshold)}
            </Text>
            <Text style={[typography.caption, styles.legendText]}>
              {t.balance.lowerIsBetter}
            </Text>
          </View>
        </GlassCard>
      </Pressable>

      <BottomSheet visible={isInfoOpen} onClose={() => setIsInfoOpen(false)}>
        <View style={styles.sheet}>
          <Text style={typography.h2}>{t.balance.infoTitle}</Text>
          <Text style={typography.label}>{t.balance.shownRange}</Text>
          <Segmented
            accessibilityLabel={t.balance.shownRange}
            options={RANGES.map((key) => ({
              key,
              label: t.balance.ranges[key],
            }))}
            value={range}
            onChange={setRange}
          />
          <Text style={typography.body}>
            {t.balance.infoBefore}{" "}
            <Text style={styles.strong}>
              {t.balance.infoThreshold(threshold)}
            </Text>{" "}
            {t.balance.infoAfter}
          </Text>
          <Text style={typography.body}>{t.balance.infoDetail}</Text>
        </View>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing[4], paddingBottom: spacing[3], gap: 10 },
  header: { flexDirection: "row", alignItems: "flex-start", gap: spacing[2] },
  title: { flex: 1, gap: 2 },
  badge: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  badgeValue: {
    fontSize: 13,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  badgeText: { fontSize: 11, fontWeight: "600" },
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },
  legendText: { color: colors.textBody, marginRight: spacing[2] },
  swatch: {
    width: 14,
    height: 8,
    backgroundColor: "rgba(0,200,0,0.22)",
    borderRadius: 3,
  },
  sheet: {
    paddingHorizontal: spacing[5],
    paddingTop: spacing[2],
    paddingBottom: spacing[8],
    gap: spacing[3],
  },
  strong: { fontWeight: "700", color: colors.textStrong },
});
