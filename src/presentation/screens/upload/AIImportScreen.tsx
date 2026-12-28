import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { StackNavigationProp } from "@react-navigation/stack";
import { UploadStackParamList } from "../../../types/navigation";
import {
  AnalyzePdfUseCase,
  PendingAnalysis,
} from "../../../domain/usecases/AnalyzePdfUseCase";
import { GetReferenceRangeUseCase } from "../../../domain/usecases/GetReferenceRangeUseCase";
import { ScreenLayout } from "../../components/ScreenLayout";
import { AnalysisEditModal } from "../../components/AnalysisEditModal";
import { Ionicons } from "@expo/vector-icons";
import {
  useAnalysisProgress,
  AnalysisStep,
} from "../../hooks/useAnalysisProgress";
import { ModelSource } from "../../../ports/services/ModelSource";

type AIImportScreenProps = {
  navigation: StackNavigationProp<UploadStackParamList, "AIImportScreen">;
  analyzePdfUseCase: AnalyzePdfUseCase;
  getReferenceRangeUseCase: GetReferenceRangeUseCase;
  modelSource: ModelSource;
};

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

export const AIImportScreen: React.FC<AIImportScreenProps> = ({
  analyzePdfUseCase,
  getReferenceRangeUseCase,
  modelSource,
}) => {
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<PendingAnalysis | null>(
    null
  );
  const hasModel = useHasModel(modelSource);
  const { steps, reset } = useAnalysisProgress(analyzePdfUseCase.getEventBus());
  const canImport = hasModel === true && !isAnalyzing;

  const pickAndProcess = async (
    pickDocument: () => Promise<string | null>
  ): Promise<void> => {
    if (!canImport) return;
    setIsAnalyzing(true);
    reset();
    try {
      const uri = await pickDocument();
      if (uri) await extractDocument(uri, analyzePdfUseCase);
    } catch (err) {
      handleDocumentProcessingError(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const selectPdfDocument = async (): Promise<string | null> => {
    const result = await DocumentPicker.getDocumentAsync({
      type: "application/pdf",
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }

    return result.assets[0].uri;
  };

  const selectPhoto = async (): Promise<string | null> => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 1,
    });
    return result.canceled ? null : result.assets[0].uri;
  };

  /**
   * Extraction seule : le résultat passe par l'écran de vérification
   * (AnalysisEditModal) avant tout enregistrement.
   */
  const extractDocument = async (
    uri: string,
    useCase: AnalyzePdfUseCase
  ): Promise<void> => {
    try {
      const pending = await useCase.extract(uri);
      setPendingImport(pending);
    } finally {
      useCase.removeProcessingListeners();
    }
  };

  const handleImportSaved = (): void => {
    setPendingImport(null);
    setSuccessMessage("Analysis extracted and saved successfully");
    setTimeout(() => setSuccessMessage(null), 5000);
  };

  /* eslint-disable @typescript-eslint/no-explicit-any */
  /* eslint-disable @typescript-eslint/no-unused-vars */
  const handleDocumentProcessingError = (err: any): void => {
    Alert.alert("Error", "Failed to read the document. Please check the logs.");
  };

  return (
    <ScreenLayout scrollable={false}>
      <View style={styles.contentWrapper}>
        <Text style={styles.description}>
          Choose a PDF or a photo of your lab report. It is read on your device
          and never sent anywhere; you verify the values before saving.
        </Text>

        {successMessage && (
          <View style={styles.successContainer}>
            <Text style={styles.successText}>{successMessage}</Text>
          </View>
        )}

        {hasModel === false && (
          <View style={styles.modelContainer}>
            <Text style={styles.modelText}>
              The reading model is not included in this version yet. You can
              enter your results manually.
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.uploadButton, !canImport && styles.disabledButton]}
          onPress={() => pickAndProcess(selectPdfDocument)}
          disabled={!canImport}
        >
          {isAnalyzing ? (
            <ActivityIndicator
              size="small"
              color="#ffffff"
              style={styles.buttonSpinner}
            />
          ) : (
            <Text style={styles.uploadButtonText}>Select a PDF</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.secondaryButton, !canImport && styles.disabledButton]}
          onPress={() => pickAndProcess(selectPhoto)}
          disabled={!canImport}
        >
          <Text style={styles.uploadButtonText}>Choose a photo</Text>
        </TouchableOpacity>

        {isAnalyzing && steps.length > 0 && (
          <ProcessingStepsIndicator steps={steps} />
        )}
      </View>

      {pendingImport && (
        <AnalysisEditModal
          visible={true}
          analysis={pendingImport.analysis}
          title="Verify import"
          getReferenceRangeUseCase={getReferenceRangeUseCase}
          doubtfulKeys={pendingImport.doubtfulKeys}
          warnings={pendingImport.warnings}
          onSave={async (analysis) => {
            await analyzePdfUseCase.save(analysis);
          }}
          onSaved={handleImportSaved}
          onClose={() => setPendingImport(null)}
        />
      )}
    </ScreenLayout>
  );
};

const ProcessingStepsIndicator = ({ steps }: { steps: AnalysisStep[] }) => (
  <View style={styles.processingStepsContainer}>
    {steps.map(({ label, status }) => (
      <View key={label} style={styles.processingStepRow}>
        {status === "completed" ? (
          <Ionicons name="checkmark-circle" size={24} color="#00d97e" />
        ) : status === "failed" ? (
          <Ionicons name="alert-circle" size={24} color="#e63757" />
        ) : (
          <ActivityIndicator size="small" color="#2c7be5" />
        )}
        <Text
          style={[
            styles.processingStepText,
            status === "completed" && styles.completedStepText,
            status === "in_progress" && styles.activeStepText,
            status === "failed" && styles.failedStepText,
          ]}
        >
          {label}
        </Text>
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create({
  contentWrapper: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    paddingTop: 40,
  },
  description: {
    fontSize: 16,
    color: "#5a7184",
    textAlign: "center",
    marginBottom: 30,
    lineHeight: 22,
  },
  uploadButton: {
    backgroundColor: "#2c7be5",
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minWidth: 200,
  },
  disabledButton: {
    backgroundColor: "#a0c7f0",
  },
  uploadButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
    textAlign: "center",
  },
  buttonSpinner: {
    marginRight: 10,
  },
  secondaryButton: {
    backgroundColor: "#2c7be5",
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 8,
    alignItems: "center",
    minWidth: 200,
    marginTop: 12,
  },
  modelContainer: {
    backgroundColor: "white",
    borderRadius: 8,
    padding: 15,
    marginBottom: 20,
    width: "100%",
    alignItems: "center",
  },
  modelText: {
    color: "#5a7184",
    fontSize: 14,
    textAlign: "center",
    marginTop: 5,
  },
  successContainer: {
    backgroundColor: "rgba(0, 217, 126, 0.1)",
    borderColor: "#00d97e",
    borderWidth: 1,
    borderRadius: 8,
    padding: 15,
    marginBottom: 20,
    width: "100%",
    alignItems: "center",
  },
  successText: {
    color: "#00a86b",
    fontSize: 14,
    textAlign: "center",
    marginBottom: 5,
  },
  processingStepsContainer: {
    marginTop: 20,
    width: "100%",
    backgroundColor: "white",
    borderRadius: 10,
    padding: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  processingStepRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 6,
  },
  processingStepText: {
    marginLeft: 10,
    fontSize: 14,
    color: "#95aac9",
  },
  completedStepText: {
    color: "#00d97e",
    fontWeight: "500",
  },
  activeStepText: {
    color: "#2c7be5",
    fontWeight: "bold",
  },
  failedStepText: {
    color: "#e63757",
    fontWeight: "600",
  },
});
