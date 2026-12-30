import type { ImportWarning } from "../../domain/entities/ImportWarning";
import { LabValue } from "../../domain/entities/BiologicalAnalysis";
import { ProgressProcessor } from "./ProgressProcessor";
import type { AgentEventBus } from "../../application/agents/AgentEventBus";

export interface OcrResult {
  extractedDate: Date;
  missingCategories?: string[];
  /** Clés dont la valeur est incertaine, à signaler à la vérification. */
  doubtfulKeys?: string[];
  /** Points à vérifier (unité convertie, hors liste, date absente…). */
  warnings?: ImportWarning[];
  [key: string]:
    | Date
    | LabValue
    | null
    | undefined
    | string[]
    | ImportWarning[];
}

export interface OcrService {
  extractDataFromPdf(
    pdfPath: string,
    progressProcessor?: ProgressProcessor
  ): Promise<OcrResult>;
  getEventBus?(): AgentEventBus | undefined;
}
