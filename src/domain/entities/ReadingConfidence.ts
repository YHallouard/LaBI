/**
 * Confiance dans une valeur lue. Le score du modèle n'est pas un taux de
 * réussite : il est presque toujours proche de 1. Les seuils viennent d'une
 * mesure de `word-pass-small` sur 519 pages synthétiques (7 294 valeurs, valeur
 * et unité exactes) : 99 % d'exactes au-dessus de 0,999, une sur deux entre
 * 0,99 et 0,999, une sur dix en dessous. À refaire à chaque nouveau modèle.
 */
export type ReadingConfidence = "high" | "medium" | "low";

const HIGH_SCORE = 0.999;
const MEDIUM_SCORE = 0.99;

export function confidenceOf(score: number): ReadingConfidence {
  if (score >= HIGH_SCORE) return "high";
  return score >= MEDIUM_SCORE ? "medium" : "low";
}

/** Un contrôle qui échoue baisse la confiance, sans jamais la remonter. */
export function lowered(confidence: ReadingConfidence): ReadingConfidence {
  return confidence === "high" ? "medium" : confidence;
}
