import {
  SyncingServicePort,
  SyncRole,
  SyncStatus,
  SyncProgress,
  SyncDeviceInfo,
} from "../../ports/services/SyncingServicePort";
import { DatabaseStoragePort } from "../../ports/infrastructure/DatabaseStoragePort";
import { ResetDatabaseUseCase } from "./ResetDatabaseUseCase";
import { BiologicalAnalysisRepository } from "../../ports/repositories/BiologicalAnalysisRepository";
import { UserProfileRepository } from "../../ports/repositories/UserProfileRepository";
import { ProfileServicePort } from "../../ports/services/ProfileServicePort";
import { BiologicalAnalysis } from "../../domain/entities/BiologicalAnalysis";
import { UserProfile } from "../../domain/UserProfile";
import * as FileSystem from "expo-file-system/legacy";
// import { InMemorySyncService } from '../../adapters/services/InMemorySyncService';

const DISCONNECT_DELAY_MS = 2000;
const INVALID_DATA = "The received data is not a Héméa backup";
const NOTHING_TO_IMPORT = "The other device has no analyses to send";

/** Refus prononcés avant de toucher à la base. */
const UNTOUCHED = [INVALID_DATA, NOTHING_TO_IMPORT];

/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

const isRow = (value: unknown): value is Row =>
  typeof value === "object" && value !== null;

const hasValidDate = (value: unknown): boolean =>
  value != null && !Number.isNaN(new Date(value as string).getTime());

const parseReceivedData = (
  data: unknown
): { analyses: Row[]; profile: Row | null } => {
  const analyses = isRow(data) ? data.biological_analyses : null;
  const profiles = (isRow(data) && data.user_profile) || [];
  const isValid =
    Array.isArray(analyses) &&
    analyses.every((row) => isRow(row) && row.id && hasValidDate(row.date)) &&
    Array.isArray(profiles) &&
    profiles.every((row) => isRow(row) && hasValidDate(row.birthDate));
  if (!isValid) throw new Error(INVALID_DATA);
  return { analyses, profile: profiles[0] ?? null };
};

export interface SyncProgressCallback {
  (progress: SyncProgress): void;
}

export class SyncDevicesUseCase {
  private syncingService: SyncingServicePort;
  private databaseStoragePort: DatabaseStoragePort;
  private biologicalAnalysisRepository: BiologicalAnalysisRepository;
  private userProfileRepository: UserProfileRepository;
  private resetDatabaseUseCase: ResetDatabaseUseCase;
  private progressCallback: SyncProgressCallback | null = null;
  private deviceName: string;
  private currentRole: SyncRole | null = null;
  private pendingDisconnect: ReturnType<typeof setTimeout> | null = null;

  constructor(
    syncingService: SyncingServicePort,
    databaseStoragePort: DatabaseStoragePort,
    biologicalAnalysisRepository: BiologicalAnalysisRepository,
    userProfileRepository: UserProfileRepository,
    profileService: ProfileServicePort,
    deviceName: string
  ) {
    this.syncingService = syncingService;
    this.databaseStoragePort = databaseStoragePort;
    this.biologicalAnalysisRepository = biologicalAnalysisRepository;
    this.userProfileRepository = userProfileRepository;
    this.resetDatabaseUseCase = new ResetDatabaseUseCase(
      databaseStoragePort,
      profileService
    );
    this.deviceName = deviceName;
  }

  async initialize(): Promise<void> {
    try {
      await this.syncingService.initialize();
      this.setupEventListeners();
    } catch (error) {
      console.error("Error initializing primary sync service:", error);

      // // Try to create a fallback service if the primary one fails
      // try {
      //   this.syncingService = new InMemorySyncService();
      //   await this.syncingService.initialize();
      //   this.setupEventListeners();
      //   console.log('Successfully initialized fallback sync service');
      // } catch (fallbackError) {
      //   console.error('Error initializing fallback sync service:', fallbackError);
      //   throw new Error(`Failed to initialize sync service: ${error instanceof Error ? error.message : 'Unknown error'}`);
      // }
    }
  }

  setProgressCallback(callback: SyncProgressCallback): void {
    this.progressCallback = callback;
    this.syncingService.onTransferProgress((progress) => {
      if (this.progressCallback) {
        this.progressCallback(progress);
      }
    });
  }

  async startListening(): Promise<void> {
    await this.syncingService.startAdvertising(this.deviceName);
    await this.syncingService.startScanning();
    this.notifyProgress(SyncStatus.IDLE, 0, "Listening for devices");
  }

  async stopListening(): Promise<void> {
    this.cancelPendingDisconnect();
    await this.syncingService.stopAdvertising();
    await this.syncingService.stopScanning();
    await this.syncingService.disconnect();
    this.currentRole = null;
    this.notifyProgress(SyncStatus.IDLE, 0, "Sync service stopped");
  }

  async startAsSender(): Promise<void> {
    await this.closePreviousSession();
    this.currentRole = SyncRole.SENDER;
    // Already advertising from startListening — stop scanning so we don't initiate outbound
    await this.syncingService.stopScanning();
    this.notifyProgress(SyncStatus.IDLE, 0, "Waiting for receiver to connect");
  }

  async startAsReceiver(): Promise<void> {
    await this.closePreviousSession();
    this.currentRole = SyncRole.RECEIVER;

    // Set up auto data reception callback for when data arrives
    /* eslint-disable @typescript-eslint/no-explicit-any */
    this.syncingService.setAutoDataReceptionCallback(async (data: any) => {
      // L'import remplace toute la base : jamais hors du rôle « Recevoir ».
      if (this.currentRole !== SyncRole.RECEIVER) return;
      console.log(
        "[SyncDevicesUseCase] Auto data reception triggered, starting import process..."
      );
      try {
        await this.performDataImport(data);
      } catch (error) {
        console.error("[SyncDevicesUseCase] Error in auto data import:", error);
        this.currentRole = null;
        this.notifyProgress(
          SyncStatus.ERROR,
          0,
          error instanceof Error && UNTOUCHED.includes(error.message)
            ? error.message
            : `Failed to import received data: ${error}`
        );
      }
    });

    // Scanning is already active from startListening() — do NOT call
    // startScanning() again as it clears discoveredDevices, which would
    // cause the subsequent connectToDevice() to fail.
    this.notifyProgress(SyncStatus.SCANNING, 0, "Scanning for sender devices");
  }

  async connectToDevice(deviceId: string): Promise<boolean> {
    const connected = await this.syncingService.connectToDevice(deviceId);
    // Sans connexion, n'importe quel appareil pourrait encore déclencher l'import.
    if (!connected) this.currentRole = null;

    if (connected && this.currentRole === SyncRole.RECEIVER) {
      this.notifyProgress(
        SyncStatus.CONNECTED,
        0,
        "Connected to sender, waiting for data"
      );
    }

    return connected;
  }

  getDiscoveredDevices(): SyncDeviceInfo[] {
    return this.syncingService.getDiscoveredDevices();
  }

  async startSync(): Promise<boolean> {
    try {
      console.log(
        "[SyncDevicesUseCase] startSync called with role:",
        this.currentRole
      );

      if (this.currentRole === SyncRole.SENDER) {
        console.log(
          "[SyncDevicesUseCase] Taking SENDER path - calling sendData()"
        );
        return await this.sendData();
      } else if (this.currentRole === SyncRole.RECEIVER) {
        console.log(
          "[SyncDevicesUseCase] Taking RECEIVER path - calling receiveData()"
        );
        return await this.receiveData();
      } else {
        console.error(
          "[SyncDevicesUseCase] No role set! currentRole is:",
          this.currentRole
        );
        throw new Error("Role not set before starting sync");
      }
    } catch (error) {
      console.error("[SyncDevicesUseCase] Error in startSync:", error);
      this.notifyProgress(SyncStatus.ERROR, 0, `Sync failed: ${error}`);
      return false;
    }
  }

  async stopSync(): Promise<void> {
    this.cancelPendingDisconnect();
    console.log(
      "[SyncDevicesUseCase] Stopping sync and cleaning up session..."
    );

    if (this.currentRole === SyncRole.SENDER) {
      await this.syncingService.stopAdvertising();
    } else if (this.currentRole === SyncRole.RECEIVER) {
      await this.syncingService.stopScanning();
    }

    // Disconnect and clear session
    await this.syncingService.disconnect();

    // Clear discovered devices to prevent duplicates
    await this.clearDiscoveredDevices();

    // Reset role and notify
    this.currentRole = null;
    this.notifyProgress(SyncStatus.IDLE, 0, "Sync stopped");

    console.log("[SyncDevicesUseCase] Sync stopped and session cleaned up");
  }

  private setupEventListeners(): void {
    this.syncingService.onDeviceDiscovered((device) => {
      console.log("[SyncDevicesUseCase] Device discovered:", device);
    });

    this.syncingService.onConnectionStateChanged((connected, deviceId) => {
      if (connected && this.currentRole === SyncRole.SENDER && deviceId) {
        this.notifyProgress(
          SyncStatus.CONNECTED,
          0,
          "Receiver connected, ready to send data"
        );
      } else if (!connected) {
        if (this.currentRole === SyncRole.RECEIVER) this.currentRole = null;
        this.notifyProgress(SyncStatus.IDLE, 0, "Device disconnected");
      }
    });
  }

  private async sendData(): Promise<boolean> {
    try {
      console.log(
        "[SyncDevicesUseCase] sendData called - preparing to export data"
      );
      this.notifyProgress(SyncStatus.TRANSFERRING, 0, "Preparing data to send");

      const allData = await this.databaseStoragePort.exportData();
      console.log("[SyncDevicesUseCase] Data exported:", {
        dataType: typeof allData,
        dataKeys:
          allData && typeof allData === "object"
            ? Object.keys(allData)
            : "not an object",
        tablesCount: allData?.tables
          ? Object.keys(allData.tables).length
          : "no tables property",
        tablesKeys: allData?.tables ? Object.keys(allData.tables) : "no tables",
      });

      // Convert profile images to base64 for transfer
      await this.convertProfileImagesToBase64(allData);

      console.log("[SyncDevicesUseCase] Sending data via syncingService...");
      const success = await this.syncingService.sendData(allData);
      console.log("[SyncDevicesUseCase] Send data result:", success);

      if (success) {
        this.notifyProgress(
          SyncStatus.COMPLETED,
          100,
          "Data sent successfully"
        );
        // Automatically clean up after successful send
        await this.performPostSyncCleanup();
      }

      return success;
    } catch (error) {
      console.error("[SyncDevicesUseCase] Error in sendData:", error);
      this.notifyProgress(SyncStatus.ERROR, 0, `Failed to send data: ${error}`);
      return false;
    }
  }

  /* eslint-disable @typescript-eslint/no-explicit-any */
  private async convertProfileImagesToBase64(data: any): Promise<void> {
    if (data.user_profile && Array.isArray(data.user_profile)) {
      for (const profile of data.user_profile) {
        if (profile.profileImage && typeof profile.profileImage === "string") {
          try {
            // The DB stores only the filename (e.g. "profile_image.jpg"),
            // resolve it to a full path before reading.
            const imagePath =
              profile.profileImage.startsWith("file://") ||
              profile.profileImage.startsWith("/")
                ? profile.profileImage
                : FileSystem.documentDirectory + profile.profileImage;

            console.log(
              "[SyncDevicesUseCase] Converting profile image to base64:",
              imagePath
            );
            this.notifyProgress(
              SyncStatus.TRANSFERRING,
              25,
              "Processing profile image"
            );

            // Check if file exists
            const fileInfo = await FileSystem.getInfoAsync(imagePath);
            if (fileInfo.exists) {
              // Detect image format from file extension
              const imageFormat = getImageFormat(imagePath);

              // Read file as base64
              const base64Data = await FileSystem.readAsStringAsync(imagePath, {
                encoding: FileSystem.EncodingType.Base64,
              });

              // Store as base64 with data URL prefix and correct MIME type
              profile.profileImage = `data:image/${imageFormat};base64,${base64Data}`;
              console.log(
                "[SyncDevicesUseCase] Profile image converted to base64 successfully"
              );
            } else {
              console.warn(
                "[SyncDevicesUseCase] Profile image file does not exist:",
                imagePath
              );
              profile.profileImage = null;
            }
          } catch (error) {
            console.error(
              "[SyncDevicesUseCase] Error converting profile image to base64:",
              error
            );
            profile.profileImage = null;
          }
        }
      }
    }
  }

  private async receiveData(): Promise<boolean> {
    try {
      this.notifyProgress(
        SyncStatus.TRANSFERRING,
        0,
        "Waiting to receive data"
      );

      // Receive data
      this.notifyProgress(SyncStatus.TRANSFERRING, 20, "Receiving data");
      console.log("[SyncDevicesUseCase] Starting to receive data...");
      const receivedData = await this.syncingService.receiveData();

      // Use the shared import method
      await this.performDataImport(receivedData);

      return true;
    } catch (error) {
      console.error("[SyncDevicesUseCase] Error in receiveData:", error);
      this.notifyProgress(
        SyncStatus.ERROR,
        0,
        `Failed to receive data: ${error}`
      );
      return false;
    }
  }

  /* eslint-disable @typescript-eslint/no-explicit-any */
  private async performDataImport(receivedData: any): Promise<void> {
    console.log("[SyncDevicesUseCase] Starting data import process...");
    this.notifyProgress(
      SyncStatus.TRANSFERRING,
      10,
      "Preparing database for sync"
    );

    // L'import remplace toute la base : tout vérifier avant de rien effacer.
    const received = parseReceivedData(receivedData);
    const previousAnalyses = await this.biologicalAnalysisRepository.getAll();
    const previousProfile = await this.userProfileRepository.retrieve();
    if (received.analyses.length === 0 && previousAnalyses.length > 0) {
      throw new Error(NOTHING_TO_IMPORT);
    }

    try {
      await this.resetDatabaseUseCase.execute();

      this.notifyProgress(
        SyncStatus.TRANSFERRING,
        30,
        "Importing biological analyses"
      );
      await this.importBiologicalAnalyses(received.analyses);

      if (received.profile) {
        this.notifyProgress(
          SyncStatus.TRANSFERRING,
          60,
          "Importing user profile"
        );
        await this.importUserProfile(received.profile);
      } else if (previousProfile) {
        await this.userProfileRepository.save(previousProfile);
      }
    } catch (error) {
      console.error("[SyncDevicesUseCase] Import failed, restoring:", error);
      await this.restore(previousAnalyses, previousProfile);
      throw error;
    }

    this.notifyProgress(
      SyncStatus.COMPLETED,
      100,
      "Data received and imported successfully"
    );
    await this.performPostSyncCleanup();
  }

  private async restore(
    analyses: BiologicalAnalysis[],
    profile: UserProfile | null
  ): Promise<void> {
    try {
      await this.resetDatabaseUseCase.execute();
      for (const analysis of analyses) {
        await this.biologicalAnalysisRepository.save(analysis);
      }
      if (profile) await this.userProfileRepository.save(profile);
    } catch (error) {
      console.error("[SyncDevicesUseCase] Restore failed:", error);
    }
  }

  /* eslint-disable @typescript-eslint/no-explicit-any */
  private async importBiologicalAnalyses(analysesData: any[]): Promise<void> {
    console.log(
      `[SyncDevicesUseCase] Importing ${analysesData.length} biological analyses`
    );

    for (const analysisData of analysesData) {
      try {
        const analysis: BiologicalAnalysis = {
          id: analysisData.id,
          date: new Date(analysisData.date),
          pdfSource: analysisData.pdf_source || undefined,
        };

        // Parse lab values if present
        if (analysisData.lab_values) {
          try {
            const labValues = JSON.parse(analysisData.lab_values);
            Object.assign(analysis, labValues);
          } catch (parseError) {
            console.warn(
              `Failed to parse lab values for analysis ${analysisData.id}:`,
              parseError
            );
          }
        }

        await this.biologicalAnalysisRepository.save(analysis);
        console.log(`[SyncDevicesUseCase] Saved analysis: ${analysis.id}`);
      } catch (error) {
        console.error(
          `[SyncDevicesUseCase] Failed to save analysis ${analysisData.id}:`,
          error
        );
        throw error;
      }
    }
  }

  /* eslint-disable @typescript-eslint/no-explicit-any */
  private async importUserProfile(profileData: any): Promise<void> {
    console.log("[SyncDevicesUseCase] Importing user profile");

    try {
      // Convert base64 image back to file if present
      let profileImageRef = profileData.profileImage;
      if (profileImageRef && profileImageRef.startsWith("data:image/")) {
        const savedPath = await this.convertBase64ToFile(profileImageRef);
        // Store only the filename — resolveProfileImageUri() reconstructs
        // the full path at render time from FileSystem.documentDirectory.
        profileImageRef = savedPath ? savedPath.split("/").pop()! : null;
      }

      const userProfile: UserProfile = {
        id: String(profileData.id),
        firstName: profileData.firstName,
        lastName: profileData.lastName,
        name: `${profileData.firstName} ${profileData.lastName}`.trim(),
        birthDate: new Date(profileData.birthDate),
        gender: profileData.gender,
        profileImage: profileImageRef,
        pinnedMetrics: parsePinnedMetrics(profileData.pinnedMetrics),
      };

      await this.userProfileRepository.save(userProfile);
      console.log("[SyncDevicesUseCase] User profile saved successfully");
    } catch (error) {
      console.error("[SyncDevicesUseCase] Failed to save user profile:", error);
      throw error;
    }
  }

  private async convertBase64ToFile(
    base64Data: string
  ): Promise<string | null> {
    try {
      console.log("[SyncDevicesUseCase] Converting base64 to file");
      this.notifyProgress(SyncStatus.TRANSFERRING, 75, "Saving profile image");

      // Extract MIME type and base64 content from data URL
      const [mimeSection, base64Content] = base64Data.split(",");
      if (!base64Content || !mimeSection) {
        console.error("[SyncDevicesUseCase] Invalid base64 data format");
        return null;
      }

      const fileUri = CreateFileUriFromMimeSection(mimeSection);

      await FileSystem.writeAsStringAsync(fileUri, base64Content, {
        encoding: FileSystem.EncodingType.Base64,
      });

      console.log("[SyncDevicesUseCase] Profile image saved to:", fileUri);
      return fileUri;
    } catch (error) {
      console.error(
        "[SyncDevicesUseCase] Error converting base64 to file:",
        error
      );
      return null;
    }
  }

  private notifyProgress(
    status: SyncStatus,
    progress: number,
    message?: string
  ): void {
    if (this.progressCallback) {
      this.progressCallback({ status, progress, message });
    }
  }

  /** À appeler quand un échange échoue : plus rien ne sera importé. */
  async endSession(): Promise<void> {
    const wasSender = this.currentRole === SyncRole.SENDER;
    this.currentRole = null;
    this.cancelPendingDisconnect();
    await this.syncingService.disconnect();
    // `startAsSender` avait arrêté la recherche des appareils.
    if (wasSender) await this.syncingService.startScanning();
  }

  /** L'écoute continue ; seule la connexion se ferme, le temps que l'envoi se termine. */
  private async performPostSyncCleanup(): Promise<void> {
    const wasSender = this.currentRole === SyncRole.SENDER;
    this.currentRole = null;
    this.cancelPendingDisconnect();
    this.pendingDisconnect = setTimeout(() => {
      this.pendingDisconnect = null;
      this.syncingService
        .disconnect()
        .catch((error) =>
          console.error("[SyncDevicesUseCase] Disconnect failed:", error)
        );
    }, DISCONNECT_DELAY_MS);

    try {
      if (wasSender) await this.syncingService.startScanning();
    } catch (error) {
      console.error("[SyncDevicesUseCase] Scan restart failed:", error);
    }
  }

  private cancelPendingDisconnect(): boolean {
    if (!this.pendingDisconnect) return false;
    clearTimeout(this.pendingDisconnect);
    this.pendingDisconnect = null;
    return true;
  }

  /** Une déconnexion différée ne doit pas couper l'échange suivant. */
  private async closePreviousSession(): Promise<void> {
    if (this.cancelPendingDisconnect()) await this.syncingService.disconnect();
  }

  private async clearDiscoveredDevices(): Promise<void> {
    console.log("[SyncDevicesUseCase] Clearing discovered devices");
    this.syncingService.clearDiscoveredDevices();
  }
}

const parsePinnedMetrics = (raw: unknown): string[] => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

const getImageFormat = (filePath: string): string => {
  const extension = filePath.toLowerCase().split(".").pop();
  switch (extension) {
    case "png":
      return "png";
    case "gif":
      return "gif";
    case "webp":
      return "webp";
    case "jpg":
    case "jpeg":
    default:
      return "jpeg";
  }
};

const CreateFileUriFromMimeSection = (mimeSection: string): string => {
  const mimeType = mimeSection.match(/data:image\/([^;]+)/);
  const imageFormat = mimeType ? mimeType[1] : "jpeg";
  const extension = imageFormat === "jpeg" ? "jpg" : imageFormat;

  const filename = `profile_image.${extension}`;
  const fileUri = `${FileSystem.documentDirectory}${filename}`;
  return fileUri;
};
