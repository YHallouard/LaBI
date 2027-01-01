import type {
  OnePassEngine,
  OnePassPageResult,
} from "../../ports/services/OnePassEngine";
import type { PageWords } from "../../ports/services/TextExtractor";
import type { ModelSource } from "../../ports/services/ModelSource";
import {
  decodePage,
  encodeWords,
  MAX_CHARS,
  orderWords,
  parseWordPassMeta,
  WordPassMeta,
} from "../../domain/services/WordPassCodec";

/** La part d'`onnxruntime-react-native` utilisée ici. */
export interface OrtRuntime {
  InferenceSession: {
    create(path: string): Promise<{
      run(
        feeds: Record<string, unknown>
      ): Promise<Record<string, { data: unknown }>>;
    }>;
  };
  Tensor: new (
    type: "int32" | "float32",
    data: Int32Array | Float32Array,
    dims: number[]
  ) => unknown;
}

type Loaded = {
  meta: WordPassMeta;
  session: Awaited<ReturnType<OrtRuntime["InferenceSession"]["create"]>>;
};

/** Require paresseux : le module natif n'existe pas sous Jest. */
const loadOrt = (): OrtRuntime =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("onnxruntime-react-native") as OrtRuntime;

/** Le modèle « une passe sur les mots » exécuté par ONNX Runtime. */
export class OrtWordPassEngine implements OnePassEngine {
  private loaded: Loaded | null = null;

  constructor(
    private readonly source: ModelSource,
    private readonly runtime: () => OrtRuntime = loadOrt
  ) {}

  async prepare(): Promise<void> {
    await this.load();
  }

  async readPage(
    page: PageWords,
    pageIndex: number
  ): Promise<OnePassPageResult> {
    const { meta, session } = await this.load();
    const words = orderWords(page.words).slice(0, meta.max_words);
    if (words.length === 0) {
      return { pageIndex, documentDate: null, results: [] };
    }
    const ort = this.runtime();
    const input = encodeWords(words, page);
    const output = await session.run({
      chars: new ort.Tensor("int32", input.chars, [1, words.length, MAX_CHARS]),
      geometry: new ort.Tensor("float32", input.geometry, [1, words.length, 5]),
    });
    const decoded = decodePage(
      words,
      {
        present: output.present.data as Float32Array,
        points: output.points.data as Float32Array,
      },
      meta
    );
    return { pageIndex, ...decoded };
  }

  private async load(): Promise<Loaded> {
    if (!this.loaded) {
      const model = await this.source.getModel();
      if (!model) {
        throw new Error("This build of the app has no reading model");
      }
      this.loaded = {
        meta: parseWordPassMeta(model.metaJson),
        session: await this.runtime().InferenceSession.create(model.modelPath),
      };
    }
    return this.loaded;
  }
}
