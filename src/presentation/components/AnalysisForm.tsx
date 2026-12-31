import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  LAB_VALUE_CATEGORIES,
  LAB_VALUE_KEYS,
  LAB_VALUE_UNITS,
} from "../../config/LabConfig";
import type {
  BiologicalAnalysis,
  LabValue,
} from "../../domain/entities/BiologicalAnalysis";
import type { ImportWarning } from "../../domain/entities/ImportWarning";
import type { ReadingConfidence } from "../../domain/entities/ReadingConfidence";
import {
  Banner,
  colors,
  ListSection,
  radii,
  ScreenHeader,
  spacing,
  typography,
} from "../../design-system";
import { isOutOfRange, useReferenceRanges } from "../hooks/useReferenceRanges";
import { useLanguage } from "../i18n";
import { ConfidenceBadge } from "./ConfidenceBadge";
import { DateField } from "./DateField";

interface Props {
  title: string;
  subtitle?: string;
  /** Valeurs de départ ; une analyse sans valeur donne un formulaire vide. */
  analysis: BiologicalAnalysis;
  /** Confiance de lecture par marqueur ; rien pour une saisie manuelle. */
  confidence?: Record<string, ReadingConfidence>;
  warnings?: ImportWarning[];
  onSave: (analysis: BiologicalAnalysis) => Promise<unknown>;
  onCancel: () => void;
}

interface Entry {
  value: string;
  unit: string;
}

const EARLIEST_DATE = new Date(1950, 0, 1);

const labValueOf = (analysis: BiologicalAnalysis, key: string) =>
  analysis[key] as LabValue | null | undefined;

const entriesOf = (analysis: BiologicalAnalysis): Record<string, Entry> =>
  Object.fromEntries(
    LAB_VALUE_KEYS.map((key) => {
      const read = labValueOf(analysis, key);
      return [
        key,
        {
          value: read?.value == null ? "" : String(read.value),
          unit: read?.unit || LAB_VALUE_UNITS[key] || "",
        },
      ];
    })
  );

const isFilled = ({ value }: Entry) => value.trim() !== "";

interface RowProps {
  labKey: string;
  entry: Entry;
  range?: { min: number; max: number };
  confidence?: ReadingConfidence;
  isLast: boolean;
  onChange: (labKey: string, change: Partial<Entry>) => void;
}

function MarkerRow({
  labKey,
  entry,
  range,
  confidence,
  isLast,
  onChange,
}: RowProps) {
  const { t } = useLanguage();
  const name = t.lab.name(labKey);
  const isAlert =
    isFilled(entry) &&
    range !== undefined &&
    isOutOfRange(Number(entry.value), range);

  return (
    <View style={[styles.row, !isLast && styles.divider]}>
      <View style={styles.label}>
        <Text style={styles.name}>{name}</Text>
        {range && (
          <Text style={[typography.caption, styles.range]}>
            {t.analysis.range(
              `${range.min} – ${range.max} ${LAB_VALUE_UNITS[labKey] ?? ""}`
            )}
          </Text>
        )}
        {confidence && <ConfidenceBadge confidence={confidence} />}
      </View>
      <TextInput
        testID={`value-${labKey}`}
        accessibilityLabel={name}
        value={entry.value}
        onChangeText={(text) =>
          onChange(labKey, { value: text.replace(",", ".") })
        }
        keyboardType="decimal-pad"
        placeholder="—"
        placeholderTextColor={colors.textBody}
        selectTextOnFocus
        style={[styles.value, isAlert && { color: colors.danger }]}
      />
      <TextInput
        testID={`unit-${labKey}`}
        accessibilityLabel={t.analysis.unitOf(name)}
        value={entry.unit}
        onChangeText={(unit) => onChange(labKey, { unit })}
        autoCapitalize="none"
        autoCorrect={false}
        style={styles.unit}
      />
    </View>
  );
}

/** Saisie manuelle, correction d'un bilan et vérification d'une lecture. */
export function AnalysisForm({
  title,
  subtitle,
  analysis,
  confidence,
  warnings = [],
  onSave,
  onCancel,
}: Props) {
  const { t } = useLanguage();
  const { bottom } = useSafeAreaInsets();
  const getRange = useReferenceRanges();
  const [date, setDate] = useState(() => new Date(analysis.date));
  const [read] = useState(() => entriesOf(analysis));
  const [entries, setEntries] = useState(read);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const change = (labKey: string, next: Partial<Entry>) =>
    setEntries((previous) => ({
      ...previous,
      [labKey]: { ...previous[labKey], ...next },
    }));

  // Une valeur corrigée à la main n'est plus une valeur lue.
  const confidenceOf = (labKey: string) => {
    const entry = entries[labKey];
    const isAsRead =
      isFilled(entry) &&
      entry.value === read[labKey].value &&
      entry.unit === read[labKey].unit;
    return isAsRead ? confidence?.[labKey] : undefined;
  };

  const save = async () => {
    const filled = LAB_VALUE_KEYS.filter((key) => isFilled(entries[key]));
    if (filled.length === 0) {
      setError(t.analysis.valueRequired);
      return;
    }
    const invalid = filled.find((key) => isNaN(Number(entries[key].value)));
    if (invalid) {
      setError(t.analysis.invalidValue(t.lab.name(invalid)));
      return;
    }

    setError(null);
    setIsSaving(true);
    try {
      await onSave({
        ...analysis,
        date,
        // `null` efface une valeur retirée du formulaire.
        ...Object.fromEntries(
          LAB_VALUE_KEYS.map((key) => [
            key,
            isFilled(entries[key])
              ? {
                  value: Number(entries[key].value),
                  unit: entries[key].unit.trim(),
                }
              : null,
          ])
        ),
      } as BiologicalAnalysis);
    } catch (cause) {
      console.error("Failed to save the analysis", cause);
      setError(t.analysis.saveError);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior="height"
      enabled={Platform.OS === "android"}
    >
      <ScreenHeader title={title} subtitle={subtitle} />
      <View style={styles.actions}>
        <Pressable
          onPress={onCancel}
          accessibilityRole="button"
          style={styles.action}
        >
          <Text style={typography.body}>{t.common.cancel}</Text>
        </Pressable>
        <Pressable
          onPress={save}
          disabled={isSaving}
          accessibilityRole="button"
          accessibilityState={{ disabled: isSaving, busy: isSaving }}
          style={[styles.action, isSaving && styles.disabled]}
        >
          <Text style={[typography.body, styles.save]}>{t.common.save}</Text>
        </Pressable>
      </View>
      {error && (
        <View style={styles.banner}>
          <Banner kind="error">{error}</Banner>
        </View>
      )}

      <ScrollView
        contentContainerStyle={{ paddingBottom: bottom + spacing[8] }}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {warnings.length > 0 && (
          <View style={styles.banner}>
            <Banner kind="warning">
              {[t.analysis.verifyBeforeSaving, ...warnings.map(t.warning)].join(
                "\n"
              )}
            </Banner>
          </View>
        )}
        <ListSection title={t.analysis.date}>
          <DateField
            value={date}
            onChange={setDate}
            minimumDate={EARLIEST_DATE}
          />
        </ListSection>
        {Object.entries(LAB_VALUE_CATEGORIES).map(([category, keys]) => (
          <ListSection key={category} title={t.lab.category(category)}>
            {keys.map((key, index) => (
              <MarkerRow
                key={key}
                labKey={key}
                entry={entries[key]}
                range={getRange?.(key, date)}
                confidence={confidenceOf(key)}
                isLast={index === keys.length - 1}
                onChange={change}
              />
            ))}
          </ListSection>
        ))}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: spacing[5],
  },
  action: { minHeight: 44, justifyContent: "center" },
  save: { color: colors.primary, fontWeight: "700" },
  disabled: { opacity: 0.4 },
  banner: { paddingHorizontal: spacing[4], paddingBottom: spacing[3] },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  label: { flex: 1 },
  name: { fontSize: 14, fontWeight: "500", lineHeight: 20, color: colors.text },
  range: { color: colors.textBody, marginTop: 2 },
  value: {
    minWidth: 72,
    minHeight: 44,
    paddingHorizontal: spacing[2],
    textAlign: "right",
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
    backgroundColor: colors.bgBlue,
    borderRadius: radii.sm,
  },
  unit: {
    width: 64,
    minHeight: 44,
    fontSize: 12,
    color: colors.textBody,
    padding: 0,
  },
});
