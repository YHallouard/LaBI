import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import type { BiologicalAnalysis } from "../../../domain/entities/BiologicalAnalysis";
import { AnalysisForm } from "../AnalysisForm";
import { en } from "../../i18n/en";

const mockRanges = {
  initialize: jest.fn(async () => undefined),
  execute: jest.fn(() => ({ min: 10, max: 20 })),
};
jest.mock("../../contexts/UseCasesContext", () => ({
  useUseCases: () => ({ bundle: { getReferenceRangeUseCase: mockRanges } }),
}));

const KEY = "Hématocrite";
const OTHER = "Hémoglobine";
const analysis: BiologicalAnalysis = {
  id: "a1",
  date: new Date(2026, 2, 4),
  pdfSource: "file://report.pdf",
  [KEY]: { value: 45, unit: "%" },
};

const renderForm = async (
  props: Partial<React.ComponentProps<typeof AnalysisForm>> = {}
) => {
  const onSave = jest.fn(async () => undefined);
  render(
    <AnalysisForm
      title="Verify"
      analysis={analysis}
      onSave={onSave}
      onCancel={jest.fn()}
      {...props}
    />
  );
  await act(async () => undefined);
  return onSave;
};
const type = (testID: string, text: string) =>
  fireEvent.changeText(screen.getByTestId(testID), text);
const save = () =>
  act(async () => fireEvent.press(screen.getByText(en.common.save)));

describe("AnalysisForm", () => {
  beforeEach(() => jest.spyOn(console, "error").mockImplementation());
  afterEach(() => jest.restoreAllMocks());

  it.each(["high", "medium", "low"] as const)(
    "shows a %s reading confidence",
    async (level) => {
      await renderForm({ confidence: { [KEY]: level } });
      expect(screen.getByTestId(`confidence-${level}`)).toBeTruthy();
      expect(screen.getByText(en.analysis.confidence[level])).toBeTruthy();
    }
  );

  it.each([
    [`value-${KEY}`, "46", "45"],
    [`unit-${KEY}`, "g/L", "%"],
  ])("drops the confidence once %s is corrected", async (field, text, read) => {
    await renderForm({ confidence: { [KEY]: "high" } });
    type(field, text);
    expect(screen.queryByTestId("confidence-high")).toBeNull();
    type(field, read);
    expect(screen.getByTestId("confidence-high")).toBeTruthy();
  });

  it("shows the reading warnings", async () => {
    await renderForm({
      warnings: [{ code: "missingUnit", labKey: OTHER, unit: "g/dL" }],
    });
    expect(screen.getByText(/Hemoglobin: no unit printed/)).toBeTruthy();
  });

  it("saves corrected values, units and a French decimal comma", async () => {
    const onSave = await renderForm();
    type(`value-${KEY}`, "42,5");
    type(`unit-${KEY}`, "L/L");
    await save();
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "a1",
        pdfSource: "file://report.pdf",
        date: analysis.date,
        [KEY]: { value: 42.5, unit: "L/L" },
      })
    );
  });

  it("erases a cleared value", async () => {
    const onSave = await renderForm();
    type(`value-${KEY}`, "");
    type(`value-${OTHER}`, "14");
    await save();
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        [KEY]: null,
        [OTHER]: expect.objectContaining({ value: 14 }),
      })
    );
  });

  it.each([
    ["", en.analysis.valueRequired],
    ["4.5.1", en.analysis.invalidValue("Hematocrit")],
  ])("refuses to save %p", async (text, message) => {
    const onSave = await renderForm();
    type(`value-${KEY}`, text);
    await save();
    expect(screen.getByText(message)).toBeTruthy();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("keeps the form when saving fails", async () => {
    await renderForm({
      onSave: jest.fn().mockRejectedValue(new Error("full")),
    });
    await save();
    expect(screen.getByText(en.analysis.saveError)).toBeTruthy();
    expect(screen.getByTestId(`value-${KEY}`).props.value).toBe("45");
  });
});
