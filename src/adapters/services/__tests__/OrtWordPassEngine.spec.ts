import { OrtRuntime, OrtWordPassEngine } from "../OrtWordPassEngine";
import { InMemoryModelSource } from "../InMemoryModelSource";
import { WORD_PASS_FIELDS } from "../../../domain/services/WordPassCodec";

const metaJson = JSON.stringify({
  kind: "word_pass",
  fields: WORD_PASS_FIELDS,
  max_words: 2,
  threshold: 0.5,
  schema: { analytes: ["hemoglobin"], extra: 0, document_date: false },
  units: { known: {}, folded: {} },
});

const makeRuntime = () => {
  const run = jest.fn().mockResolvedValue({
    present: { data: new Float32Array([-10]) },
    points: { data: new Float32Array(WORD_PASS_FIELDS.length * 2) },
  });
  const create = jest.fn().mockResolvedValue({ run });
  class Tensor {
    constructor(
      readonly type: string,
      readonly data: unknown,
      readonly dims: number[]
    ) {}
  }
  return {
    run,
    create,
    runtime: { InferenceSession: { create }, Tensor } as OrtRuntime,
  };
};

const page = (texts: string[]) => ({
  width: 100,
  height: 100,
  words: texts.map((text, i) => ({
    text,
    x0: i * 20,
    y0: 0,
    x1: i * 20 + 10,
    y1: 10,
  })),
});

const source = () =>
  new InMemoryModelSource({ modelPath: "/model.onnx", metaJson });

describe("OrtWordPassEngine", () => {
  it("feeds at most max_words words and loads the session once", async () => {
    // Given
    const { run, create, runtime } = makeRuntime();
    const engine = new OrtWordPassEngine(source(), () => runtime);

    // When
    await engine.readPage(page(["a", "b", "c"]), 0);
    await engine.readPage(page(["a", "b"]), 1);

    // Then
    expect(create).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith("/model.onnx");
    expect(run.mock.calls[0][0].chars.dims).toEqual([1, 2, 24]);
    expect(run.mock.calls[0][0].geometry.dims).toEqual([1, 2, 5]);
  });

  it("does not run the model on a page without words", async () => {
    const { run, runtime } = makeRuntime();
    const engine = new OrtWordPassEngine(source(), () => runtime);

    const result = await engine.readPage(page([]), 3);

    expect(result).toEqual({ pageIndex: 3, documentDate: null, results: [] });
    expect(run).not.toHaveBeenCalled();
  });

  it("fails clearly when the app was built without a model", async () => {
    const { runtime } = makeRuntime();
    const engine = new OrtWordPassEngine(
      new InMemoryModelSource(),
      () => runtime
    );

    await expect(engine.readPage(page(["a"]), 0)).rejects.toThrow(
      "no reading model"
    );
  });
});
