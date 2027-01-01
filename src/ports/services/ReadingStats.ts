/**
 * Mesures d'une lecture, gardées sur l'appareil. Elles ne contiennent rien du
 * document : ni texte, ni nom de fichier, ni valeur.
 */
export interface ReadingStat {
  /** Sert seulement à retrouver la ligne à compléter. */
  startedAt: number;
  /** `interrupted` tant que la lecture n'est pas finie : l'app a pu être fermée. */
  outcome: "completed" | "interrupted" | "textFailed" | "modelFailed";
  pages?: number;
  words?: number;
  textMs?: number;
  /** Proche de 0 si le modèle était déjà chargé. */
  loadMs?: number;
  modelMs?: number;
}

export interface ReadingStats {
  /** Ajoute la lecture, ou remplace celle qui a le même `startedAt`. */
  save(stat: ReadingStat): Promise<void>;
  /** De la plus récente à la plus ancienne. */
  list(): Promise<ReadingStat[]>;
}
