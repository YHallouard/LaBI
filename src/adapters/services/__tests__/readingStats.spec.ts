import type {
  ReadingStat,
  ReadingStats,
} from "../../../ports/services/ReadingStats";
import { InMemoryOnePassEngine } from "../InMemoryOnePassEngine";
import { OnDeviceOcrService } from "../OnDeviceOcrService";

const page = { words: [{}, {}] };
const extractor = (pages = 1) =>
  ({
    getPageCount: async () => pages,
    extractPage: async () => page,
  } as never);

const recorder = () => {
  const saved: ReadingStat[] = [];
  const stats: ReadingStats = {
    save: async (stat) => void saved.push(stat),
    list: async () => saved,
  };
  return { saved, stats };
};

const emptyPage = { pageIndex: 0, documentDate: null, results: [] };

describe("reading stats", () => {
  it("notes the reading at the start, then completes it", async () => {
    const { saved, stats } = recorder();
    const engine = new InMemoryOnePassEngine([emptyPage]);
    await new OnDeviceOcrService(extractor(), engine, {
      stats,
    }).extractDataFromPdf("secret-name.pdf");
    expect(saved[0].outcome).toBe("interrupted");
    expect(saved[saved.length - 1]).toEqual({
      startedAt: saved[0].startedAt,
      outcome: "completed",
      pages: 1,
      words: 2,
      textMs: expect.any(Number),
      loadMs: expect.any(Number),
      modelMs: expect.any(Number),
    });
    expect(JSON.stringify(saved)).not.toContain("secret");
  });

  it("tells a text failure from a model failure", async () => {
    const { saved, stats } = recorder();
    const broken = {
      getPageCount: async () => Promise.reject(new Error("bad")),
    } as never;
    await expect(
      new OnDeviceOcrService(broken, new InMemoryOnePassEngine(), {
        stats,
      }).extractDataFromPdf("a.pdf")
    ).rejects.toThrow("bad");
    expect(saved[saved.length - 1].outcome).toBe("textFailed");

    await expect(
      new OnDeviceOcrService(extractor(), new InMemoryOnePassEngine(), {
        stats,
      }).extractDataFromPdf("a.pdf")
    ).rejects.toThrow();
    expect(saved[saved.length - 1].outcome).toBe("modelFailed");
  });

  it("does not call completed a reading whose results cannot be used", async () => {
    const { saved, stats } = recorder();
    const engine = new InMemoryOnePassEngine([
      { ...emptyPage, results: null as never },
    ]);
    await expect(
      new OnDeviceOcrService(extractor(), engine, {
        stats,
      }).extractDataFromPdf("a.pdf")
    ).rejects.toThrow();
    expect(saved[saved.length - 1].outcome).toBe("modelFailed");
  });

  it("reads the document even if the stats cannot be saved", async () => {
    jest.spyOn(console, "warn").mockImplementation(() => {});
    const stats: ReadingStats = {
      save: () => Promise.reject(new Error("full")),
      list: async () => [],
    };
    const engine = new InMemoryOnePassEngine([emptyPage]);
    await expect(
      new OnDeviceOcrService(extractor(), engine, {
        stats,
      }).extractDataFromPdf("a.pdf")
    ).resolves.toBeDefined();
  });
});
