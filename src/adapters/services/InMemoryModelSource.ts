import type {
  ModelSource,
  ReadingModel,
} from "../../ports/services/ModelSource";

/** Double en mémoire du modèle embarqué, pour les tests. */
export class InMemoryModelSource implements ModelSource {
  constructor(private readonly model: ReadingModel | null = null) {}

  async getModel(): Promise<ReadingModel | null> {
    return this.model;
  }
}
