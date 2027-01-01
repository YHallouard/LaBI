import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import {
  BiologicalAnalysis,
  LabValue,
} from "../../domain/entities/BiologicalAnalysis";
import {
  LAB_VALUE_CATEGORIES,
  LAB_VALUE_KEYS,
  LAB_VALUE_UNITS,
} from "../../config/LabConfig";
import type { ReferenceRange } from "../../domain/services/ReferenceRangeCalculator";
import { useUseCases } from "../contexts/UseCasesContext";
import { useLanguage } from "../i18n";
import type { Translations } from "../i18n";

/** Les clés sont enregistrées sur l'appareil : ne pas les renommer. */
const RANGE_MONTHS = { "3M": 3, "6M": 6, "1Y": 12, "3Y": 36, Tout: null };
export type ChartRange = keyof typeof RANGE_MONTHS;
export const CHART_RANGES = Object.keys(RANGE_MONTHS) as ChartRange[];

export const isChartRange = (value: string | null): value is ChartRange =>
  CHART_RANGES.some((range) => range === value);

export interface MarkerPoint {
  v: number;
  t: number;
}

export interface MarkerSeries {
  key: string;
  unit: string;
  refMin?: number;
  refMax?: number;
  points: MarkerPoint[];
}

export interface MarkerCategory {
  title: string;
  data: MarkerSeries[];
}

interface ChartsData {
  analyses: BiologicalAnalysis[];
  references: Record<string, ReferenceRange>;
}

/** « Vitamine B9 » se trouve aussi par « vitamine b9 » ou « VITAMINE B9 ». */
const normalize = (text: string): string =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export const matchesMarker = (
  labKey: string,
  query: string,
  t: Translations
): boolean => {
  const searched = normalize(query.trim());
  return [labKey, t.lab.name(labKey), t.lab.explanation(labKey) ?? ""].some(
    (text) => normalize(text).includes(searched)
  );
};

const startOf = (range: ChartRange): number => {
  const months = RANGE_MONTHS[range];
  if (months === null) return -Infinity;
  const start = new Date();
  start.setMonth(start.getMonth() - months);
  return start.getTime();
};

export const buildCategories = (
  { analyses, references }: ChartsData,
  range: ChartRange,
  keep: (labKey: string) => boolean = () => true
): MarkerCategory[] => {
  const start = startOf(range);
  const shown = analyses
    .map((analysis) => ({ analysis, t: new Date(analysis.date).getTime() }))
    .filter(({ t }) => t >= start)
    .sort((a, b) => a.t - b.t);

  const toSeries = (key: string): MarkerSeries => ({
    key,
    unit: LAB_VALUE_UNITS[key] ?? "",
    refMin: references[key]?.min,
    refMax: references[key]?.max,
    points: shown.flatMap(({ analysis, t }) => {
      const value = (analysis[key] as LabValue | null | undefined)?.value;
      return typeof value === "number" ? [{ v: value, t }] : [];
    }),
  });

  return Object.entries(LAB_VALUE_CATEGORIES)
    .map(([title, keys]) => ({
      title,
      data: keys
        .filter(keep)
        .map(toSeries)
        .filter(({ points }) => points.length > 0),
    }))
    .filter(({ data }) => data.length > 0);
};

/** Analyses, plages normales et épingles, relues à chaque retour sur l'onglet. */
export function useMarkerCharts() {
  const { t } = useLanguage();
  const { bundle } = useUseCases();
  const [data, setData] = useState<ChartsData | null>(null);
  const [pinned, setPinned] = useState<string[]>([]);
  const [hasFailed, setHasFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!bundle) return;
      let isCurrent = true;

      const load = async () => {
        const [analyses, pinnedKeys] = await Promise.all([
          bundle.getAnalyses.execute(),
          bundle.getPinnedMetricsUseCase.execute(),
          bundle.getReferenceRangeUseCase.initialize(),
        ]);
        if (!isCurrent) return;
        const now = new Date();
        setPinned(pinnedKeys);
        setData({
          analyses,
          references: Object.fromEntries(
            LAB_VALUE_KEYS.map((key) => [
              key,
              bundle.getReferenceRangeUseCase.execute(key, now),
            ])
          ),
        });
        setHasFailed(false);
      };

      load().catch((error) => {
        console.error("Failed to load charts", error);
        if (isCurrent) setHasFailed(true);
      });
      return () => {
        isCurrent = false;
      };
    }, [bundle])
  );

  const togglePin = useCallback(
    (key: string) => {
      const next = pinned.includes(key)
        ? pinned.filter((k) => k !== key)
        : [...pinned, key];
      setPinned(next);
      bundle?.savePinnedMetricsUseCase.execute(next).catch((error) => {
        console.error("Failed to save pinned charts", error);
        // Seulement cette épingle : une autre a pu changer depuis.
        setPinned((current) =>
          pinned.includes(key)
            ? [...current.filter((k) => k !== key), key]
            : current.filter((k) => k !== key)
        );
      });
    },
    [bundle, pinned]
  );

  return {
    data,
    pinned,
    togglePin,
    error: hasFailed ? t.charts.loadError : null,
  };
}
