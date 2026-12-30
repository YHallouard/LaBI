import {
  canonicalUnit,
  decodePage,
  encodeWords,
  MAX_CHARS,
  orderWords,
  parseWordPassMeta,
  printedDate,
  WORD_PASS_FIELDS,
  WordPassMeta,
} from "../WordPassCodec";
import { PageWord } from "../../../ports/services/TextExtractor";
import fixture from "./fixtures/word-pass-order.json";

const word = (text: string, x0: number, y0 = 0): PageWord => ({
  text,
  x0,
  y0,
  x1: x0 + text.length * 10,
  y1: y0 + 10,
});

const makeMeta = (): WordPassMeta => ({
  kind: "word_pass",
  fields: [...WORD_PASS_FIELDS],
  max_words: 1024,
  threshold: 0.5,
  schema: { analytes: ["hemoglobin"], extra: 1, document_date: true },
  units: { known: { "g/dl": "g/dL" }, folded: { "mmol/l": "mmol/L" } },
});

/** Sorties où chaque (jeton, champ) montre les mots donnés. */
function makeOutput(
  wordCount: number,
  shown: Record<number, Record<number, number[]>>
) {
  const fields = WORD_PASS_FIELDS.length;
  const present = new Float32Array(3).fill(-10);
  const points = new Float32Array(3 * fields * wordCount).fill(-10);
  for (const [token, byField] of Object.entries(shown)) {
    present[Number(token)] = 10;
    for (const [field, indices] of Object.entries(byField)) {
      for (const i of indices) {
        points[(Number(token) * fields + Number(field)) * wordCount + i] = 10;
      }
    }
  }
  return { present, points };
}

describe("WordPassCodec", () => {
  it("orders the words of a synthetic page like bio-ocr does", () => {
    // Given : une page de `ocr_eval.pointing.read_words`, mots à l'envers
    const { words, ordered } = fixture;

    // When
    const result = orderWords(words);

    // Then
    expect(result.map((w) => w.text)).toEqual(ordered);
  });

  it("separates a unit glued to its value and drops words drawn twice", () => {
    // Given
    const words = [
      word("1,02g/L", 100),
      word("Glucose", 0),
      word("Glucose", 1),
    ];

    // When
    const result = orderWords(words);

    // Then
    expect(result.map((w) => w.text)).toEqual(["Glucose", "1,02", "g/L"]);
    expect(result[1].x1).toBeCloseTo(result[2].x0);
  });

  it("encodes characters and positions relative to the page", () => {
    // Given
    const words = [word("A€", 50, 20)];

    // When
    const { chars, geometry } = encodeWords(words, {
      width: 100,
      height: 200,
    });

    // Then
    expect(chars).toHaveLength(MAX_CHARS);
    expect([...chars.slice(0, 3)]).toEqual([67, 1, 0]);
    expect([...geometry].map((v) => Math.round(v * 100) / 100)).toEqual([
      0.5, 0.2, 0.7, 0.3, 0.1,
    ]);
  });

  it("canonicalizes units with the tables shipped with the model", () => {
    const { units } = makeMeta();

    expect(canonicalUnit("g / dl", units)).toBe("g/dL");
    expect(canonicalUnit("MMOL/L", units)).toBe("mmol/L");
    expect(canonicalUnit(" zorg ", units)).toBe("zorg");
  });

  it("copies the pointed words into results and reads the date", () => {
    // Given
    const words = ["Hb", "14,5", "g/dl", "12/03/2024", "Zinc", "≤3"].map(
      (text, i) => word(text, i * 100)
    );
    const output = makeOutput(words.length, {
      0: { 0: [0], 1: [1], 2: [2] },
      1: { 0: [4], 1: [5] },
      2: { 1: [3] },
    });

    // When
    const { results, documentDate } = decodePage(words, output, makeMeta());

    // Then
    expect(results).toEqual([
      expect.objectContaining({
        analyteId: "hemoglobin",
        name: "",
        value: "14,5",
        unit: "g/dL",
      }),
      expect.objectContaining({
        analyteId: null,
        name: "zinc",
        value: "<3",
        unit: "",
      }),
    ]);
    expect(documentDate).toBe("12/03/2024");
  });

  it.each([
    ["the value itself is unsure", [1, 1, 0]],
    ["the unit is unsure", [2, 2, 0]],
    ["another word could be the value", [1, 3, -0.5]],
  ])("scores a result by its weakest choice: %s", (_, [field, at, logit]) => {
    // Given
    const words = ["Hb", "14,5", "g/dl", "13,9"].map((text, i) =>
      word(text, i * 100)
    );
    const output = makeOutput(4, { 0: { 0: [0], 1: [1], 2: [2] } });
    const sure = decodePage(words, output, makeMeta()).results[0].score;

    // When
    output.points[field * words.length + at] = logit;
    const [result] = decodePage(words, output, makeMeta()).results;

    // Then
    expect(sure).toBeGreaterThan(0.999);
    expect(result.value).toBe("14,5");
    expect(result.score).toBeCloseTo(1 / (1 + Math.exp(-Math.abs(logit))));
  });

  it("returns no date when the model points to none", () => {
    const words = [word("Hb", 0)];

    expect(
      decodePage(words, makeOutput(1, {}), makeMeta()).documentDate
    ).toBeNull();
    expect(printedDate("édité le 3 mars")).toBe("");
  });

  it("rejects a model this version cannot read", () => {
    expect(() =>
      parseWordPassMeta(JSON.stringify({ ...makeMeta(), fields: ["name"] }))
    ).toThrow("not supported");
  });
});
