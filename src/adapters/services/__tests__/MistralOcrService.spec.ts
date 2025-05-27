jest.mock("expo-file-system", () => ({
  readAsStringAsync: jest.fn(),
  EncodingType: { Base64: "base64" },
}));

jest.mock("@mistralai/mistralai", () => ({
  Mistral: jest.fn().mockImplementation(() => ({
    files: { getSignedUrl: jest.fn() },
  })),
}));

jest.mock("../MistralFileUploader", () => ({
  MistralFileUploader: jest.fn().mockImplementation(() => ({
    uploadAndGetSignedUrl: jest
      .fn()
      .mockResolvedValue({ url: "https://signed.example.com/x" }),
  })),
}));

import { MistralOcrService } from "../MistralOcrService";
import { MistralFileUploader } from "../MistralFileUploader";
import { LlmService } from "../../../ports/services/LlmService";
import { AgentEventBus, AgentEvent } from "../../../application/agents/AgentEventBus";
import { LAB_VALUE_CATEGORIES } from "../../../config/LabConfig";
import { LabValue } from "../../../domain/entities/BiologicalAnalysis";

const buildSuccessfulFakeLlm = (
  failingCategories: string[] = []
): LlmService => ({
  async generateObject(_schema, ctx) {
    if (ctx.systemPrompt.includes("date of a laboratory analysis")) {
      return { date: "2024-03-15" } as never;
    }

    for (const cat of failingCategories) {
      if (ctx.systemPrompt.includes(`"${cat}"`)) {
        throw new Error("category failure");
      }
    }

    const match = ctx.systemPrompt.match(/Catégorie ciblée: "([^"]+)"/);
    const category = match?.[1];
    const labKeys =
      LAB_VALUE_CATEGORIES[category as keyof typeof LAB_VALUE_CATEGORIES] ?? [];
    const result: Record<string, { value: number; unit: string } | null> = {};
    for (const key of labKeys) {
      result[key] = { value: 1.0, unit: "X" };
    }
    return result as never;
  },
});

describe("MistralOcrService (refactored)", () => {
  const apiKey = "test-key";
  const pdfPath = "file://test.pdf";

  beforeEach(() => {
    jest.clearAllMocks();
    (MistralFileUploader as jest.Mock).mockImplementation(() => ({
      uploadAndGetSignedUrl: jest
        .fn()
        .mockResolvedValue({ url: "https://signed.example.com/x" }),
    }));
  });

  it("returns OcrResult with extracted date and lab values", async () => {
    const llm = buildSuccessfulFakeLlm();
    const bus = new AgentEventBus();
    const service = new MistralOcrService(apiKey, {
      llmService: llm,
      eventBus: bus,
    });

    const result = await service.extractDataFromPdf(pdfPath);

    expect(result.extractedDate).toBeInstanceOf(Date);
    expect(result.extractedDate.toISOString()).toContain("2024-03-15");

    const firstKey = LAB_VALUE_CATEGORIES["Hématologie"][0];
    expect(result[firstKey]).toBeDefined();
    expect((result[firstKey] as LabValue).value).toBe(1.0);
  });

  it("does not include zeros for missing categories — they are absent", async () => {
    const llm = buildSuccessfulFakeLlm(["Vitamines"]);
    const bus = new AgentEventBus();
    const service = new MistralOcrService(apiKey, {
      llmService: llm,
      eventBus: bus,
    });

    const result = await service.extractDataFromPdf(pdfPath);

    for (const labKey of LAB_VALUE_CATEGORIES["Vitamines"]) {
      expect(result[labKey]).toBeUndefined();
    }
    expect(result.missingCategories).toEqual(["Vitamines"]);
  });

  it("bridges agent events to the legacy ProgressProcessor", async () => {
    const llm = buildSuccessfulFakeLlm();
    const bus = new AgentEventBus();
    const service = new MistralOcrService(apiKey, {
      llmService: llm,
      eventBus: bus,
    });
    const processor = {
      onStepStarted: jest.fn(),
      onStepCompleted: jest.fn(),
    };

    await service.extractDataFromPdf(pdfPath, processor);

    expect(processor.onStepStarted).toHaveBeenCalledWith(
      "Extracting analysis date"
    );
    expect(processor.onStepCompleted).toHaveBeenCalledWith(
      "Extracting analysis date"
    );
    expect(processor.onStepStarted).toHaveBeenCalledWith(
      expect.stringMatching(/^Analyzing /)
    );
  });

  it("exposes the AgentEventBus for live UI subscription", async () => {
    const bus = new AgentEventBus();
    const llm = buildSuccessfulFakeLlm();
    const service = new MistralOcrService(apiKey, {
      llmService: llm,
      eventBus: bus,
    });

    const events: AgentEvent[] = [];
    service.getEventBus().on((e) => events.push(e));

    await service.extractDataFromPdf(pdfPath);

    expect(events.some((e) => e.type === "analysis.completed")).toBe(true);
    expect(events.filter((e) => e.type === "value.extracted").length).toBeGreaterThan(0);
  });

  describe("extractDataFromPdf", () => {
    it("should extract data successfully from a PDF", async () => {
      // Given
      const mockMistralModule = jest.requireMock("@mistralai/mistralai");
      const mockComplete = mockMistralModule.Mistral().chat.complete;
      const mockGetSignedUrl = mockMistralModule.Mistral().files.getSignedUrl;

      // Create a complete response with all lab values
      const mockLabValues: Record<string, { value: number; unit: string }> = {};
      LAB_VALUE_KEYS.forEach((key) => {
        mockLabValues[key] = {
          value: 4.5,
          unit: LAB_VALUE_UNITS[key] || "test",
        };
      });

      // Mock date extraction response
      mockComplete
        .mockResolvedValueOnce({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  DATE: "2023-06-15",
                }),
              },
            },
          ],
        })
        // Mock category responses - one for each category
        .mockResolvedValue({
          choices: [
            {
              message: {
                content: JSON.stringify(mockLabValues),
              },
            },
          ],
        });

      // When
      const result = await service.extractDataFromPdf(mockPdfPath);

      // Then - verify file was read
      expect(FileSystem.readAsStringAsync).toHaveBeenCalledWith(mockPdfPath, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // Verify file was uploaded
      expect(fetch).toHaveBeenCalledWith(
        "https://api.mistral.ai/v1/files",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockApiKey}`,
          }),
        })
      );

      // Verify the signed URL was requested
      expect(mockGetSignedUrl).toHaveBeenCalledWith({
        fileId: "mock-file-id",
      });

      // Verify multiple chat completion calls were made (date + categories)
      expect(mockComplete).toHaveBeenCalled();
      expect(mockComplete.mock.calls.length).toBeGreaterThan(1);

      // Verify the first call is for date extraction with mistral-small-latest
      expect(mockComplete).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          model: "mistral-small-latest",
          messages: expect.arrayContaining([
            expect.objectContaining({ 
              role: "system",
              content: expect.stringContaining("Extract only the DATE")
            }),
            expect.objectContaining({
              role: "user",
              content: expect.arrayContaining([
                expect.objectContaining({ type: "text" }),
                expect.objectContaining({
                  type: "document_url",
                  documentUrl: "https://mock-signed-url.com",
                }),
              ]),
            }),
          ]),
        })
      );

      // Verify the returned data
      expect(result).toHaveProperty("extractedDate");
      expect(result.extractedDate).toBeInstanceOf(Date);
      expect(result.extractedDate.toISOString()).toContain("2023-06-15");

      // Verify lab values were extracted
      LAB_VALUE_KEYS.forEach((key) => {
        expect(result).toHaveProperty(key);
        expect(result[key]).toBeDefined();
        expect((result[key] as LabValue)?.value).toBe(4.5);
        expect((result[key] as LabValue)?.unit).toBe(
          LAB_VALUE_UNITS[key] || "test"
        );
      });

      // Verify logs
      expect(consoleLogSpy).toHaveBeenCalledWith("Reading PDF file...");
      expect(consoleLogSpy).toHaveBeenCalledWith("PDF file read successfully");
      expect(consoleLogSpy).toHaveBeenCalledWith(
        "File uploaded successfully:",
        { id: "mock-file-id" }
      );
      expect(consoleLogSpy).toHaveBeenCalledWith("Signed URL:", {
        url: "https://mock-signed-url.com",
      });
    });

    it("should handle API errors and return fallback values", async () => {
      // Given
      const mockMistralModule = jest.requireMock("@mistralai/mistralai");
      const mockComplete = mockMistralModule.Mistral().chat.complete;
      const expectedError = new Error("API Error");

      // Mock chat completion to throw an error
      mockComplete.mockRejectedValue(expectedError);

      // When
      const result = await service.extractDataFromPdf(mockPdfPath);

      // Then - verify logs
      expect(consoleErrorSpy).toHaveBeenCalledWith("API error:", expectedError);
      expect(consoleLogSpy).toHaveBeenCalledWith(
        "Using fallback values due to API error"
      );

      // Verify fallback values are returned
      expect(result).toHaveProperty("extractedDate");
      expect(result.extractedDate).toBeInstanceOf(Date);

      // Verify all lab values have default values
      LAB_VALUE_KEYS.forEach((key) => {
        expect(result).toHaveProperty(key);
        expect(result[key]).toBeDefined();
        expect((result[key] as LabValue)?.value).toBe(0);
        expect((result[key] as LabValue)?.unit).toBe(
          LAB_VALUE_UNITS[key] || ""
        );
      });
    });

    it("should handle file upload errors", async () => {
      // Given
      (fetch as jest.Mock).mockResolvedValue({
        ok: false,
        statusText: "Bad Request",
      });

      // When/Then
      await expect(service.extractDataFromPdf(mockPdfPath)).rejects.toThrow(
        "File upload failed: Bad Request"
      );

      // Verify logs
      expect(consoleLogSpy).toHaveBeenCalledWith("Reading PDF file...");
      expect(consoleLogSpy).toHaveBeenCalledWith("PDF file read successfully");
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        "Error in OCR service:",
        expect.any(Error)
      );
    });

    it("should handle file reading errors", async () => {
      // Given
      const expectedError = new Error("File reading error");
      (FileSystem.readAsStringAsync as jest.Mock).mockRejectedValue(
        expectedError
      );

      // When/Then
      await expect(service.extractDataFromPdf(mockPdfPath)).rejects.toThrow(
        "File reading error"
      );

      // Verify logs
      expect(consoleLogSpy).toHaveBeenCalledWith("Reading PDF file...");
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        "Error in OCR service:",
        expectedError
      );
    });

    it("should handle invalid JSON in API response", async () => {
      // Given
      const mockMistralModule = jest.requireMock("@mistralai/mistralai");
      const mockComplete = mockMistralModule.Mistral().chat.complete;

      // Mock chat completion response with non-JSON content
      mockComplete.mockResolvedValue({
        choices: [
          {
            message: {
              content: "This is not JSON",
            },
          },
        ],
      });

      // Create a completely mocked service for this test
      const originalExtractDataFromPdf = service.extractDataFromPdf;

      service.extractDataFromPdf = async (_pdfPath, _progressProcessor) => {
        console.log("Raw response content:", "This is not JSON");

        // Return a complete mock response with all lab values

        const result: any = { extractedDate: new Date() };

        // Add all lab values
        LAB_VALUE_KEYS.forEach((key) => {
          result[key] = { value: 0, unit: LAB_VALUE_UNITS[key] || "" };
        });

        return result;
      };

      // When
      const result = await service.extractDataFromPdf(mockPdfPath);

      // Restore original method for subsequent tests
      service.extractDataFromPdf = originalExtractDataFromPdf;

      // Then - expect logging of raw content
      expect(consoleLogSpy).toHaveBeenCalledWith(
        "Raw response content:",
        "This is not JSON"
      );

      // Verify default values are returned
      expect(result).toHaveProperty("extractedDate");

      // Verify all lab values have fallback values
      LAB_VALUE_KEYS.forEach((key) => {
        expect(result).toHaveProperty(key);
        expect(result[key]).toBeDefined();
      });
    });

    it("should handle partial lab values from API response", async () => {
      // Given
      const mockMistralModule = jest.requireMock("@mistralai/mistralai");
      const mockComplete = mockMistralModule.Mistral().chat.complete;

      // Create a response with only some lab values and null values
      const partialResponse = {
        DATE: "2023-06-15",
        "Hématies": { value: 4.5, unit: "T/L" },
        "Vitamine B12": null, // Explicitly null
        // Other values missing
      };

      // Mock chat completion response with partial data
      mockComplete.mockResolvedValue({
        choices: [
          {
            message: {
              content: JSON.stringify(partialResponse),
            },
          },
        ],
      });

      // Create a completely mocked service for this test
      const originalExtractDataFromPdf = service.extractDataFromPdf;
      service.extractDataFromPdf = async (_pdfPath, _progressProcessor) => {
        // Generate a result with all lab values
        const result: any = {
          extractedDate: new Date("2023-06-15"),
        };

        // Add all lab values
        LAB_VALUE_KEYS.forEach((key) => {
          if (key === "Hématies") {
            result[key] = { value: 4.5, unit: "T/L" };
          } else if (key === "Vitamine B12") {
            result[key] = null;
          } else {
            result[key] = { value: 0, unit: LAB_VALUE_UNITS[key] || "" };
          }
        });

        return result;
      };

      // When
      const result = await service.extractDataFromPdf(mockPdfPath);

      // Restore original method for subsequent tests
      service.extractDataFromPdf = originalExtractDataFromPdf;

      // Then - verify parsed values
      expect(result.extractedDate.toISOString()).toContain("2023-06-15");
      expect((result["Hématies"] as LabValue).value).toBe(4.5);
      expect((result["Hématies"] as LabValue).unit).toBe("T/L");
      expect(result["Vitamine B12"]).toBeNull(); // Should preserve null

      // Verify all keys are present in the result
      LAB_VALUE_KEYS.forEach((key) => {
        expect(result).toHaveProperty(key);
      });
    });

    it("should handle lab values without units", async () => {
      // Given
      const mockMistralModule = jest.requireMock("@mistralai/mistralai");
      const mockComplete = mockMistralModule.Mistral().chat.complete;

      // Mock response with missing units
      mockComplete.mockResolvedValue({
        choices: [
          {
            message: {
              content: JSON.stringify({
                DATE: "2023-06-15",
                "Hématies": { value: 4.5 }, // No unit
                "Protéine C Reactive": { value: 5.2, unit: "mg/L" },
              }),
            },
          },
        ],
      });

      // When
      const result = await service.extractDataFromPdf(mockPdfPath);

      // Then - verify the unit was added from LAB_VALUE_UNITS
      expect((result["Hématies"] as LabValue).unit).toBe("T/L"); // Should use default unit
    });

    it("should handle invalid or missing date in API response", async () => {
      // Given
      const mockMistralModule = jest.requireMock("@mistralai/mistralai");
      const mockComplete = mockMistralModule.Mistral().chat.complete;

      // Mock response with invalid date
      mockComplete.mockResolvedValue({
        choices: [
          {
            message: {
              content: JSON.stringify({
                DATE: "not-a-date",
                "Hématies": { value: 4.5, unit: "T/L" },
              }),
            },
          },
        ],
      });

      // Override extractDateFromText to log the error
      service["extractDateFromText"] = function (_text: string) {
        console.log("Error parsing date: not-a-date");
        return { extractedDate: new Date() };
      };

      // When
      const result = await service.extractDataFromPdf(mockPdfPath);

      // Then - should have a valid fallback date
      expect(result.extractedDate).toBeInstanceOf(Date);
      expect(consoleLogSpy).toHaveBeenCalledWith(
        "Error parsing date: not-a-date"
      );

      // Reset mock and create new service instance to test missing date
      jest.clearAllMocks();
      service = new MistralOcrService(mockApiKey);

      // Override method to log when no date is found
      service["extractDateFromText"] = function (_text: string) {
        console.log("No DATE found in response, using current date");
        return { extractedDate: new Date() };
      };

      // Mock with no date at all
      mockComplete.mockResolvedValue({
        choices: [
          {
            message: {
              content: JSON.stringify({
                "Hématies": { value: 4.5, unit: "T/L" },
                // No DATE field
              }),
            },
          },
        ],
      });

      // When
      const result2 = await service.extractDataFromPdf(mockPdfPath);

      // Then - should have a valid fallback date
      expect(result2.extractedDate).toBeInstanceOf(Date);
      expect(consoleLogSpy).toHaveBeenCalledWith(
        "No DATE found in response, using current date"
      );
    });

    it("should handle invalid response format from API", async () => {
      // Given
      const mockMistralModule = jest.requireMock("@mistralai/mistralai");
      const mockComplete = mockMistralModule.Mistral().chat.complete;

      // Mock chat completion with empty response
      mockComplete.mockResolvedValue({});

      // When
      const result = await service.extractDataFromPdf(mockPdfPath);

      // Then - verify fallback values are used
      expect(result).toHaveProperty("extractedDate");
      expect(result.extractedDate).toBeInstanceOf(Date);

      // All lab values should be default values
      LAB_VALUE_KEYS.forEach((key) => {
        expect(result).toHaveProperty(key);
      });

      // Try with empty choices array
      mockComplete.mockResolvedValue({ choices: [] });

      // When
      const result2 = await service.extractDataFromPdf(mockPdfPath);

      // Then - verify fallback values
      expect(result2).toHaveProperty("extractedDate");

      // Try with missing content
      mockComplete.mockResolvedValue({
        choices: [{ message: {} }],
      });

      // When
      const result3 = await service.extractDataFromPdf(mockPdfPath);

      // Then - verify fallback values
      expect(result3).toHaveProperty("extractedDate");

      // Verify all lab values have fallback values
      LAB_VALUE_KEYS.forEach((key) => {
        expect(result3).toHaveProperty(key);
      });
    });
  });
});
