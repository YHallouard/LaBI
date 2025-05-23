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

    return response.json();
  }

  private async getSignedUrlForFile(fileId: string): Promise<{ url: string }> {
    return await this.client.files.getSignedUrl({
      fileId: fileId,
    });
  }

  private async sendChatCompletionRequestForCategory(
    documentUrl: string,
    category: string,
    labKeys: string[]
  ) {
    return await this.client.chat.complete({
      model: "mistral-medium-latest",//"mistral-large-latest",
      messages: [
        {
          role: "system",
          content: this.createSystemPromptForCategory(category, labKeys),
        },
        {
          role: "user",
          content: this.createUserPromptWithDocumentUrlForCategory(
            documentUrl,
            category,
            labKeys
          ),
        },
      ],
    });
  }

  private async sendChatCompletionRequestForDate(documentUrl: string) {
    return await this.client.chat.complete({
      model: "mistral-small-latest",
      messages: [
        {
          role: "system",
          content:
            'Extract only the DATE of the laboratory analysis. It should be in the header of the first page. Return in JSON format: {"DATE": "YYYY-MM-DD"}. No other text.',
        },
        {
          role: "user",
          content: this.createUserPromptWithDocumentUrlForDate(documentUrl),
        },
      ],
    });
  }

  private createSystemPromptForCategory(
    category: string,
    labKeys: string[]
  ): string {
    return `Please extract only the following laboratory values from the "${category}" category: ${labKeys
      .map((key) => `${key} (${LAB_VALUE_UNITS[key]})`)
      .join(", ")}. 

IMPORTANT: For any lab values not found in the document, use null instead of omitting them. Format must be: {"lab_value_name": null} for missing values.

Return only JSON data with no additional text or explanation.`;
  }

  /* eslint-disable @typescript-eslint/no-explicit-any */
  private createUserPromptWithDocumentUrlForCategory(
    documentUrl: string,
    category: string,
    labKeys: string[]
  ): any[] {
    return [
      {
        type: "text",
        text: `Extrait uniquement les valeurs suivantes de la catégorie "${category}" dans cette analyse de laboratoire sous forme de json: ${labKeys.join(
          ", "
        )}. 
                    
IMPORTANT: Pour les valeurs qui ne sont pas présentes dans le document, utilise null au lieu de les omettre.

Exemple attendu: 
{
  "${labKeys[0]}": {"value": 4.5, "unit": "${LAB_VALUE_UNITS[labKeys[0]]}"},
  "${labKeys[1]}": null
}`,
      },
      {
        type: "document_url",
        documentUrl: documentUrl,
      },
    ];
  }

  /* eslint-disable @typescript-eslint/no-explicit-any */
  private createUserPromptWithDocumentUrlForDate(documentUrl: string): any[] {
    return [
      {
        type: "text",
        text: `Extrait uniquement la DATE de cette analyse de laboratoire au format YYYY-MM-DD.
        
Retourne seulement: {"DATE": "YYYY-MM-DD"}`,
      },
      {
        type: "document_url",
        documentUrl: documentUrl,
      },
    ];
  }

  /* eslint-disable @typescript-eslint/no-explicit-any */
  private extractContentFromResponse(chatResponse: any): string {
    if (!chatResponse.choices || chatResponse.choices.length === 0) {
      throw new Error("Invalid response format from Mistral API");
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
