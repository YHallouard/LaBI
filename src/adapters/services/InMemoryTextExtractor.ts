import type {
  PageWords,
  TextExtractor,
} from "../../ports/services/TextExtractor";

/** Double en mémoire du lecteur de texte, pour les tests. */
export class InMemoryTextExtractor implements TextExtractor {
  readonly calls: { uri: string; pageIndex: number }[] = [];

  constructor(private readonly pages: PageWords[] = []) {}

  async getPageCount(): Promise<number> {
    return this.pages.length;
  }

  async extractPage(uri: string, pageIndex: number): Promise<PageWords> {
    this.calls.push({ uri, pageIndex });
    const page = this.pages[pageIndex];
    if (!page) throw new Error(`InMemoryTextExtractor: no page ${pageIndex}`);
    return page;
  }
}
