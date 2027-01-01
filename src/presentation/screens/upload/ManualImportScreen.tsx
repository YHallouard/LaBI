import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { colors, ModalGrabber } from "../../../design-system";
import { AnalysisForm } from "../../components/AnalysisForm";
import { useUseCases } from "../../contexts/UseCasesContext";
import { useLanguage } from "../../i18n";

export function ManualImportScreen() {
  const { t } = useLanguage();
  const router = useRouter();
  const { bundle } = useUseCases();
  const [blank] = useState(() => ({ id: "", date: new Date() }));

  return (
    <View style={styles.root}>
      <ModalGrabber />
      <AnalysisForm
        title={t.analysis.newTitle}
        subtitle={t.analysis.manualEntry}
        analysis={blank}
        onSave={async (analysis) => {
          await bundle!.createAnalysis.execute(analysis);
          router.dismissTo("/");
        }}
        onCancel={() => router.back()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
