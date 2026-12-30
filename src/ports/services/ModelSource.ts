/** Le modèle de lecture, embarqué dans l'app au moment du build. */
export interface ReadingModel {
  modelPath: string;
  metaJson: string;
}

export interface ModelSource {
  /** `null` si l'app a été construite sans modèle. */
  getModel(): Promise<ReadingModel | null>;
}
