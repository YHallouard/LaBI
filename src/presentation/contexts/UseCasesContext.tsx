import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import * as SplashScreen from "expo-splash-screen";

import { initializeApp } from "../../infrastructure/AppInitializer";
import { RepositoryFactory } from "../../infrastructure/repositories/RepositoryFactory";
import { ProfileService } from "../../domain/services/ProfileService";
import { getDatabaseStorage } from "../../infrastructure/database/DatabaseInitializer";
import { StoredReadingStats } from "../../adapters/services/StoredReadingStats";
import { OnDeviceOcrService } from "../../adapters/services/OnDeviceOcrService";
import { NativeTextExtractor } from "../../adapters/services/NativeTextExtractor";
import { OrtWordPassEngine } from "../../adapters/services/OrtWordPassEngine";
import { BundledModelSource } from "../../adapters/services/BundledModelSource";
import { ModelSource } from "../../ports/services/ModelSource";

import {
  GetAnalysesUseCase,
  GetAnalysisByIdUseCase,
  GetLabTestDataUseCase,
} from "../../domain/usecases/GetAnalysesUseCase";
import { AnalyzePdfUseCase } from "../../domain/usecases/AnalyzePdfUseCase";
import { UpdateAnalysisUseCase } from "../../domain/usecases/UpdateAnalysisUseCase";
import { DeleteAnalysisUseCase } from "../../domain/usecases/DeleteAnalysisUseCase";
import { CalculateStatisticsUseCase } from "../../domain/usecases/CalculateStatisticsUseCase";
import { ResetDatabaseUseCase } from "../../domain/usecases/ResetDatabaseUseCase";
import { ReferenceRangeCalculator } from "../../domain/services/ReferenceRangeCalculator";
import { GetReferenceRangeUseCase } from "../../domain/usecases/GetReferenceRangeUseCase";
import { GetPinnedMetricsUseCase } from "../../domain/usecases/GetPinnedMetricsUseCase";
import { SavePinnedMetricsUseCase } from "../../domain/usecases/SavePinnedMetricsUseCase";
import { CalculateHealthMagnitudeUseCase } from "../../domain/usecases/CalculateHealthMagnitudeUseCase";
import { RetrieveUserProfileUseCase } from "../../domain/usecases/RetrieveUserProfileUseCase";
import { GetUserAgeUseCase } from "../../domain/usecases/GetUserAgeUseCase";
import { CreateAnalysisUseCase } from "../../domain/usecases/CreateAnalysisUseCase";

export type UseCasesBundle = {
  getAnalyses: GetAnalysesUseCase;
  getAnalysisById: GetAnalysisByIdUseCase;
  updateAnalysis: UpdateAnalysisUseCase;
  deleteAnalysis: DeleteAnalysisUseCase;
  createAnalysis: CreateAnalysisUseCase;
  getLabTestData: GetLabTestDataUseCase;
  calculateStatistics: CalculateStatisticsUseCase;
  resetDatabase: ResetDatabaseUseCase;
  getReferenceRangeUseCase: GetReferenceRangeUseCase;
  getPinnedMetricsUseCase: GetPinnedMetricsUseCase;
  savePinnedMetricsUseCase: SavePinnedMetricsUseCase;
  calculateHealthMagnitudeUseCase: CalculateHealthMagnitudeUseCase;
  retrieveUserProfileUseCase: RetrieveUserProfileUseCase;
  getUserAgeUseCase: GetUserAgeUseCase;
  analyzePdfUseCase: AnalyzePdfUseCase;
  modelSource: ModelSource;
};

type UseCasesContextType = {
  bundle: UseCasesBundle | null;
  /** L'app n'a pas pu démarrer. */
  hasFailed: boolean;
  isReady: boolean;
  onManualReload: () => void;
};

const UseCasesContext = createContext<UseCasesContextType | undefined>(
  undefined
);

export const useUseCases = (): UseCasesContextType => {
  const ctx = useContext(UseCasesContext);
  if (!ctx) throw new Error("useUseCases must be used within UseCasesProvider");
  return ctx;
};

SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 500, fade: true });

export const UseCasesProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [bundle, setBundle] = useState<UseCasesBundle | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const isInitializing = useRef(false);

  useEffect(() => {
    startInitialization();
  }, []);

  useEffect(() => {
    if (isReady) SplashScreen.hideAsync();
  }, [isReady]);

  const buildBundle = async (): Promise<UseCasesBundle> => {
    const databaseStorage = await getDatabaseStorage();
    const biologicalRepo =
      await RepositoryFactory.getBiologicalAnalysisRepository();
    const userProfileRepo = await RepositoryFactory.getUserProfileRepository();

    const profileService = ProfileService.getInstance();
    profileService.initialize(userProfileRepo);

    const getReferenceRangeUseCase = new GetReferenceRangeUseCase(
      new ReferenceRangeCalculator(),
      userProfileRepo
    );
    const getAnalyses = new GetAnalysesUseCase(biologicalRepo);
    const modelSource = new BundledModelSource();

    return {
      getAnalyses,
      getAnalysisById: new GetAnalysisByIdUseCase(biologicalRepo),
      updateAnalysis: new UpdateAnalysisUseCase(biologicalRepo),
      deleteAnalysis: new DeleteAnalysisUseCase(biologicalRepo),
      createAnalysis: new CreateAnalysisUseCase(biologicalRepo),
      getLabTestData: new GetLabTestDataUseCase(),
      calculateStatistics: new CalculateStatisticsUseCase(),
      resetDatabase: new ResetDatabaseUseCase(databaseStorage, profileService),
      getReferenceRangeUseCase,
      getPinnedMetricsUseCase: new GetPinnedMetricsUseCase(userProfileRepo),
      savePinnedMetricsUseCase: new SavePinnedMetricsUseCase(userProfileRepo),
      calculateHealthMagnitudeUseCase: new CalculateHealthMagnitudeUseCase(
        getAnalyses,
        getReferenceRangeUseCase
      ),
      retrieveUserProfileUseCase: new RetrieveUserProfileUseCase(
        userProfileRepo
      ),
      getUserAgeUseCase: new GetUserAgeUseCase(),
      analyzePdfUseCase: new AnalyzePdfUseCase(
        new OnDeviceOcrService(
          new NativeTextExtractor(),
          new OrtWordPassEngine(modelSource),
          { stats: new StoredReadingStats() }
        ),
        biologicalRepo
      ),
      modelSource,
    };
  };

  const startInitialization = async (): Promise<void> => {
    if (isInitializing.current) return;
    isInitializing.current = true;
    try {
      await initializeApp();
      setBundle(await buildBundle());
    } catch (error) {
      console.error("Error during initialization", error);
      setHasFailed(true);
    } finally {
      setIsReady(true);
      isInitializing.current = false;
    }
  };

  const onManualReload = (): void => {
    setBundle(null);
    setIsReady(false);
    setHasFailed(false);
    isInitializing.current = false;
    startInitialization();
  };

  return (
    <UseCasesContext.Provider
      value={{ bundle, hasFailed, isReady, onManualReload }}
    >
      {children}
    </UseCasesContext.Provider>
  );
};
