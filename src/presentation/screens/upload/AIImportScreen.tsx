import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { PendingAnalysis } from "../../../domain/usecases/AnalyzePdfUseCase";
import type { ModelSource } from "../../../ports/services/ModelSource";
import {
  Banner,
  colors,
  GlassCard,
  ModalGrabber,
  PrimaryButton,
  radii,
  ScreenHeader,
  spacing,
  typography,
} from "../../../design-system";
import { AnalysisForm } from "../../components/AnalysisForm";
import { useUseCases, UseCasesBundle } from "../../contexts/UseCasesContext";
import {
  AnalysisStep,
  useAnalysisProgress,
} from "../../hooks/useAnalysisProgress";
import { useLanguage } from "../../i18n";

/** `null` tant qu'on ne sait pas si l'app embarque un modèle. */
function useHasModel(modelSource: ModelSource): boolean | null {
  const [hasModel, setHasModel] = useState<boolean | null>(null);

  useEffect(() => {
    modelSource
      .getModel()
      .then((model) => setHasModel(model !== null))
      .catch(() => setHasModel(false));
  }, [modelSource]);

  return hasModel;
}

const selectPdf = async (): Promise<string | null> => {
  const result = await DocumentPicker.getDocumentAsync({
    type: "application/pdf",
    copyToCacheDirectory: true,
  });
  return result.canceled ? null : result.assets[0]?.uri ?? null;
};

const selectPhoto = async (): Promise<string | null> => {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 1,
  });
  return result.canceled ? null : result.assets[0]?.uri ?? null;
};

const STEP_ICONS = {
  completed: { name: "checkmark-circle", color: colors.successDeep },
  failed: { name: "alert-circle", color: colors.danger },
} as const;

function Steps({ steps }: { steps: AnalysisStep[] }) {
  const { t } = useLanguage();

  return (
    <GlassCard style={styles.steps}>
      {steps.length === 0 && <ActivityIndicator color={colors.primary} />}
      {steps.map(({ label, status }) => (
        <View key={label} style={styles.step}>
          {status === "in_progress" ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Ionicons {...STEP_ICONS[status]} size={20} />
          )}
          <Text style={typography.small}>{t.status(label)}</Text>
        </View>
      ))}
    </GlassCard>
  );
}

function AIImport({ bundle }: { bundle: UseCasesBundle }) {
  const { t } = useLanguage();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { analyzePdfUseCase, modelSource } = bundle;
  const hasModel = useHasModel(modelSource);
  const { steps, reset } = useAnalysisProgress(analyzePdfUseCase.getEventBus());
  const [isReading, setIsReading] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [pending, setPending] = useState<PendingAnalysis | null>(null);

  const read = async (select: () => Promise<string | null>) => {
    setHasFailed(false);
    try {
      const uri = await select();
      if (!uri) return;
      reset();
      setIsReading(true);
      // Rien n'est enregistré avant la vérification.
      setPending(await analyzePdfUseCase.extract(uri));
    } catch (error) {
      console.error("Failed to read the document", error);
      setHasFailed(true);
    } finally {
      analyzePdfUseCase.removeProcessingListeners();
      setIsReading(false);
    }
  };

  if (pending) {
    return (
      <AnalysisForm
        title={t.upload.verifyTitle}
        analysis={pending.analysis}
        confidence={pending.confidence}
        warnings={pending.warnings}
        onSave={async (analysis) => {
          await analyzePdfUseCase.save(analysis);
          router.dismissTo("/");
        }}
        onCancel={() => setPending(null)}
      />
    );
  }

  return (
    <>
      <ScreenHeader
        title={t.upload.aiTitle}
        subtitle={t.upload.importSubtitle}
        onBack={() => router.back()}
      />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: bottom + spacing[8] },
        ]}
      >
        {hasFailed && <Banner kind="error">{t.upload.readError}</Banner>}
        {hasModel === false && (
          <Banner kind="warning">{t.upload.noModel}</Banner>
        )}
        {isReading ? (
          <Steps steps={steps} />
        ) : (
          <View style={styles.zone}>
            <View style={styles.icon}>
              <Ionicons name="scan" size={26} color={colors.primary} />
            </View>
            <Text style={typography.lead}>{t.upload.selectTitle}</Text>
            <Text style={typography.small}>{t.upload.selectHint}</Text>
            <PrimaryButton
              size="lg"
              disabled={!hasModel}
              onPress={() => read(selectPdf)}
              style={styles.button}
            >
              {t.upload.selectPdf}
            </PrimaryButton>
            <PrimaryButton
              size="lg"
              disabled={!hasModel}
              onPress={() => read(selectPhoto)}
              style={styles.button}
            >
              {t.upload.choosePhoto}
            </PrimaryButton>
          </View>
        )}
      </ScrollView>
    </>
  );
}

export function AIImportScreen() {
  const { bundle } = useUseCases();

  return (
    <View style={styles.root}>
      <ModalGrabber />
      {bundle && <AIImport bundle={bundle} />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing[4], gap: spacing[3] },
  zone: {
    alignItems: "center",
    gap: spacing[3],
    paddingVertical: spacing[6],
    paddingHorizontal: spacing[5],
    backgroundColor: colors.bgBlue,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.primary,
    borderRadius: radii["2xl"],
  },
  icon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bgElevated,
  },
  button: { alignSelf: "stretch" },
  steps: { padding: spacing[4], gap: spacing[3] },
  step: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
});
