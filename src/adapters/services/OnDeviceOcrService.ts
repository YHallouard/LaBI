import { OcrResult, OcrService } from "../../ports/services/OcrService";
import { ProgressProcessor } from "../../ports/services/ProgressProcessor";
import {
  OnePassEngine,
  OnePassPageResult,
} from "../../ports/services/OnePassEngine";
import { PageWords, TextExtractor } from "../../ports/services/TextExtractor";
import type {
  ReadingStat,
  ReadingStats,
} from "../../ports/services/ReadingStats";
import { AgentEventBus } from "../../application/agents/AgentEventBus";
import {
  FusedOnePassResult,
  fuseOnePassPages,
  parseModelDate,
} from "../../domain/services/OnePassNormalization";
import { LAB_VALUE_CATEGORIES } from "../../config/LabConfig";

export const PDF_TEXT_STEP_LABEL = "Reading text from PDF";
export const IMAGE_TEXT_STEP_LABEL = "Reading text from image";
export const ANALYSIS_STEP_LABEL = "Analyzing results";

/** En dessous, la lecture du texte ne produit aucun événement. */
export const TEXT_STEP_DELAY_MS = 500;

/**
 * Lecture d'un PDF ou d'une image entièrement sur l'appareil, derrière le port
 * `OcrService` : le texte et ses positions (`TextExtractor`), puis le modèle en
 * une passe (`OnePassEngine`), puis la normalisation vers les clés de l'app.
 *
 * Deux étapes au plus sur le bus : la lecture du texte, annoncée seulement si
 * elle dure (OCR d'une image ou d'un PDF scanné), et l'analyse.
 *
 * Date du prélèvement : celle lue par le modèle ; à défaut, la date du jour
 * est préremplie et signalée dans les avertissements.
 */
export class OnDeviceOcrService implements OcrService {
  private readonly bus: AgentEventBus;
  private readonly now: () => Date;
  private readonly stats?: ReadingStats;

  constructor(
    private readonly extractor: TextExtractor,
    private readonly engine: OnePassEngine,
    options?: {
      eventBus?: AgentEventBus;
      now?: () => Date;
      stats?: ReadingStats;
    }
  ) {
    this.bus = options?.eventBus ?? new AgentEventBus();
    this.now = options?.now ?? (() => new Date());
    this.stats = options?.stats;
  }

  getEventBus(): AgentEventBus {
    return this.bus;
  }

  async extractDataFromPdf(
    documentUri: string,
    progressProcessor?: ProgressProcessor
  ): Promise<OcrResult> {
    const unsubscribe = this.bridgeBusToProgressProcessor(progressProcessor);
    const isPdf = /\.pdf$/i.test(documentUri);
    const startedAt = Date.now();
    const stat: ReadingStat = { startedAt, outcome: "interrupted" };
    // Notée dès le départ : si le système ferme l'app, la trace reste.
    this.saveStat(stat);
    try {
      const texts = await this.runStep(
        "read-text",
        isPdf ? PDF_TEXT_STEP_LABEL : IMAGE_TEXT_STEP_LABEL,
        TEXT_STEP_DELAY_MS,
        () => this.readText(documentUri)
      );
      stat.textMs = Date.now() - startedAt;
      stat.pages = texts.length;
      stat.words = texts.reduce((sum, page) => sum + page.words.length, 0);
      this.saveStat(stat);
      return await this.runStep("analyze", ANALYSIS_STEP_LABEL, 0, async () => {
        const loadingAt = Date.now();
        await this.engine.prepare();
        const analyzingAt = Date.now();
        stat.loadMs = analyzingAt - loadingAt;
        const pages: OnePassPageResult[] = [];
        for (const [pageIndex, text] of texts.entries()) {
          pages.push(await this.engine.readPage(text, pageIndex));
        }
        stat.modelMs = Date.now() - analyzingAt;
        const result = this.toOcrResult(fuseOnePassPages(pages));
        stat.outcome = "completed";
        return result;
      });
    } catch (error) {
      stat.outcome = stat.textMs === undefined ? "textFailed" : "modelFailed";
      throw error;
    } finally {
      this.saveStat(stat);
      unsubscribe();
    }
  }

  /** Une mesure perdue ne doit jamais gêner la lecture. */
  private saveStat(stat: ReadingStat): void {
    this.stats
      ?.save({ ...stat })
      .catch((error) => console.warn("Reading stat not saved", error));
  }

  private async readText(documentUri: string): Promise<PageWords[]> {
    const pageCount = await this.extractor.getPageCount(documentUri);
    const pages: PageWords[] = [];
    for (let pageIndex = 0; pageIndex < pageCount; pageIndex++) {
      pages.push(await this.extractor.extractPage(documentUri, pageIndex));
    }
    return pages;
  }

  /**
   * Exécute une étape. Avec un délai, elle n'est annoncée que si elle dure
   * plus longtemps : une étape rapide ne laisse aucune trace sur le bus.
   */
  private async runStep<T>(
    stepId: string,
    label: string,
    delayMs: number,
    work: () => Promise<T>
  ): Promise<T> {
    let startedAt: number | null = null;
    const announce = () => {
      startedAt = Date.now();
      this.bus.emit({ type: "step.started", stepId, label });
    };
    const timer = delayMs > 0 ? setTimeout(announce, delayMs) : null;
    if (!timer) announce();
    try {
      const result = await work();
      if (startedAt !== null) {
        this.bus.emit({
          type: "step.completed",
          stepId,
          label,
          durationMs: Date.now() - startedAt,
        });
      }
      return result;
    } catch (error) {
      if (startedAt !== null) {
        this.bus.emit({
          type: "step.failed",
          stepId,
          label,
          error: this.formatError(error),
          finalAttempt: true,
        });
      }
      throw error;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  private toOcrResult(fused: FusedOnePassResult): OcrResult {
    const warnings = [...fused.warnings];

    const parsedDate = parseModelDate(fused.documentDate);
    let extractedDate: Date;
    if (parsedDate) {
      extractedDate = parsedDate;
    } else {
      extractedDate = this.now();
      warnings.push(
        fused.documentDate
          ? { code: "unreadableDate", rawDate: fused.documentDate }
          : { code: "missingDate" }
      );
    }

    const result: OcrResult = {
      extractedDate,
      confidence: fused.confidence,
    };
    for (const entry of fused.entries) {
      result[entry.labKey] = { value: entry.value, unit: entry.unit };
      this.bus.emit({
        type: "value.extracted",
        labKey: entry.labKey,
        value: { value: entry.value, unit: entry.unit },
      });
    }

    const missingCategories = Object.entries(LAB_VALUE_CATEGORIES)
      .filter(([, keys]) => keys.every((key) => result[key] === undefined))
      .map(([category]) => category);
    if (missingCategories.length > 0) {
      result.missingCategories = missingCategories;
      this.bus.emit({ type: "analysis.partial", missingCategories });
    }
    if (warnings.length > 0) {
      result.warnings = warnings;
    }
    this.bus.emit({
      type: "analysis.completed",
      biomarkerCount: fused.entries.length,
    });
    return result;
  }

  private bridgeBusToProgressProcessor(
    processor?: ProgressProcessor
  ): () => void {
    if (!processor) return () => {};
    return this.bus.on((event) => {
      if (event.type === "step.started") {
        processor.onStepStarted(event.label);
      } else if (event.type === "step.completed") {
        processor.onStepCompleted(event.label);
      }
    });
  }

  private formatError(error: unknown): string {
    if (error instanceof Error) return error.message;
    if (typeof error === "string") return error;
    try {
      return JSON.stringify(error);
    } catch {
      return String(error);
    }
  }
}
