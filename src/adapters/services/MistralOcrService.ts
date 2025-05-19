import { OcrResult, OcrService } from "../../ports/services/OcrService";
import { ProgressProcessor } from "../../ports/services/ProgressProcessor";
import { LAB_VALUE_KEYS, LAB_VALUE_UNITS } from "../../config/LabConfig";
import { AgentEventBus } from "../../application/agents/AgentEventBus";
import {
  LabExtractionAgent,
  LabExtractionResult,
} from "../../application/agents/LabExtractionAgent";
import { LlmService } from "../../ports/services/LlmService";
import { MistralLlmService } from "./MistralLlmService";
import { MistralFileUploader } from "./MistralFileUploader";
import { CategoryExtractionDTO } from "../../domain/schemas/LabSchemas";

export class MistralOcrService implements OcrService {
  private readonly fileUploader: MistralFileUploader;
  private readonly llmService: LlmService;
  private readonly bus: AgentEventBus;

  constructor(
    apiKey: string,
    options?: {
      fileUploader?: MistralFileUploader;
      llmService?: LlmService;
      eventBus?: AgentEventBus;
    }
  ) {
    this.fileUploader =
      options?.fileUploader ?? new MistralFileUploader(apiKey);
    this.llmService = options?.llmService ?? new MistralLlmService(apiKey);
    this.bus = options?.eventBus ?? new AgentEventBus();
  }

  getEventBus(): AgentEventBus {
    return this.bus;
  }

  async extractDataFromPdf(
    pdfPath: string,
    progressProcessor?: ProgressProcessor
  ): Promise<OcrResult> {
    let uploadedFileId: string | null = null;

    try {
      console.log("Reading PDF file...");

      const base64String = await this.readPdfAsBase64(pdfPath);
      const mockFile = this.createMockFileFromBase64(base64String);

      console.log("PDF file read successfully");

      try {
        const uploadedPdf = await this.uploadFile(mockFile);
        uploadedFileId = uploadedPdf.id;
        console.log("File uploaded successfully:", uploadedPdf);

        const signedUrl = await this.getSignedUrlForFile(uploadedPdf.id);
        console.log("Signed URL:", signedUrl);

        try {
          // Process each category separately
          const result: OcrResult = {
            extractedDate: new Date(),
          } as OcrResult;

          // Extract date first with a minimal request
          if (progressProcessor) {
            progressProcessor.onStepStarted("Extracting date");
          }
          const dateResponse = await this.sendChatCompletionRequestForDate(
            signedUrl.url
          );
          const dateContent = this.extractContentFromResponse(dateResponse);
          const dateData = this.extractDateFromText(dateContent);

          if (dateData.extractedDate) {
            result.extractedDate = dateData.extractedDate;
          }

          console.log("Extracted date:", result.extractedDate);
          if (progressProcessor) {
            progressProcessor.onStepCompleted("Extracting date");
          }

          // Process each category separately
          for (const [category, labKeys] of Object.entries(
            LAB_VALUE_CATEGORIES
          )) {
            const stepName = `Analyzing ${category}`;
            console.log(
              `Processing category: ${category} with ${labKeys.length} lab values`
            );

            if (progressProcessor) {
              progressProcessor.onStepStarted(stepName);
            }

            const categoryResponse =
              await this.sendChatCompletionRequestForCategory(
                signedUrl.url,
                category,
                labKeys
              );
            const categoryContent =
              this.extractContentFromResponse(categoryResponse);
            const categoryData = this.extractDataFromText(categoryContent);

            console.log(`Extracted data for ${category}:`, categoryData);

            // Merge category data into result
            this.mergeDataIntoResult(result, categoryData);

            if (progressProcessor) {
              progressProcessor.onStepCompleted(stepName);
            }
          }

          console.log("Final merged result:", result);
          return result;
        } catch (apiError) {
          console.error("API error:", apiError);
          return this.createFallbackResult();
        }
      } finally {
        // Nettoyage du fichier téléchargé
        if (uploadedFileId) {
          try {
            // Notification du début du nettoyage
            if (progressProcessor) {
              progressProcessor.onStepStarted("Delete Document From Mistral");
            }
            
            // Supprimer le fichier
            await this.deleteFile(uploadedFileId);
            console.log(`File with ID ${uploadedFileId} deleted successfully`);
            
            // Notification de la fin du nettoyage
            if (progressProcessor) {
              progressProcessor.onStepCompleted("Delete Document From Mistral");
            }
          } catch (cleanupError) {
            console.error("Error cleaning up file:", cleanupError);
            // Marquer l'étape comme terminée même en cas d'erreur pour ne pas bloquer l'UI
            if (progressProcessor) {
              progressProcessor.onStepCompleted("Delete Document From Mistral");
            }
          }
        }
      }
    } catch (error) {
      console.error("Error in OCR service:", error);
      throw error;
    }
  }

  private toOcrResult(extraction: LabExtractionResult): OcrResult {
    const result: OcrResult = {
      extractedDate: extraction.extractedDate,
    };

    for (const [, data] of Object.entries(extraction.byCategory)) {
      this.mergeCategoryIntoResult(result, data);
    }

    if (extraction.missingCategories.length > 0) {
      (result as Record<string, unknown>).missingCategories =
        extraction.missingCategories;
    }

    return result;
  }

  private mergeCategoryIntoResult(
    result: OcrResult,
    data: CategoryExtractionDTO
  ): void {
    for (const [key, value] of Object.entries(data)) {
      if (!LAB_VALUE_KEYS.includes(key)) continue;
      if (value === null) continue;
      if (typeof value.value !== "number") continue;
      result[key] = {
        value: value.value,
        unit: value.unit && value.unit.length > 0
          ? value.unit
          : LAB_VALUE_UNITS[key] ?? "",
      };
    }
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

  private async deleteFile(fileId: string): Promise<void> {
    const response = await fetch(`https://api.mistral.ai/v1/files/${fileId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`File deletion failed: ${response.statusText}`);
    }
  }
}
