/**
 * Lecture des mots d'une page et de leurs positions : texte natif d'un PDF,
 * ou OCR du système pour une image ou un PDF scanné. Implémenté par le module
 * natif `modules/page-text` ; doublé en test par `InMemoryTextExtractor`.
 */

export interface PageWord {
  text: string;
  /** Boîte en coordonnées de la page, origine en haut à gauche. */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface PageWords {
  width: number;
  height: number;
  words: PageWord[];
}

export interface TextExtractor {
  /** Nombre de pages ; 1 pour une image. */
  getPageCount(uri: string): Promise<number>;
  extractPage(uri: string, pageIndex: number): Promise<PageWords>;
}
