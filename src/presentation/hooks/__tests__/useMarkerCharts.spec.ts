import { buildCategories, matchesMarker } from "../useMarkerCharts";
import { en } from "../../i18n/en";
import { fr } from "../../i18n/fr";

jest.mock("../../contexts/UseCasesContext", () => ({ useUseCases: jest.fn() }));

const KEY = "Ferritine";

const monthsAgo = (months: number) => {
  const date = new Date();
  date.setMonth(date.getMonth() - months);
  return date;
};
const report = (months: number, value: number | null) => ({
  id: String(months),
  date: monthsAgo(months),
  [KEY]: value === null ? null : { value, unit: "µmol/L" },
});
const data = {
  analyses: [report(1, 12), report(8, 10), report(30, 8), report(2, null)],
  references: { [KEY]: { min: 9, max: 30 } },
};
const valuesFor = (range: Parameters<typeof buildCategories>[1]) =>
  buildCategories(data, range).flatMap((category) =>
    category.data.map((series) => series.points.map(({ v }) => v))
  );

describe("buildCategories", () => {
  it.each([
    ["3M", [[12]]],
    ["1Y", [[10, 12]]],
    ["Tout", [[8, 10, 12]]],
  ] as const)("keeps the results of %s, oldest first", (range, expected) => {
    expect(valuesFor(range)).toEqual(expected);
  });

  it("drops the markers without a result", () => {
    expect(buildCategories(data, "Tout", (key) => key !== KEY)).toEqual([]);
  });

  it("carries the reference range", () => {
    expect(buildCategories(data, "Tout")[0].data[0]).toMatchObject({
      key: KEY,
      refMin: 9,
      refMax: 30,
    });
  });
});

describe("matchesMarker", () => {
  it.each([
    ["hematocrite", fr],
    ["HÉMATO", fr],
    ["hematocrit", en],
    ["hématocrite", en],
    [" hemato ", en],
  ])("finds the hematocrit with %p", (query, t) => {
    expect(matchesMarker("Hématocrite", query, t)).toBe(true);
  });

  it("ignores the other markers", () => {
    expect(matchesMarker("Hématocrite", "zzz", en)).toBe(false);
  });
});
