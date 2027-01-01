/**
 * Port du modèle « une passe sur les mots » (`word-pass`, dépôt `bio-ocr`) :
 * il reçoit les mots d'une page (port `TextExtractor`) et rend, par case de sa
 * liste fermée, les textes tels qu'imprimés (« 4,91 », « < 5 »), l'unité sous
 * sa forme canonique. La normalisation vers les clés de l'app est faite par
 * `OnePassNormalization`.
 */
import type { PageWords } from "./TextExtractor";

export interface OnePassSlotResult {
  /** Identifiant du catalogue ; `null` = hors liste, désigné par `name`. */
  analyteId: string | null;
  /** Nom replié (hors liste uniquement). */
  name: string;
  /** Valeur imprimée, ex. "4,91", "<5". Vide si absente. */
  value: string;
  /** Unité canonique ; "" = non imprimée, texte lu si inconnue. */
  unit: string;
  low: string;
  high: string;
  previous: string;
  previousDate: string;
  /** Score du maillon le plus faible (présence, valeur, unité), de 0 à 1. */
  score: number;
}

export interface OnePassPageResult {
  pageIndex: number;
  /** Date du prélèvement lue sur la page, ex. "12/03/2024" ; `null` si absente. */
  documentDate: string | null;
  results: OnePassSlotResult[];
}

export interface OnePassEngine {
  /** Charge le modèle s'il ne l'est pas déjà. */
  prepare(): Promise<void>;
  readPage(page: PageWords, pageIndex: number): Promise<OnePassPageResult>;
}
