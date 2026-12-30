import type { ReadingConfidence } from "../../domain/entities/ReadingConfidence";
import type { ImportWarning } from "../../domain/entities/ImportWarning";
import { LabValue } from "../../domain/entities/BiologicalAnalysis";
import { ProgressProcessor } from "./ProgressProcessor";
import type { AgentEventBus } from "../../application/agents/AgentEventBus";

export interface OcrResult {
  extractedDate: Date;
  missingCategories?: string[];
  /** Confiance de lecture, par clé. */
  confidence?: Record<string, ReadingConfidence>;
  /** Points à vérifier (unité convertie, hors liste, date absente…). */
  warnings?: ImportWarning[];
  [key: string]:
    | Date
    | LabValue
    | null
    | undefined
    | string[]
    | ImportWarning[]
    | Record<string, ReadingConfidence>;
}

export interface OcrService {
  extractDataFromPdf(
    pdfPath: string,
    progressProcessor?: ProgressProcessor
  ): Promise<OcrResult>;
  getEventBus?(): AgentEventBus | undefined;
}
