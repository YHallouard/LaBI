import type { ReadingConfidence } from "../entities/ReadingConfidence";
import type { ImportWarning } from "../entities/ImportWarning";
import { v4 as uuidv4 } from "uuid";
import { BiologicalAnalysis } from "../../domain/entities/BiologicalAnalysis";
import { BiologicalAnalysisRepository } from "../../ports/repositories/BiologicalAnalysisRepository";
import { OcrService, OcrResult } from "../../ports/services/OcrService";
import { LAB_VALUE_KEYS } from "../../config/LabConfig";
import { AnalysisProgressAdapter } from "../../adapters/services/AnalysisProgressAdapter";
import { ProcessingStepCallback } from "../../ports/services/ProgressProcessor";
import { AgentEventBus } from "../../application/agents/AgentEventBus";

/** Résultat d'une extraction en attente de vérification avant enregistrement. */
export interface PendingAnalysis {
  analysis: BiologicalAnalysis;
  confidence: Record<string, ReadingConfidence>;
  warnings: ImportWarning[];
}

const SAVING_STEP_LABEL = "Saving analysis";

export class AnalyzePdfUseCase {
  private processingStepStartedCallback: ProcessingStepCallback | null = null;
  private processingStepCompletedCallback: ProcessingStepCallback | null = null;

  constructor(
    private readonly ocrService: OcrService,
    private readonly repository: BiologicalAnalysisRepository
  ) {}

  onProcessingStepStarted(callback: ProcessingStepCallback): void {
    this.processingStepStartedCallback = callback;
  }

  onProcessingStepCompleted(callback: ProcessingStepCallback): void {
    this.processingStepCompletedCallback = callback;
  }

  removeProcessingListeners(): void {
    this.processingStepStartedCallback = null;
    this.processingStepCompletedCallback = null;
  }

  getEventBus(): AgentEventBus | undefined {
    return this.ocrService.getEventBus?.();
  }

  private notifyStepStarted(step: string): void {
    if (this.processingStepStartedCallback) {
      this.processingStepStartedCallback(step);
    }
  }

  private notifyStepCompleted(step: string): void {
    if (this.processingStepCompletedCallback) {
      this.processingStepCompletedCallback(step);
    }
  }

  private emitStepStartedOnBus(label: string, stepId: string): void {
    this.ocrService.getEventBus?.()?.emit({
      type: "step.started",
      stepId,
      label,
    });
  }

  private emitStepCompletedOnBus(
    label: string,
    stepId: string,
    durationMs: number
  ): void {
    this.ocrService.getEventBus?.()?.emit({
      type: "step.completed",
      stepId,
      label,
      durationMs,
    });
  }

  /**
   * Extrait les données du PDF sans rien enregistrer : le résultat passe par
   * l'écran de vérification avant `save` (phase 4).
   */
  async extract(pdfPath: string): Promise<PendingAnalysis> {
    const progressProcessor = new AnalysisProgressAdapter(
      (step) => this.notifyStepStarted(step),
      (step) => this.notifyStepCompleted(step)
    );
    const ocrResult = await this.ocrService.extractDataFromPdf(
      pdfPath,
      progressProcessor
    );

    const analysis: BiologicalAnalysis = {
      id: uuidv4(),
      date: ocrResult.extractedDate,
      pdfSource: pdfPath,
    };

    this.addLabValuesToAnalysis(analysis, ocrResult);

    return {
      analysis,
      confidence: ocrResult.confidence ?? {},
      warnings: ocrResult.warnings ?? [],
    };
  }

  /** Enregistre une analyse (éventuellement corrigée à la vérification). */
  async save(analysis: BiologicalAnalysis): Promise<void> {
    this.notifyStepStarted(SAVING_STEP_LABEL);
    this.emitStepStartedOnBus(SAVING_STEP_LABEL, "saving-analysis");
    await this.repository.save(analysis);
    this.emitStepCompletedOnBus(SAVING_STEP_LABEL, "saving-analysis", 0);
    this.notifyStepCompleted(SAVING_STEP_LABEL);
  }

  async execute(pdfPath: string): Promise<BiologicalAnalysis> {
    try {
      const { analysis } = await this.extract(pdfPath);
      await this.save(analysis);
      return analysis;
    } catch (error) {
      console.error("Error in execute method:", error);
      throw error;
    }
  }

  private addLabValuesToAnalysis(
    analysis: BiologicalAnalysis,
    ocrResult: OcrResult
  ): void {
    LAB_VALUE_KEYS.forEach((key) => {
      const value = ocrResult[key];
      if (value !== undefined && value !== null && !(value instanceof Date)) {
        (analysis as Record<string, unknown>)[key] = value;
      }
    });
  }
}
