import {
  canonicalizeUnit,
  convertToAppUnit,
  fuseOnePassPages,
  parseModelDate,
  parseModelValue,
} from "../OnePassNormalization";
import {
  OnePassPageResult,
  OnePassSlotResult,
} from "../../../ports/services/OnePassEngine";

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

describe("parseModelValue", () => {
  it("reads a decimal comma value", () => {
    // Given / When
    const parsed = parseModelValue("4,91");

    // Then
    expect(parsed).toEqual({ value: 4.91, comparator: null });
  });

  it("reads a value with a leading < comparator and keeps it aside", () => {
    // Given / When
    const parsed = parseModelValue("< 5");

    // Then
    expect(parsed).toEqual({ value: 5, comparator: "<" });
  });

  it("reads a value with a leading > comparator", () => {
    // Given / When
    const parsed = parseModelValue(">12,5");

    // Then
    expect(parsed).toEqual({ value: 12.5, comparator: ">" });
  });

  it("normalizes ≤ and ≥ into comparators", () => {
    // Given / When
    const parsed = parseModelValue("≤ 3");

    // Then
    expect(parsed).toEqual({ value: 3, comparator: "<" });
  });

  it("reads a dot decimal and a plain integer", () => {
    // Given / When / Then
    expect(parseModelValue("1.5")).toEqual({ value: 1.5, comparator: null });
    expect(parseModelValue("5")).toEqual({ value: 5, comparator: null });
  });

  it("returns null for an empty value", () => {
    // Given / When
    const parsed = parseModelValue("  ");

    // Then
    expect(parsed).toEqual({ value: null, comparator: null });
  });

  it("returns null for an unreadable value", () => {
    // Given / When
    const parsed = parseModelValue("abc");

    // Then
    expect(parsed.value).toBeNull();
  });

  it("reads trailing dot, leading dot, signs and multi-decimals", () => {
    // Given / When / Then
    expect(parseModelValue("5.")).toEqual({ value: 5, comparator: null });
    expect(parseModelValue(".5")).toEqual({ value: 0.5, comparator: null });
    expect(parseModelValue("+5")).toEqual({ value: 5, comparator: null });
    expect(parseModelValue("-5")).toEqual({ value: -5, comparator: null });
    expect(parseModelValue("1.23")).toEqual({ value: 1.23, comparator: null });
  });

  it("rejects leading or trailing garbage", () => {
    // Given / When / Then
    expect(parseModelValue("5x").value).toBeNull();
    expect(parseModelValue("x5").value).toBeNull();
    expect(parseModelValue("5.x").value).toBeNull();
    expect(parseModelValue(".x").value).toBeNull();
    expect(parseModelValue("1,2,3").value).toBeNull();
  });

  it("keeps the comparator when the number is missing", () => {
    // Given / When / Then
    expect(parseModelValue("<")).toEqual({ value: null, comparator: "<" });
  });

  it("compacts repeated whitespace inside the value", () => {
    // Given / When / Then
    expect(parseModelValue("4,  91")).toEqual({
      value: 4.91,
      comparator: null,
    });
  });
});

describe("parseModelDate", () => {
  it("reads a French dd/mm/yyyy date", () => {
    // Given / When
    const date = parseModelDate("12/03/2024");

    // Then
    expect(date).toEqual(new Date(2024, 2, 12));
  });

  it("reads a dd-mm-yyyy date", () => {
    // Given / When
    const date = parseModelDate("12-03-2024");

    // Then
    expect(date).toEqual(new Date(2024, 2, 12));
  });

  it("reads an ISO yyyy-mm-dd date", () => {
    // Given / When
    const date = parseModelDate("2024-03-12");

    // Then
    expect(date).toEqual(new Date(2024, 2, 12));
  });

  it("rejects an impossible date", () => {
    // Given / When / Then
    expect(parseModelDate("31/02/2024")).toBeNull();
    expect(parseModelDate("12/13/2024")).toBeNull();
  });

  it("returns null for empty, null or free text", () => {
    // Given / When / Then
    expect(parseModelDate(null)).toBeNull();
    expect(parseModelDate("")).toBeNull();
    expect(parseModelDate("prélèvement")).toBeNull();
  });

  it("trims surrounding whitespace", () => {
    // Given / When / Then
    expect(parseModelDate(" 12/03/2024 ")).toEqual(new Date(2024, 2, 12));
  });

  it("accepts boundary days and months", () => {
    // Given / When / Then
    expect(parseModelDate("12/01/2024")).toEqual(new Date(2024, 0, 12));
    expect(parseModelDate("01/03/2024")).toEqual(new Date(2024, 2, 1));
    expect(parseModelDate("12/12/2024")).toEqual(new Date(2024, 11, 12));
    expect(parseModelDate("31/01/2024")).toEqual(new Date(2024, 0, 31));
  });

  it("rejects out-of-range days and months", () => {
    // Given / When / Then
    expect(parseModelDate("00/03/2024")).toBeNull();
    expect(parseModelDate("32/01/2024")).toBeNull();
    expect(parseModelDate("12/00/2024")).toBeNull();
  });

  it("rejects dates that do not exist (calendar round-trip)", () => {
    // Given / When / Then
    expect(parseModelDate("29/02/2023")).toBeNull();
    expect(parseModelDate("31/04/2024")).toBeNull();
  });

  it("rejects violations of the anchored formats", () => {
    // Given / When / Then
    expect(parseModelDate("x12/03/2024")).toBeNull();
    expect(parseModelDate("12/03/2024x")).toBeNull();
    expect(parseModelDate("x2024-03-12")).toBeNull();
    expect(parseModelDate("2024-03-12x")).toBeNull();
    expect(parseModelDate("2024/03/12")).toBeNull();
    expect(parseModelDate("12/03/24")).toBeNull();
  });
});

describe("canonicalizeUnit", () => {
  it("maps model aliases to the app canonical form", () => {
    // Given / When / Then
    expect(canonicalizeUnit("G/L")).toBe("giga/L");
    expect(canonicalizeUnit("fL")).toBe("fl");
    expect(canonicalizeUnit("UI/L")).toBe("U/L");
    expect(canonicalizeUnit("g/l")).toBe("g/L");
  });

  it("never merges giga/L with g/L", () => {
    // Given / When / Then
    expect(canonicalizeUnit("G/L")).not.toBe(canonicalizeUnit("g/L"));
  });

  it("unifies the micro sign variants", () => {
    // Given
    const microSign = "µg/L"; // µ
    const greekMu = "μg/L"; // μ

    // When / Then
    expect(canonicalizeUnit(microSign)).toBe(canonicalizeUnit(greekMu));
    expect(canonicalizeUnit("ug/L")).toBe(canonicalizeUnit(microSign));
  });

  it("leaves other units untouched", () => {
    // Given / When / Then
    expect(canonicalizeUnit("ng/mL")).toBe("ng/mL");
    expect(canonicalizeUnit("mmol/L")).toBe("mmol/L");
    expect(canonicalizeUnit("")).toBe("");
  });

  it("trims surrounding whitespace", () => {
    // Given / When / Then
    expect(canonicalizeUnit(" g/dL ")).toBe("g/dL");
  });

  it("returns empty for a whitespace-only unit", () => {
    // Given / When / Then
    expect(canonicalizeUnit("   ")).toBe("");
  });
});

describe("convertToAppUnit", () => {
  it("accepts equivalent units with factor 1", () => {
    // Given / When
    const conversion = convertToAppUnit("Leucocytes", "G/L");

    // Then
    expect(conversion).toEqual({ factor: 1, unit: "giga/L" });
  });

  it("keeps the app unit when the model unit matches after canonicalization", () => {
    // Given / When
    const conversion = convertToAppUnit("Ferritine", "µg/L");

    // Then
    expect(conversion).toEqual({ factor: 1, unit: "μg/L" });
  });

  it("converts mmol/L glucose to g/l", () => {
    // Given / When
    const conversion = convertToAppUnit("Glycémie", "mmol/L");

    // Then
    expect(conversion).toEqual({ factor: 0.18, unit: "g/l" });
  });

  it("converts the CCMH percent to g/dL with factor 1", () => {
    // Given / When
    const conversion = convertToAppUnit("CCMH", "%");

    // Then
    expect(conversion).toEqual({ factor: 1, unit: "g/dL" });
  });

  it("refuses an unknown unit", () => {
    // Given / When
    const conversion = convertToAppUnit("TSH", "?");

    // Then
    expect(conversion).toBeNull();
  });
});

describe("fuseOnePassPages", () => {
  it("normalizes a mapped analyte with a matching unit", () => {
    // Given
    const pages = [
      makePage({
        results: [
          makeSlot({
            analyteId: "hemoglobin",
            value: "14,5",
            unit: "g/dL",
          }),
        ],
      }),
    ];

    // When
    const fused = fuseOnePassPages(pages);

    // Then
    expect(fused.entries).toEqual([
      {
        labKey: "Hémoglobine",
        value: 14.5,
        unit: "g/dL",
        comparator: null,
        rawValue: "14,5",
        rawUnit: "g/dL",
      },
    ]);
    expect(Object.values(fused.confidence)).not.toContain("medium");
    expect(fused.warnings).toEqual([]);
  });

  it("converts the unit of a mapped analyte", () => {
    // Given
    const pages = [
      makePage({
        results: [
          makeSlot({ analyteId: "glucose", value: "5,5", unit: "mmol/L" }),
        ],
      }),
    ];

    // When
    const fused = fuseOnePassPages(pages);

    // Then
    expect(fused.entries[0]).toMatchObject({
      labKey: "Glycémie",
      value: 0.99,
      unit: "g/l",
    });
  });

  it("converts vitamins B9 and B12 to the app units", () => {
    // Given
    const pages = [
      makePage({
        results: [
          makeSlot({ analyteId: "b9", value: "10", unit: "nmol/L" }),
          makeSlot({ analyteId: "b12", value: "200", unit: "pmol/L" }),
        ],
      }),
    ];

    // When
    const fused = fuseOnePassPages(pages);

    // Then
    expect(fused.entries).toEqual([
      expect.objectContaining({
        labKey: "Vitamine B9",
        value: 4.414,
        unit: "ng/mL",
      }),
      expect.objectContaining({
        labKey: "Vitamine B12",
        value: 271.08,
        unit: "pg/mL",
      }),
    ]);
  });

  it("flags a comparator value as doubtful but stores the number", () => {
    // Given
    const pages = [
      makePage({
        results: [makeSlot({ analyteId: "crp", value: "< 5", unit: "mg/L" })],
      }),
    ];

    // When
    const fused = fuseOnePassPages(pages);

    // Then
    expect(fused.entries[0]).toMatchObject({
      labKey: "Protéine C Reactive",
      value: 5,
      comparator: "<",
    });
    expect(fused.confidence["Protéine C Reactive"]).toBe("medium");
    expect(fused.warnings[0].code).toBe("comparator");
  });

  it("assumes the app unit when no unit is printed and flags it", () => {
    // Given
    const pages = [
      makePage({
        results: [makeSlot({ analyteId: "tsh", value: "2,5", unit: "" })],
      }),
    ];

    // When
    const fused = fuseOnePassPages(pages);

    // Then
    expect(fused.entries[0]).toMatchObject({ labKey: "TSH", unit: "mUI/L" });
    expect(fused.confidence["TSH"]).toBe("medium");
    expect(fused.warnings[0].code).toBe("missingUnit");
  });

  it("refuses a value whose unit cannot be converted", () => {
    // Given
    const pages = [
      makePage({
        results: [makeSlot({ analyteId: "tsh", value: "2,5", unit: "?" })],
      }),
    ];

    // When
    const fused = fuseOnePassPages(pages);

    // Then
    expect(fused.entries).toEqual([]);
    expect(fused.warnings[0].code).toBe("unconvertibleUnit");
  });

  it("skips an unreadable value with a warning", () => {
    // Given
    const pages = [
      makePage({
        results: [
          makeSlot({ analyteId: "hemoglobin", value: "abc", unit: "g/dL" }),
        ],
      }),
    ];

    // When
    const fused = fuseOnePassPages(pages);

    // Then
    expect(fused.entries).toEqual([]);
    expect(fused.warnings[0].code).toBe("unreadableValue");
  });

  it("keeps out-of-list analytes for display only", () => {
    // Given
    const pages = [
      makePage({
        results: [
          makeSlot({ analyteId: "rdw", value: "12,5", unit: "%" }),
          makeSlot({ analyteId: null, name: "foo", value: "1", unit: "mg/L" }),
        ],
      }),
    ];

    // When
    const fused = fuseOnePassPages(pages);

    // Then
    expect(fused.entries).toEqual([]);
    expect(fused.warnings).toEqual([
      { code: "outOfList", name: "rdw", printed: "12,5 %" },
      { code: "outOfList", name: "foo", printed: "1 mg/L" },
    ]);
  });

  it("ignores empty slots silently", () => {
    // Given
    const pages = [
      makePage({
        results: [
          makeSlot({ analyteId: "hemoglobin", value: "", unit: "g/dL" }),
          makeSlot({ analyteId: "rdw", value: "  ", unit: "%" }),
        ],
      }),
    ];

    // When
    const fused = fuseOnePassPages(pages);

    // Then
    expect(fused.entries).toEqual([]);
    expect(fused.warnings).toEqual([]);
  });

  it("keeps the first occurrence of a duplicated key across pages", () => {
    // Given
    const pages = [
      makePage({
        pageIndex: 0,
        results: [
          makeSlot({ analyteId: "hemoglobin", value: "14,5", unit: "g/dL" }),
        ],
      }),
      makePage({
        pageIndex: 1,
        results: [
          makeSlot({ analyteId: "hemoglobin", value: "14,5", unit: "g/dL" }),
        ],
      }),
    ];

    // When
    const fused = fuseOnePassPages(pages);

    // Then
    expect(fused.entries).toHaveLength(1);
    expect(fused.warnings).toEqual([]);
  });

  it("flags a conflicting duplicate across pages", () => {
    // Given
    const pages = [
      makePage({
        pageIndex: 0,
        results: [
          makeSlot({ analyteId: "hemoglobin", value: "14,5", unit: "g/dL" }),
        ],
      }),
      makePage({
        pageIndex: 1,
        results: [
          makeSlot({ analyteId: "hemoglobin", value: "15,1", unit: "g/dL" }),
        ],
      }),
    ];

    // When
    const fused = fuseOnePassPages(pages);

    // Then
    expect(fused.entries).toHaveLength(1);
    expect(fused.entries[0].value).toBe(14.5);
    expect(fused.confidence["Hémoglobine"]).toBe("medium");
    expect(fused.warnings[0].code).toBe("conflict");
  });

  it("takes the first non-empty document date across pages", () => {
    // Given
    const pages = [
      makePage({ pageIndex: 0, documentDate: null }),
      makePage({ pageIndex: 1, documentDate: "12/03/2024" }),
      makePage({ pageIndex: 2, documentDate: "13/03/2024" }),
    ];

    // When
    const fused = fuseOnePassPages(pages);

    // Then
    expect(fused.documentDate).toBe("12/03/2024");
  });

  it("treats a whitespace-only unit as not printed", () => {
    // Given
    const pages = [
      makePage({
        results: [makeSlot({ analyteId: "tsh", value: "2,5", unit: "   " })],
      }),
    ];

    // When
    const fused = fuseOnePassPages(pages);

    // Then
    expect(fused.entries[0]).toMatchObject({ labKey: "TSH", unit: "mUI/L" });
    expect(fused.confidence["TSH"]).toBe("medium");
    expect(fused.warnings[0].code).toBe("missingUnit");
  });

  it("accepts a duplicate that is only written differently", () => {
    const fused = fuseOnePassPages([
      makePage({
        pageIndex: 0,
        results: [makeSlot({ analyteId: "crp", value: "14,5", unit: "mg/L" })],
      }),
      makePage({
        pageIndex: 1,
        results: [makeSlot({ analyteId: "crp", value: "14.50", unit: "mg/l" })],
      }),
    ]);

    expect(fused.confidence).toEqual({ "Protéine C Reactive": "high" });
    expect(fused.warnings).toEqual([]);
  });

  it("flags a duplicate with the same value but a different unit", () => {
    // Given
    const pages = [
      makePage({
        pageIndex: 0,
        results: [
          makeSlot({ analyteId: "hemoglobin", value: "14,5", unit: "g/dL" }),
        ],
      }),
      makePage({
        pageIndex: 1,
        results: [
          makeSlot({ analyteId: "hemoglobin", value: "14,5", unit: "g/L" }),
        ],
      }),
    ];

    // When
    const fused = fuseOnePassPages(pages);

    // Then
    expect(fused.entries).toHaveLength(1);
    expect(fused.confidence["Hémoglobine"]).toBe("medium");
    expect(fused.warnings[0].code).toBe("conflict");
  });

  it("trims the printed value of out-of-list analytes", () => {
    // Given
    const pages = [
      makePage({
        results: [
          makeSlot({ analyteId: null, name: "foo", value: "1", unit: "" }),
        ],
      }),
    ];

    // When
    const fused = fuseOnePassPages(pages);

    // Then
    expect(fused.warnings).toEqual([
      { code: "outOfList", name: "foo", printed: "1" },
    ]);
  });

  it.each([
    [0.9995, "high"],
    [0.995, "medium"],
    [0.97, "low"],
  ])("turns a model score of %s into a %s confidence", (score, expected) => {
    const fused = fuseOnePassPages([
      {
        pageIndex: 0,
        documentDate: null,
        results: [
          makeSlot({
            analyteId: "hemoglobin",
            value: "14,5",
            unit: "g/dL",
            score,
          }),
        ],
      },
    ]);

    expect(fused.confidence).toEqual({ Hémoglobine: expected });
  });

  it("never raises a low confidence when a check fails", () => {
    const fused = fuseOnePassPages([
      {
        pageIndex: 0,
        documentDate: null,
        results: [
          makeSlot({ analyteId: "tsh", value: "2,5", unit: "", score: 0.5 }),
        ],
      },
    ]);

    expect(fused.confidence).toEqual({ TSH: "low" });
  });
});
