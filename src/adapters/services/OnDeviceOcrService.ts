import { OcrResult, OcrService } from "../../ports/services/OcrService";
import { ProgressProcessor } from "../../ports/services/ProgressProcessor";
import {
  OnePassEngine,
  OnePassPageResult,
} from "../../ports/services/OnePassEngine";
import { PageWords, TextExtractor } from "../../ports/services/TextExtractor";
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
 * est préremplie et signalée dans les avertissements (décision backlog n°4).
 */
export class OnDeviceOcrService implements OcrService {
  private readonly bus: AgentEventBus;
  private readonly now: () => Date;

  constructor(
    private readonly extractor: TextExtractor,
    private readonly engine: OnePassEngine,
    options?: { eventBus?: AgentEventBus; now?: () => Date }
  ) {
    this.bus = options?.eventBus ?? new AgentEventBus();
    this.now = options?.now ?? (() => new Date());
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
    try {
      const texts = await this.runStep(
        "read-text",
        isPdf ? PDF_TEXT_STEP_LABEL : IMAGE_TEXT_STEP_LABEL,
        TEXT_STEP_DELAY_MS,
        () => this.readText(documentUri)
      );
      return await this.runStep("analyze", ANALYSIS_STEP_LABEL, 0, async () => {
        const pages: OnePassPageResult[] = [];
        for (const [pageIndex, text] of texts.entries()) {
          pages.push(await this.engine.readPage(text, pageIndex));
        }
        return this.toOcrResult(fuseOnePassPages(pages));
      });
    } finally {
      unsubscribe();
    }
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
          ? `Collection date "${fused.documentDate}" could not be read: today's date is prefilled — please verify`
          : "No collection date read on the document: today's date is prefilled — please verify"
      );
    }

    const result: OcrResult = { extractedDate };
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
    if (fused.doubtfulKeys.length > 0) {
      result.doubtfulKeys = fused.doubtfulKeys;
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
