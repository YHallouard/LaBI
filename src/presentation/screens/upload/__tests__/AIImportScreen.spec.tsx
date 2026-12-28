import React from "react";
import { render, fireEvent, waitFor, act } from "@testing-library/react-native";
import { AIImportScreen } from "../AIImportScreen";
import {
  AnalyzePdfUseCase,
  PendingAnalysis,
} from "../../../../domain/usecases/AnalyzePdfUseCase";
import { GetReferenceRangeUseCase } from "../../../../domain/usecases/GetReferenceRangeUseCase";
import { InMemoryModelSource } from "../../../../adapters/services/InMemoryModelSource";

jest.mock("expo-document-picker", () => ({
  getDocumentAsync: jest.fn().mockResolvedValue({ canceled: true }),
}));

jest.mock("expo-image-picker", () => ({
  launchImageLibraryAsync: jest.fn().mockResolvedValue({
    canceled: false,
    assets: [{ uri: "file://photo.jpg" }],
  }),
}));

// Stub léger du modal de vérification : reproduce le contrat de
// AnalysisEditModal (onSave → onSaved → onClose) sans son poids.
jest.mock("../../../components/AnalysisEditModal", () => {
  const React = require("react");
  const { View, Text, TouchableOpacity } = require("react-native");
  return {
    AnalysisEditModal: (props: {
      title: string;
      analysis: unknown;
      warnings: string[];
      doubtfulKeys: string[];
      onSave: (analysis: unknown) => Promise<void>;
      onSaved?: (analysis: unknown) => void;
      onClose: () => void;
    }) => (
      <View testID="analysis-edit-modal">
        <Text testID="modal-title">{props.title}</Text>
        <Text testID="modal-warnings">{JSON.stringify(props.warnings)}</Text>
        <Text testID="modal-doubtful">
          {JSON.stringify(props.doubtfulKeys)}
        </Text>
        <TouchableOpacity
          testID="modal-save"
          onPress={async () => {
            await props.onSave(props.analysis);
            props.onSaved?.(props.analysis);
            props.onClose();
          }}
        >
          <Text>Save</Text>
        </TouchableOpacity>
        <TouchableOpacity testID="modal-close" onPress={props.onClose}>
          <Text>Close</Text>
        </TouchableOpacity>
      </View>
    ),
  };
});

const buildNavigation = () => ({
  navigate: jest.fn(),
  goBack: jest.fn(),
});

const makePendingImport = (): PendingAnalysis => ({
  analysis: {
    id: "analysis-1",
    date: new Date(2024, 2, 12),
    pdfSource: "file://report.pdf",
    Hémoglobine: { value: 14.5, unit: "g/dL" },
  },
  doubtfulKeys: ["Protéine C Reactive"],
  warnings: [
    "No collection date read on the document: today's date is prefilled — please verify",
  ],
});

const buildUseCase = (pending: PendingAnalysis) =>
  ({
    getEventBus: () => undefined,
    extract: jest.fn().mockResolvedValue(pending),
    save: jest.fn().mockResolvedValue(undefined),
    removeProcessingListeners: jest.fn(),
  } as unknown as AnalyzePdfUseCase);

const bundledModel = () =>
  new InMemoryModelSource({ modelPath: "/model.onnx", metaJson: "{}" });

const renderScreen = async (
  useCase: AnalyzePdfUseCase = buildUseCase(makePendingImport()),
  modelSource = bundledModel()
) => {
  const screen = render(
    <AIImportScreen
      navigation={buildNavigation() as any}
      analyzePdfUseCase={useCase}
      getReferenceRangeUseCase={{} as GetReferenceRangeUseCase}
      modelSource={modelSource}
    />
  );
  // le temps que l'écran sache si l'app embarque un modèle
  await act(async () => {});
  return screen;
};

describe("AIImportScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("explains that automatic import needs a model, and disables it", async () => {
    // Given
    const { getByText } = await renderScreen(
      undefined,
      new InMemoryModelSource()
    );

    // When
    fireEvent.press(getByText("Select a PDF"));

    // Then
    expect(getByText(/not included in this version/)).toBeTruthy();
    const DocumentPicker = require("expo-document-picker");
    expect(DocumentPicker.getDocumentAsync).not.toHaveBeenCalled();
  });

  it("reads a photo chosen from the library", async () => {
    // Given
    const useCase = buildUseCase(makePendingImport());
    const { getByText } = await renderScreen(useCase);

    // When
    fireEvent.press(getByText("Choose a photo"));

    // Then
    await waitFor(() =>
      expect(useCase.extract).toHaveBeenCalledWith("file://photo.jpg")
    );
  });

  describe("verification before saving", () => {
    const pickPdf = () => {
      const DocumentPicker = require("expo-document-picker");
      DocumentPicker.getDocumentAsync.mockResolvedValue({
        canceled: false,
        assets: [{ uri: "file://report.pdf" }],
      });
    };

    it("opens the verification modal after extraction, without saving", async () => {
      // Given
      pickPdf();
      const pending = makePendingImport();
      const useCase = buildUseCase(pending);
      const { getByText, getByTestId } = await renderScreen(useCase);

      // When
      fireEvent.press(getByText("Select a PDF"));

      // Then
      await waitFor(() =>
        expect(getByTestId("analysis-edit-modal")).toBeTruthy()
      );
      expect(useCase.extract).toHaveBeenCalledWith("file://report.pdf");
      expect(useCase.save).not.toHaveBeenCalled();
      expect(getByTestId("modal-title").props.children).toBe("Verify import");
      expect(getByTestId("modal-doubtful").props.children).toBe(
        JSON.stringify(pending.doubtfulKeys)
      );
      expect(getByTestId("modal-warnings").props.children).toBe(
        JSON.stringify(pending.warnings)
      );
    });

    it("saves through the use case when the verification is confirmed", async () => {
      // Given
      pickPdf();
      const pending = makePendingImport();
      const useCase = buildUseCase(pending);
      const { getByText, getByTestId } = await renderScreen(useCase);
      fireEvent.press(getByText("Select a PDF"));
      await waitFor(() =>
        expect(getByTestId("analysis-edit-modal")).toBeTruthy()
      );

      // When
      fireEvent.press(getByTestId("modal-save"));

      // Then
      await waitFor(() => expect(useCase.save).toHaveBeenCalled());
      expect(useCase.save).toHaveBeenCalledWith(pending.analysis);
      await waitFor(() =>
        expect(
          getByText("Analysis extracted and saved successfully")
        ).toBeTruthy()
      );
    });

    it("discards the import when the verification is cancelled", async () => {
      // Given
      pickPdf();
      const pending = makePendingImport();
      const useCase = buildUseCase(pending);
      const { getByText, getByTestId, queryByTestId } = await renderScreen(
        useCase
      );
      fireEvent.press(getByText("Select a PDF"));
      await waitFor(() =>
        expect(getByTestId("analysis-edit-modal")).toBeTruthy()
      );

      // When
      fireEvent.press(getByTestId("modal-close"));

      // Then
      await waitFor(() =>
        expect(queryByTestId("analysis-edit-modal")).toBeNull()
      );
      expect(useCase.save).not.toHaveBeenCalled();
    });
  });
});
