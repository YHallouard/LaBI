import { NativeTextExtractor } from "../NativeTextExtractor";
import { BundledModelSource } from "../BundledModelSource";

describe("native bridges", () => {
  it("forwards text extraction to the PageText module", async () => {
    const native = {
      getPageCount: jest.fn().mockResolvedValue(2),
      extractPage: jest.fn().mockResolvedValue({ words: [] }),
    };
    const extractor = new NativeTextExtractor(() => native);

    expect(await extractor.getPageCount("file://a.pdf")).toBe(2);
    await extractor.extractPage("file://a.pdf", 1);

    expect(native.extractPage).toHaveBeenCalledWith("file://a.pdf", 1);
  });

  it("reports no model when the module is absent or empty", async () => {
    const empty = { getModel: jest.fn().mockResolvedValue(null) };

    expect(await new BundledModelSource(() => null).getModel()).toBeNull();
    expect(await new BundledModelSource(() => empty).getModel()).toBeNull();
  });
});
