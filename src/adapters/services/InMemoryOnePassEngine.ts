import type {
  OnePassEngine,
  OnePassPageResult,
} from "../../ports/services/OnePassEngine";
import type { PageWords } from "../../ports/services/TextExtractor";

/** Double en mémoire du modèle « une passe », pour les tests. */
export class InMemoryOnePassEngine implements OnePassEngine {
  readonly calls: number[] = [];

  constructor(private readonly pages: OnePassPageResult[] = []) {}

  async prepare(): Promise<void> {}

  async readPage(
    _page: PageWords,
    pageIndex: number
  ): Promise<OnePassPageResult> {
    this.calls.push(pageIndex);
    const page = this.pages[pageIndex];
    if (!page) throw new Error(`InMemoryOnePassEngine: no page ${pageIndex}`);
    return page;
  }
}
