import {
  ANALYSIS_STEP_LABEL,
  IMAGE_TEXT_STEP_LABEL,
  OnDeviceOcrService,
  PDF_TEXT_STEP_LABEL,
  TEXT_STEP_DELAY_MS,
} from "../OnDeviceOcrService";
import { InMemoryTextExtractor } from "../InMemoryTextExtractor";
import { InMemoryOnePassEngine } from "../InMemoryOnePassEngine";
import {
  AgentEventBus,
  AgentEvent,
} from "../../../application/agents/AgentEventBus";
import {
  OnePassPageResult,
  OnePassSlotResult,
} from "../../../ports/services/OnePassEngine";
import { AnalyzePdfUseCase } from "../../../domain/usecases/AnalyzePdfUseCase";
import { InMemoryBiologicalAnalysisRepository } from "../../repositories/InMemoryBiologicalAnalysisRepository";
import { LabValue } from "../../../domain/entities/BiologicalAnalysis";

jest.mock("uuid", () => ({
  v4: jest.fn().mockReturnValue("mocked-uuid"),
}));

const makeSlot = (
  overrides: Partial<OnePassSlotResult> = {}
): OnePassSlotResult => ({
  analyteId: null,
  name: "",
  value: "",
  unit: "",
  low: "",
  high: "",
  previous: "",
  previousDate: "",
  score: 1,
  ...overrides,
});

const makePage = (
  overrides: Partial<OnePassPageResult> = {}
): OnePassPageResult => ({
  pageIndex: 0,
  documentDate: null,
  results: [],
  ...overrides,
});

const makeTwoPageDocument = (): OnePassPageResult[] => [
  makePage({
    pageIndex: 0,
    documentDate: null,
    results: [
      makeSlot({ analyteId: "hemoglobin", value: "14,5", unit: "g/dL" }),
      makeSlot({ analyteId: "glucose", value: "5,5", unit: "mmol/L" }),
      makeSlot({ analyteId: "crp", value: "< 5", unit: "mg/L" }),
      makeSlot({ analyteId: "rdw", value: "12,5", unit: "%" }),
    ],
  }),
  makePage({
    pageIndex: 1,
    documentDate: "12/03/2024",
    results: [
      makeSlot({ analyteId: "tsh", value: "2,5", unit: "mUI/L" }),
      makeSlot({ analyteId: "ferritin", value: "80", unit: "µg/L" }),
    ],
  }),
];

const makeExtractor = (pageCount: number) =>
  new InMemoryTextExtractor(
    Array.from({ length: pageCount }, () => ({
      width: 100,
      height: 100,
      words: [],
    }))
  );

const makeService = (
  pages: OnePassPageResult[],
  options?: ConstructorParameters<typeof OnDeviceOcrService>[2]
) =>
  new OnDeviceOcrService(
    makeExtractor(pages.length),
    new InMemoryOnePassEngine(pages),
    options
  );

const recordSteps = (bus: AgentEventBus): string[] => {
  const steps: string[] = [];
  bus.on((event) => {
    if (event.type.startsWith("step.")) {
      steps.push(`${event.type}:${(event as { label: string }).label}`);
    }
  });
  return steps;
};

describe("OnDeviceOcrService", () => {
  const pdfPath = "file://report.pdf";

  it("produces an OcrResult from a multi-page document, without network", async () => {
    // Given
    const service = makeService(makeTwoPageDocument());

    // When
    const result = await service.extractDataFromPdf(pdfPath);

    // Then
    expect(result.extractedDate).toEqual(new Date(2024, 2, 12));
    expect(result["Hémoglobine"]).toEqual({ value: 14.5, unit: "g/dL" });
    expect(result["Glycémie"]).toEqual({ value: 0.99, unit: "g/l" });
    expect(result["Protéine C Reactive"]).toEqual({ value: 5, unit: "mg/L" });
    expect(result["TSH"]).toEqual({ value: 2.5, unit: "mUI/L" });
    expect(result["Ferritine"]).toEqual({ value: 80, unit: "μg/L" });
    // hors liste : conservé en avertissement, pas stocké
    expect(result["rdw"]).toBeUndefined();
    expect(result.warnings).toEqual([
      {
        code: "comparator",
        labKey: "Protéine C Reactive",
        rawValue: "< 5",
        value: 5,
      },
      { code: "outOfList", name: "rdw", printed: "12,5 %" },
    ]);
    expect(result.confidence).toMatchObject({
      Hémoglobine: "high",
      "Protéine C Reactive": "medium",
    });
  });

  it("reads the text of every page, then runs the model on each", async () => {
    // Given
    const extractor = makeExtractor(2);
    const engine = new InMemoryOnePassEngine(makeTwoPageDocument());
    const service = new OnDeviceOcrService(extractor, engine);

    // When
    await service.extractDataFromPdf(pdfPath);

    // Then
    expect(extractor.calls.map((c) => c.pageIndex)).toEqual([0, 1]);
    expect(engine.calls).toEqual([0, 1]);
  });

  it("prefills today's date when the model reads no collection date", async () => {
    // Given
    const today = new Date(2026, 11, 27);
    const pages = [
      makePage({
        results: [
          makeSlot({ analyteId: "hemoglobin", value: "14,5", unit: "g/dL" }),
        ],
      }),
    ];
    const service = makeService(pages, { now: () => today });

    // When
    const result = await service.extractDataFromPdf(pdfPath);

    // Then
    expect(result.extractedDate).toEqual(today);
    expect(result.warnings).toEqual([{ code: "missingDate" }]);
  });

  it("prefills today's date when the read date is invalid", async () => {
    // Given
    const today = new Date(2026, 11, 27);
    const pages = [makePage({ documentDate: "99/99/9999" })];
    const service = makeService(pages, { now: () => today });

    // When
    const result = await service.extractDataFromPdf(pdfPath);

    // Then
    expect(result.extractedDate).toEqual(today);
    expect(result.warnings?.[0]).toEqual({
      code: "unreadableDate",
      rawDate: "99/99/9999",
    });
  });

  it("lists the categories without any extracted value", async () => {
    // Given
    const pages = [
      makePage({
        results: [
          makeSlot({ analyteId: "hemoglobin", value: "14,5", unit: "g/dL" }),
        ],
      }),
    ];
    const service = makeService(pages);

    // When
    const result = await service.extractDataFromPdf(pdfPath);

    // Then
    expect(result.missingCategories).toEqual([
      "Biochimie & Enzymologie",
      "Vitamines",
      "Autres Marqueurs",
    ]);
  });

  it("announces only the analysis when the text is read quickly", async () => {
    // Given
    const bus = new AgentEventBus();
    const steps = recordSteps(bus);
    const service = makeService(makeTwoPageDocument(), { eventBus: bus });

    // When
    await service.extractDataFromPdf(pdfPath);

    // Then
    expect(steps).toEqual([
      `step.started:${ANALYSIS_STEP_LABEL}`,
      `step.completed:${ANALYSIS_STEP_LABEL}`,
    ]);
  });

  it.each([
    ["file://report.pdf", PDF_TEXT_STEP_LABEL],
    ["file://photo.JPG", IMAGE_TEXT_STEP_LABEL],
  ])("announces a slow text reading of %s", async (uri, label) => {
    // Given
    jest.useFakeTimers();
    const extractor = makeExtractor(1);
    const readPage = extractor.extractPage.bind(extractor);
    jest
      .spyOn(extractor, "extractPage")
      .mockImplementation(
        (...args) =>
          new Promise((resolve) =>
            setTimeout(() => resolve(readPage(...args)), TEXT_STEP_DELAY_MS * 2)
          )
      );
    const bus = new AgentEventBus();
    const steps = recordSteps(bus);
    const service = new OnDeviceOcrService(
      extractor,
      new InMemoryOnePassEngine([makePage()]),
      { eventBus: bus }
    );

    // When
    const extraction = service.extractDataFromPdf(uri);
    await jest.advanceTimersByTimeAsync(TEXT_STEP_DELAY_MS * 2);
    await extraction;
    jest.useRealTimers();

    // Then
    expect(steps.slice(0, 2)).toEqual([
      `step.started:${label}`,
      `step.completed:${label}`,
    ]);
  });

  it("emits one value.extracted event per stored value", async () => {
    // Given
    const bus = new AgentEventBus();
    const extracted: string[] = [];
    bus.on((event) => {
      if (event.type === "value.extracted") extracted.push(event.labKey);
    });
    const service = makeService(makeTwoPageDocument(), { eventBus: bus });

    // When
    await service.extractDataFromPdf(pdfPath);

    // Then
    expect(extracted).toEqual([
      "Hémoglobine",
      "Glycémie",
      "Protéine C Reactive",
      "TSH",
      "Ferritine",
    ]);
  });

  it("bridges bus events to the legacy ProgressProcessor", async () => {
    // Given
    const service = makeService(makeTwoPageDocument());
    const processor = { onStepStarted: jest.fn(), onStepCompleted: jest.fn() };

    // When
    await service.extractDataFromPdf(pdfPath, processor);

    // Then
    expect(processor.onStepStarted).toHaveBeenCalledWith(ANALYSIS_STEP_LABEL);
    expect(processor.onStepCompleted).toHaveBeenCalledWith(ANALYSIS_STEP_LABEL);
  });

  it.each([
    [new Error("engine exploded"), "engine exploded"],
    ["string failure", "string failure"],
    [{ code: 42 }, '{"code":42}'],
  ])("reports and propagates a model failure (%s)", async (thrown, message) => {
    // Given
    const engine = new InMemoryOnePassEngine([makePage()]);
    jest.spyOn(engine, "readPage").mockRejectedValue(thrown);
    const bus = new AgentEventBus();
    const events: AgentEvent[] = [];
    bus.on((event) => events.push(event));
    const service = new OnDeviceOcrService(makeExtractor(1), engine, {
      eventBus: bus,
    });

    // When / Then
    await expect(service.extractDataFromPdf(pdfPath)).rejects.toBe(thrown);
    expect(events.find((e) => e.type === "step.failed")).toMatchObject({
      stepId: "analyze",
      error: message,
    });
  });
});

describe("AnalyzePdfUseCase with OnDeviceOcrService (phase 3 exit criterion)", () => {
  const pdfPath = "file://report.pdf";

  it("produces a valid BiologicalAnalysis from a PDF, without network", async () => {
    // Given
    const ocrService = makeService(makeTwoPageDocument());
    const repository = new InMemoryBiologicalAnalysisRepository();
    const useCase = new AnalyzePdfUseCase(ocrService, repository);

    // When
    const analysis = await useCase.execute(pdfPath);

    // Then
    expect(analysis.id).toBe("mocked-uuid");
    expect(analysis.date).toEqual(new Date(2024, 2, 12));
    expect(analysis.pdfSource).toBe(pdfPath);
    expect(analysis["Hémoglobine"]).toEqual({ value: 14.5, unit: "g/dL" });
    expect(analysis["Glycémie"]).toEqual({ value: 0.99, unit: "g/l" });

    const saved = await repository.getById("mocked-uuid");
    expect(saved).toEqual(analysis);
  });

  it("extracts without saving, then saves after verification", async () => {
    // Given
    const ocrService = makeService(makeTwoPageDocument());
    const repository = new InMemoryBiologicalAnalysisRepository();
    const useCase = new AnalyzePdfUseCase(ocrService, repository);

    // When
    const pending = await useCase.extract(pdfPath);

    // Then: rien n'est enregistré avant la vérification
    expect(await repository.getById("mocked-uuid")).toBeNull();
    expect(pending.analysis.date).toEqual(new Date(2024, 2, 12));
    expect(pending.confidence).toMatchObject({
      Hémoglobine: "high",
      "Protéine C Reactive": "medium",
    });
    expect(pending.warnings.length).toBeGreaterThan(0);

    // When: l'utilisateur corrige une case douteuse puis enregistre
    const corrected = {
      ...pending.analysis,
      "Protéine C Reactive": { value: 3.2, unit: "mg/L" } as LabValue,
    };
    await useCase.save(corrected);

    // Then
    const saved = await repository.getById("mocked-uuid");
    expect(saved?.["Protéine C Reactive"]).toEqual({
      value: 3.2,
      unit: "mg/L",
    });
  });
});
