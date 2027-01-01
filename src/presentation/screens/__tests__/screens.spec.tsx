import React from "react";
import { Alert } from "react-native";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import type { BiologicalAnalysis } from "../../../domain/entities/BiologicalAnalysis";
import { en } from "../../i18n/en";
import { AnalysisScreen } from "../analyses/AnalysisScreen";
import { ChartScreen } from "../charts/ChartScreen";
import { SearchScreen } from "../charts/SearchScreen";
import { AllAnalysesScreen } from "../home/AllAnalysesScreen";
import { HomeScreen } from "../home/HomeScreen";
import { AIImportScreen } from "../upload/AIImportScreen";
import { ManualImportScreen } from "../upload/ManualImportScreen";
import { UploadScreen, UploadTabScreen } from "../upload/UploadScreen";

const KEY = "Hématocrite";
const NAME = "Hematocrit";
const mockAnalysis: BiologicalAnalysis = {
  id: "a1",
  date: new Date(),
  [KEY]: { value: 60, unit: "%" },
};

const createMockBundle = () => ({
  getAnalyses: { execute: jest.fn(async () => [mockAnalysis]) },
  getAnalysisById: { execute: jest.fn(async () => mockAnalysis) },
  updateAnalysis: { execute: jest.fn(async (a: BiologicalAnalysis) => a) },
  createAnalysis: { execute: jest.fn(async (a: BiologicalAnalysis) => a) },
  deleteAnalysis: { execute: jest.fn(async () => undefined) },
  getReferenceRangeUseCase: {
    initialize: jest.fn(async () => undefined),
    execute: jest.fn(() => ({ min: 40, max: 50 })),
  },
  getPinnedMetricsUseCase: { execute: jest.fn(async () => [KEY]) },
  savePinnedMetricsUseCase: { execute: jest.fn(async () => undefined) },
  retrieveUserProfileUseCase: {
    execute: jest.fn(async () => ({
      firstName: "Ada",
      name: "Ada L",
      gender: "female",
    })),
  },
  calculateHealthMagnitudeUseCase: {
    execute: jest.fn(async () => [{ date: new Date(), magnitude: 0.31 }]),
  },
  getUserAgeUseCase: { execute: jest.fn(() => 36) },
  modelSource: { getModel: jest.fn(async (): Promise<unknown> => ({})) },
  analyzePdfUseCase: {
    getEventBus: () => undefined,
    removeProcessingListeners: jest.fn(),
    extract: jest.fn(
      async (): Promise<unknown> => ({
        analysis: mockAnalysis,
        confidence: { [KEY]: "medium" },
        warnings: [],
      })
    ),
    save: jest.fn(async () => undefined),
  },
});
let mockBundle: ReturnType<typeof createMockBundle>;
jest.mock("../../contexts/UseCasesContext", () => ({
  useUseCases: () => ({ bundle: mockBundle }),
}));

const show = async (element: React.ReactElement) => {
  render(element);
  await act(async () => undefined);
};
const press = (text: string) =>
  act(async () => fireEvent.press(screen.getByText(text)));

beforeEach(() => {
  jest.clearAllMocks();
  mockBundle = createMockBundle();
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: "a1" });
  jest.spyOn(console, "error").mockImplementation();
});
afterEach(() => jest.restoreAllMocks());

describe("HomeScreen", () => {
  it("explains the balance indicator", async () => {
    await show(<HomeScreen />);
    expect(screen.queryByText(en.balance.infoTitle)).toBeNull();
    await press(en.balance.title);
    expect(screen.getByText(en.balance.infoTitle)).toBeTruthy();
    expect(screen.getByText(en.balance.infoDetail)).toBeTruthy();
  });

  it("shows the profile and unpins a chart", async () => {
    await show(<HomeScreen />);
    expect(screen.getByText("Ada")).toBeTruthy();
    await act(async () =>
      fireEvent.press(screen.getByLabelText(en.charts.unpinMarker(NAME)))
    );
    expect(mockBundle.savePinnedMetricsUseCase.execute).toHaveBeenCalledWith(
      []
    );
  });

  it("invites to import a first report", async () => {
    mockBundle.getAnalyses.execute.mockResolvedValue([]);
    await show(<HomeScreen />);
    await press(en.home.importReport);
    expect(router.push).toHaveBeenCalledWith("/upload");
  });

  it("says when the data cannot be read", async () => {
    mockBundle.getAnalyses.execute.mockRejectedValue(new Error("locked"));
    await show(<HomeScreen />);
    expect(screen.getByText(en.charts.loadError)).toBeTruthy();
  });
});

describe("ChartScreen", () => {
  it("changes the period inside the page and explains a marker", async () => {
    mockBundle.getAnalyses.execute.mockResolvedValue([
      { ...mockAnalysis, date: new Date(2001, 0, 1) },
    ]);
    await show(<ChartScreen />);
    expect(screen.getByText(en.charts.noDataTitle)).toBeTruthy();
    await press(en.charts.ranges.Tout);
    await press(NAME);
    expect(screen.getByText(en.charts.aboutMarker)).toBeTruthy();
  });
});

describe("SearchScreen", () => {
  it("shows the markers that match", async () => {
    await show(<SearchScreen />);
    expect(screen.getByText(en.search.hintTitle)).toBeTruthy();
    const field = screen.getByPlaceholderText(en.search.placeholder);
    fireEvent.changeText(field, "hemato");
    expect(screen.getByText(NAME)).toBeTruthy();
    fireEvent.changeText(field, "zzz");
    expect(screen.getByText(en.search.noResults)).toBeTruthy();
    fireEvent.press(screen.getByLabelText(en.search.clear));
    expect(screen.getByText(en.search.hintTitle)).toBeTruthy();
  });
});

describe("AllAnalysesScreen", () => {
  it("counts the values outside the profile's range", async () => {
    await show(<AllAnalysesScreen />);
    await press(en.analysis.outOfRange(1));
    expect(router.push).toHaveBeenCalledWith("/analyses/a1");
  });
});

describe("AnalysisScreen", () => {
  it("saves a correction and shows it", async () => {
    await show(<AnalysisScreen />);
    await act(async () =>
      fireEvent.press(screen.getByLabelText(en.common.edit))
    );
    fireEvent.changeText(screen.getByTestId(`value-${KEY}`), "44");
    await press(en.common.save);
    expect(mockBundle.updateAnalysis.execute).toHaveBeenCalledWith(
      expect.objectContaining({ id: "a1", [KEY]: { value: 44, unit: "%" } })
    );
    expect(screen.getByText(/^44/)).toBeTruthy();
  });

  it("asks before deleting", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation();
    await show(<AnalysisScreen />);
    await press(en.analysis.deleteAction);
    expect(mockBundle.deleteAnalysis.execute).not.toHaveBeenCalled();
    await act(async () => alert.mock.calls[0][2]?.[1].onPress?.());
    expect(mockBundle.deleteAnalysis.execute).toHaveBeenCalledWith("a1");
    expect(router.back).toHaveBeenCalled();
  });
});

describe("imports", () => {
  it.each([UploadScreen, UploadTabScreen])(
    "offers both imports",
    async (Screen) => {
      await show(<Screen />);
      await press(en.upload.aiTitle);
      await press(en.upload.manualTitle);
      expect(jest.mocked(router.push).mock.calls).toEqual([
        ["/upload/ai-import"],
        ["/upload/manual"],
      ]);
    }
  );

  it("creates a report by hand", async () => {
    await show(<ManualImportScreen />);
    fireEvent.changeText(screen.getByTestId(`value-${KEY}`), "45");
    await press(en.common.save);
    expect(mockBundle.createAnalysis.execute).toHaveBeenCalledWith(
      expect.objectContaining({ [KEY]: { value: 45, unit: "%" } })
    );
    expect(router.dismissTo).toHaveBeenCalledWith("/");
  });

  const pickPdf = () =>
    jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValue({
      canceled: false,
      assets: [{ uri: "file://a.pdf", name: "a.pdf", lastModified: 0 }],
    } as never);

  it("reads a PDF, then saves it only once verified", async () => {
    pickPdf();
    await show(<AIImportScreen />);
    await press(en.upload.selectPdf);
    expect(screen.getByTestId("confidence-medium")).toBeTruthy();
    expect(mockBundle.analyzePdfUseCase.save).not.toHaveBeenCalled();
    await press(en.common.save);
    expect(mockBundle.analyzePdfUseCase.save).toHaveBeenCalledWith(
      expect.objectContaining({ id: "a1" })
    );
    expect(router.dismissTo).toHaveBeenCalledWith("/");
  });

  it("reads a photo", async () => {
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({
      canceled: false,
      assets: [{ uri: "file://a.jpg" }],
    } as never);
    await show(<AIImportScreen />);
    await press(en.upload.choosePhoto);
    expect(mockBundle.analyzePdfUseCase.extract).toHaveBeenCalledWith(
      "file://a.jpg"
    );
  });

  it("says when the document cannot be read", async () => {
    pickPdf();
    mockBundle.analyzePdfUseCase.extract.mockRejectedValue(new Error("bad"));
    await show(<AIImportScreen />);
    await press(en.upload.selectPdf);
    expect(screen.getByText(en.upload.readError)).toBeTruthy();
    expect(screen.getByText(en.upload.selectPdf)).toBeTruthy();
  });

  it("does not start without a model", async () => {
    mockBundle.modelSource.getModel.mockResolvedValue(null);
    await show(<AIImportScreen />);
    await waitFor(() =>
      expect(screen.getByText(en.upload.noModel)).toBeTruthy()
    );
    await press(en.upload.selectPdf);
    expect(DocumentPicker.getDocumentAsync).not.toHaveBeenCalled();
  });
});
