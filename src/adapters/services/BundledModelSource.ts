import type {
  ModelSource,
  ReadingModel,
} from "../../ports/services/ModelSource";

function resolveNativeModule(): ModelSource | null {
  // Require paresseux : l'import direct d'expo-modules-core casse Jest.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const core = require("expo-modules-core") as {
    requireOptionalNativeModule: (name: string) => unknown;
  };
  return core.requireOptionalNativeModule("ReadingModel") as ModelSource | null;
}

/** Le modèle embarqué par le module local `modules/reading-model`. */
export class BundledModelSource implements ModelSource {
  constructor(
    private readonly native: () => ModelSource | null = resolveNativeModule
  ) {}

  async getModel(): Promise<ReadingModel | null> {
    return (await this.native()?.getModel()) ?? null;
  }
}
