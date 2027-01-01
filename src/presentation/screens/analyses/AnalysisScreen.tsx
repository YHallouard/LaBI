import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  LAB_VALUE_CATEGORIES,
  LAB_VALUE_UNITS,
} from "../../../config/LabConfig";
import type {
  BiologicalAnalysis,
  LabValue,
} from "../../../domain/entities/BiologicalAnalysis";
import {
  Banner,
  colors,
  ListSection,
  PrimaryButton,
  ScreenHeader,
  spacing,
  typography,
} from "../../../design-system";
import { AnalysisForm } from "../../components/AnalysisForm";
import { useUseCases } from "../../contexts/UseCasesContext";
import {
  isOutOfRange,
  useReferenceRanges,
} from "../../hooks/useReferenceRanges";
import { useLanguage } from "../../i18n";

/** `undefined` pendant la lecture, `null` si l'analyse n'existe pas. */
type Loaded = BiologicalAnalysis | null | undefined;

export function AnalysisScreen() {
  const { t } = useLanguage();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { bundle } = useUseCases();
  const getRange = useReferenceRanges();
  const [analysis, setAnalysis] = useState<Loaded>();
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (!bundle) return;
    let isCurrent = true;
    bundle.getAnalysisById
      .execute(id)
      .then((found) => {
        if (isCurrent) setAnalysis(found ?? null);
      })
      .catch((cause) => {
        console.error("Failed to load the analysis", cause);
        if (isCurrent) setError(t.analysis.loadError);
      });
    return () => {
      isCurrent = false;
    };
  }, [bundle, id]);

  const remove = async () => {
    try {
      await bundle?.deleteAnalysis.execute(id);
      router.back();
    } catch (cause) {
      console.error("Failed to delete the analysis", cause);
      setError(t.analysis.deleteError);
    }
  };

  const confirmRemoval = () =>
    Alert.alert(t.analysis.deleteAction, t.analysis.deleteConfirm, [
      { text: t.common.cancel, style: "cancel" },
      { text: t.common.delete, style: "destructive", onPress: remove },
    ]);

  if (analysis && isEditing) {
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <AnalysisForm
          title={t.analysis.detailTitle}
          analysis={analysis}
          onSave={async (edited) => {
            setAnalysis(await bundle!.updateAnalysis.execute(edited));
            setIsEditing(false);
          }}
          onCancel={() => setIsEditing(false)}
        />
      </View>
    );
  }

  const date = analysis ? new Date(analysis.date) : null;
  const sections = Object.entries(LAB_VALUE_CATEGORIES)
    .map(([category, keys]) => ({
      category,
      markers: keys.flatMap((key) => {
        const read = analysis?.[key] as LabValue | null | undefined;
        return read?.value == null
          ? []
          : [{ key, value: read.value, unit: read.unit }];
      }),
    }))
    .filter(({ markers }) => markers.length > 0);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScreenHeader
        title={t.analysis.detailTitle}
        subtitle={date?.toLocaleDateString(t.locale, { dateStyle: "long" })}
        onBack={() => router.back()}
        right={
          analysis ? (
            <Pressable
              onPress={() => setIsEditing(true)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={t.common.edit}
            >
              <Ionicons
                name="pencil-outline"
                size={22}
                color={colors.primary}
              />
            </Pressable>
          ) : undefined
        }
      />
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing[8] }}
        showsVerticalScrollIndicator={false}
      >
        {(error || analysis === null) && (
          <View style={styles.block}>
            <Banner kind="error">{error ?? t.analysis.notFound}</Banner>
          </View>
        )}
        {analysis === undefined && !error && (
          <ActivityIndicator color={colors.primary} />
        )}
        {date &&
          sections.map(({ category, markers }) => (
            <ListSection key={category} title={t.lab.category(category)}>
              {markers.map(({ key, value, unit }, index) => {
                const range = getRange?.(key, date);
                return (
                  <View
                    key={key}
                    style={[
                      styles.row,
                      index < markers.length - 1 && styles.divider,
                    ]}
                  >
                    <View style={styles.label}>
                      <Text style={styles.name}>{t.lab.name(key)}</Text>
                      {range && (
                        <Text style={[typography.caption, styles.range]}>
                          {t.analysis.range(
                            `${range.min} – ${range.max} ${
                              LAB_VALUE_UNITS[key] ?? ""
                            }`
                          )}
                        </Text>
                      )}
                    </View>
                    <Text
                      style={
                        range && isOutOfRange(value, range)
                          ? typography.valueAlert
                          : typography.value
                      }
                    >
                      {value.toLocaleString(t.locale, {
                        maximumFractionDigits: 3,
                      })}{" "}
                      <Text style={styles.unit}>
                        {unit || LAB_VALUE_UNITS[key]}
                      </Text>
                    </Text>
                  </View>
                );
              })}
            </ListSection>
          ))}
        {analysis && (
          <View style={styles.block}>
            <PrimaryButton variant="danger" size="lg" onPress={confirmRemoval}>
              {t.analysis.deleteAction}
            </PrimaryButton>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  block: { padding: spacing[4] },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    paddingHorizontal: spacing[4],
    paddingVertical: 14,
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  label: { flex: 1 },
  name: { fontSize: 14, fontWeight: "500", lineHeight: 20, color: colors.text },
  range: { color: colors.textBody, marginTop: 2 },
  unit: { fontSize: 11, fontWeight: "500", color: colors.textBody },
});
