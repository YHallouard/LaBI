import React from "react";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  LAB_VALUE_CATEGORIES,
  LAB_VALUE_KEYS,
} from "../../../config/LabConfig";
import {
  ANALYSIS_STEP_LABEL,
  IMAGE_TEXT_STEP_LABEL,
  PDF_TEXT_STEP_LABEL,
} from "../../../adapters/services/OnDeviceOcrService";
import { LanguageProvider, detectLanguage, useLanguage } from "..";
import { en } from "../en";
import { fr } from "../fr";
import { LAB_CATEGORIES_EN, LAB_EXPLANATIONS_EN, LAB_NAMES_EN } from "../labEn";

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <LanguageProvider>{children}</LanguageProvider>
);

describe("detectLanguage", () => {
  test.each([
    ["fr-FR", "fr"],
    ["fr_CA", "fr"],
    ["en-US", "en"],
    ["de-DE", "en"],
  ])("maps %s to %s", (locale, expected) => {
    expect(detectLanguage(locale)).toBe(expected);
  });
});

describe("LanguageProvider", () => {
  beforeEach(() => AsyncStorage.clear());

  test("switches the texts and remembers the choice", async () => {
    const { result } = renderHook(() => useLanguage(), { wrapper });
    await act(async () => result.current.setPreference("fr"));
    expect(result.current.t.common.save).toBe("Enregistrer");

    const next = renderHook(() => useLanguage(), { wrapper });
    await waitFor(() => expect(next.result.current.preference).toBe("fr"));
  });

  test("ignores an unknown stored language", async () => {
    await AsyncStorage.setItem("language", "xx");
    const { result } = renderHook(() => useLanguage(), { wrapper });
    await act(async () => undefined);
    expect(result.current.preference).toBe("system");
  });
});

describe("translations", () => {
  test("cover every biomarker and category in English", () => {
    expect(Object.keys(LAB_NAMES_EN).sort()).toEqual(
      [...LAB_VALUE_KEYS].sort()
    );
    expect(Object.keys(LAB_EXPLANATIONS_EN).sort()).toEqual(
      LAB_VALUE_KEYS.filter((key) => fr.lab.explanation(key)).sort()
    );
    expect(Object.keys(LAB_CATEGORIES_EN)).toEqual(
      Object.keys(LAB_VALUE_CATEGORIES)
    );
  });

  test.each([PDF_TEXT_STEP_LABEL, IMAGE_TEXT_STEP_LABEL, ANALYSIS_STEP_LABEL])(
    "translate the reading step %s",
    (label) => expect(fr.status(label)).not.toBe(label)
  );

  test("translate a sync error and keep its technical detail", () => {
    expect(fr.status("Failed to send data: disk full")).toBe(
      "L'envoi a échoué : disk full"
    );
  });

  test("write a reading warning in each language", () => {
    const warning = {
      code: "missingUnit",
      labKey: "Hémoglobine",
      unit: "g/dL",
    } as const;

    expect(fr.warning(warning)).toContain("Hémoglobine : aucune unité");
    expect(en.warning(warning)).toContain("Hemoglobin: no unit printed");
  });
});
