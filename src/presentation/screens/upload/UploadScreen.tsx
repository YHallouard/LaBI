import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { v4 as uuidv4 } from "uuid";
import { StackNavigationProp } from "@react-navigation/stack";
import { UploadStackParamList } from "../../../types/navigation";
import { CreateAnalysisUseCase } from "../../../domain/usecases/CreateAnalysisUseCase";
import { GetReferenceRangeUseCase } from "../../../domain/usecases/GetReferenceRangeUseCase";
import { createEmptyBiologicalAnalysis } from "../../../domain/entities/BiologicalAnalysis";
import { ScreenLayout } from "../../components/ScreenLayout";
import { ChoiceCard } from "../../components/ChoiceCard";
import { AnalysisEditModal } from "../../components/AnalysisEditModal";
import { colorPalette } from "../../../config/themes";
import { useLanguage } from "../../i18n";

type UploadScreenProps = {
  navigation: StackNavigationProp<UploadStackParamList, "UploadScreen">;
  createAnalysisUseCase: CreateAnalysisUseCase;
  getReferenceRangeUseCase: GetReferenceRangeUseCase;
};

export const UploadScreen: React.FC<UploadScreenProps> = ({
  navigation,
  createAnalysisUseCase,
  getReferenceRangeUseCase,
}) => {
  const { t } = useLanguage();

  const [showManualModal, setShowManualModal] = useState(false);
  const [emptyAnalysis] = useState(() => createEmptyBiologicalAnalysis(uuidv4));

  return (
    <ScreenLayout scrollable={false}>
      <View style={styles.container}>
        <Text style={styles.heading}>{t.upload.heading}</Text>
        <Text style={styles.subheading}>{t.upload.subheading}</Text>

        <ChoiceCard
          title={t.upload.aiTitle}
          subtitle={t.upload.aiSubtitle}
          iconName="sparkles"
          iconColor={colorPalette.primary.main}
          badge={t.upload.recommended}
          hint={t.upload.onDevice}
          onPress={() => navigation.navigate("AIImportScreen")}
        />

        <ChoiceCard
          title={t.upload.manualTitle}
          subtitle={t.upload.manualSubtitle}
          iconName="create-outline"
          iconColor={colorPalette.secondary.main}
          hint={t.upload.fullControl}
          onPress={() => setShowManualModal(true)}
        />

        <Text style={styles.footer}>{t.upload.footer}</Text>
      </View>

      <AnalysisEditModal
        visible={showManualModal}
        analysis={emptyAnalysis}
        title={t.upload.enterManually}
        getReferenceRangeUseCase={getReferenceRangeUseCase}
        onSave={(analysis) => createAnalysisUseCase.execute(analysis)}
        onSaved={() => {
          setShowManualModal(false);
          navigation.navigate("UploadScreen");
        }}
        onClose={() => setShowManualModal(false)}
      />
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    paddingBottom: 40,
  },
  heading: {
    fontSize: 24,
    fontWeight: "700",
    color: colorPalette.neutral.main,
    textAlign: "center",
    marginBottom: 8,
    paddingHorizontal: 20,
  },
  subheading: {
    fontSize: 15,
    color: colorPalette.neutral.light,
    textAlign: "center",
    marginBottom: 32,
    paddingHorizontal: 20,
  },
  footer: {
    fontSize: 12,
    color: colorPalette.neutral.light,
    textAlign: "center",
    marginTop: 24,
    paddingHorizontal: 20,
  },
});
