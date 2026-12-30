import React, {
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  RefreshControl,
  LayoutChangeEvent,
  ScaledSize,
  ActivityIndicator,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, {
  Line,
  Circle,
  Path,
  Text as SvgText,
  Defs,
  LinearGradient as SvgLinearGradient,
  Stop,
} from "react-native-svg";

import { BiologicalAnalysis } from "../../../domain/entities/BiologicalAnalysis";
import {
  GetAnalysesUseCase,
  GetLabTestDataUseCase,
  DataPoint,
} from "../../../domain/usecases/GetAnalysesUseCase";
import { CalculateStatisticsUseCase } from "../../../domain/usecases/CalculateStatisticsUseCase";
import {
  LAB_VALUE_UNITS,
  LAB_VALUE_CATEGORIES,
} from "../../../config/LabConfig";
import { GetReferenceRangeUseCase } from "../../../domain/usecases/GetReferenceRangeUseCase";
import { CreateLinePathUseCase } from "../../../domain/usecases/CreateLinePathUseCase";
import { ScreenLayout, ResponsiveSectionList } from "../../components";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { EmptyState } from "../../components/EmptyState";
import { StackNavigationProp } from "@react-navigation/stack";
import { ChartStackParamList } from "../../../types/navigation";
import {
  colorPalette,
  theme,
  glass,
  generateAlpha,
} from "../../../config/themes";
import { TimeRangeOption, useTimeRange } from "../../contexts/TimeRangeContext";
import {
  TabBarAccessoryContent,
  useTabBarAccessory,
} from "../../contexts/TabBarContext";
import { useAccessoryBottomInset } from "../../components/TabBarAccessory";
import { SearchBar } from "../../components/SearchBar";
import { GlassCard } from "../../components/glass";
import { useLanguage, type Translations } from "../../i18n";

const TIME_RANGES: TimeRangeOption[] = ["1y", "3y", "5y", "Max"];

type ChartScreenProps = {
  getAnalysesUseCase: GetAnalysesUseCase;
  getLabTestDataUseCase: GetLabTestDataUseCase;
  calculateStatisticsUseCase: CalculateStatisticsUseCase;
  getReferenceRangeUseCase: GetReferenceRangeUseCase;
  navigation: StackNavigationProp<ChartStackParamList, "ChartScreen">;
};

type ChartDimensions = {
  width: number;
  height: number;
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
};

type ChartItemProps = {
  labKey: string;
  data: DataPoint[];
  unit: string;
  getReferenceRangeUseCase: GetReferenceRangeUseCase;
  calculateStatisticsUseCase: CalculateStatisticsUseCase;
  chartDimensions: ChartDimensions;
  formatDate: (date: Date) => string;
  showStats?: boolean;
  showInfoButton?: boolean;
};

type DynamicReferenceRangePoint = {
  timestamp: number;
  min: number;
  max: number;
};

type ChartData = {
  labKey: string;
  filteredData: DataPoint[];
  unit: string;
};

const normalizeText = (text: string): string => {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
};

const isTextMatch = (
  searchQuery: string,
  labKey: string,
  lab: Translations["lab"]
): boolean => {
  if (searchQuery === "") return true;

  const normalizedQuery = normalizeText(searchQuery);
  const normalizedLabKey = normalizeText(lab.name(labKey));
  const explanation = lab.explanation(labKey);
  const normalizedExplanation = explanation ? normalizeText(explanation) : "";

  return (
    normalizedLabKey.includes(normalizedQuery) ||
    normalizedExplanation.includes(normalizedQuery)
  );
};

export const ChartItem: React.FC<ChartItemProps> = ({
  labKey,
  data,
  unit,
  getReferenceRangeUseCase,
  calculateStatisticsUseCase,
  chartDimensions,
  formatDate,
  showStats = true,
  showInfoButton = true,
}) => {
  const { t } = useLanguage();

  const [showExplanation, setShowExplanation] = useState<boolean>(false);
  const [containerWidth, setContainerWidth] = useState<number | null>(null);

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width } = event.nativeEvent.layout;
    if (
      width > 0 &&
      (!containerWidth || Math.abs(containerWidth - width) > 10)
    ) {
      setContainerWidth(width);
    }
  };

  if (data.length < 2) return null;

  const generateChartDatapoints = () => {
    const timestamps = data.map((d) => d.timestamp);
    const minTime = Math.min(...timestamps);
    const maxTime = Math.max(...timestamps);
    return { minTime, maxTime };
  };

  const generateReferenceRanges = () => {
    const { minTime, maxTime } = generateChartDatapoints();

    // Get the latest data point to determine the user's current age
    const latestDate = new Date(Math.max(...data.map((d) => d.date.getTime())));

    // Create a list of intermediate points across the x-axis (yearly intervals)
    const referenceRangesByDate: DynamicReferenceRangePoint[] = [];

    // Calculate yearSpan in milliseconds
    const yearSpan = maxTime - minTime;
    const numberOfYearPoints = Math.max(
      5,
      Math.ceil(yearSpan / (365 * 24 * 60 * 60 * 1000))
    );

    // Create reference range points for each year in the time range
    for (let i = 0; i <= numberOfYearPoints; i++) {
      const timestamp = minTime + (i / numberOfYearPoints) * yearSpan;
      const currentDate = new Date(timestamp);

      // Get reference range based on the date (which determines the age)
      const refRange = getReferenceRangeUseCase.execute(labKey, currentDate);

      referenceRangesByDate.push({
        timestamp,
        min: refRange.min,
        max: refRange.max,
      });
    }

    // Get the latest reference range for statistics
    const latestRefRange = getReferenceRangeUseCase.execute(labKey, latestDate);

    return { referenceRangesByDate, latestRefRange };
  };

  const calculateValueRange = (
    referenceRangesByDate: DynamicReferenceRangePoint[]
  ) => {
    const values = data.map((d) => d.value ?? 0);
    const refMinValues = referenceRangesByDate.map(
      (r: DynamicReferenceRangePoint) => r.min
    );
    const refMaxValues = referenceRangesByDate.map(
      (r: DynamicReferenceRangePoint) => r.max
    );

    const dataMin = Math.min(...values);
    const dataMax = Math.max(...values);
    const rangeMin = Math.min(...refMinValues);
    const rangeMax = Math.max(...refMaxValues);

    const minValue = Math.min(dataMin, rangeMin) * 0.95;
    const maxValue = Math.max(dataMax, rangeMax) * 1.05;

    return { values, minValue, maxValue };
  };

  const { minTime, maxTime } = generateChartDatapoints();
  const { referenceRangesByDate, latestRefRange } = generateReferenceRanges();
  const { values, minValue, maxValue } = calculateValueRange(
    referenceRangesByDate
  );

  const { latestValue, averageValue, maxPointValue } =
    calculateStatisticsUseCase.execute(data);

  // Use measured container width if available, otherwise fall back to chartDimensions
  const effectiveChartDimensions = useMemo(() => {
    if (!containerWidth) return chartDimensions;

    const adjustedWidth = containerWidth - 24; // Account for container padding
    return {
      ...chartDimensions,
      width: adjustedWidth,
    };
  }, [containerWidth, chartDimensions]);

  const createLinePathUseCase = useMemo(() => new CreateLinePathUseCase(), []);

  const linePath = createLinePath(
    data,
    minTime,
    maxTime,
    minValue,
    maxValue,
    effectiveChartDimensions,
    createLinePathUseCase
  );

  const referenceAreaPaths = createDynamicReferenceAreaPaths(
    referenceRangesByDate,
    minTime,
    maxTime,
    minValue,
    maxValue,
    effectiveChartDimensions
  );

  const renderChartGradient = () => (
    <Defs>
      <SvgLinearGradient
        id={`referenceGradient-${labKey}`}
        x1="0"
        y1="0"
        x2="0"
        y2="1"
      >
        <Stop
          offset="0"
          stopColor={theme.chart.referenceArea.gradient.start.color}
          stopOpacity={theme.chart.referenceArea.gradient.start.opacity}
        />
        <Stop
          offset="1"
          stopColor={theme.chart.referenceArea.gradient.end.color}
          stopOpacity={theme.chart.referenceArea.gradient.end.opacity}
        />
      </SvgLinearGradient>
    </Defs>
  );

  const renderReferenceAreaPaths = () =>
    referenceAreaPaths.map((path: string, index: number) => (
      <Path
        key={`ref-area-${index}`}
        d={path}
        fill={`url(#referenceGradient-${labKey})`}
        stroke={theme.chart.referenceArea.stroke}
        strokeWidth={theme.chart.referenceArea.strokeWidth}
        opacity={theme.chart.referenceArea.opacity}
      />
    ));

  const toggleExplanation = () => {
    setShowExplanation(!showExplanation);
  };

  const renderStatCard = (label: string, value: number, date?: Date) => {
    const isOutOfRange =
      value < latestRefRange.min || value > latestRefRange.max;

    return (
      <View style={[styles.statCard, isOutOfRange ? styles.statCardAlert : {}]}>
        <Text style={styles.statLabel}>{label}</Text>
        <Text
          style={[styles.statValue, isOutOfRange ? styles.statValueAlert : {}]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
        >
          {value.toFixed(1)} {unit}
        </Text>
        {date && <Text style={styles.statDate}>{formatDate(date)}</Text>}
      </View>
    );
  };

  return (
    <View style={styles.chartSection}>
      <View onLayout={handleLayout}>
        <GlassCard style={styles.chartCard}>
          <View style={styles.metricIdentifier}>
            <View style={styles.metricNameContainer}>
              <Text style={styles.metricName}>{t.lab.name(labKey)}</Text>
            </View>
            {showInfoButton && (
              <TouchableOpacity
                onPress={toggleExplanation}
                style={styles.infoIconContainer}
              >
                <Ionicons
                  name="information-circle-outline"
                  size={24}
                  color={colorPalette.primary.main}
                />
              </TouchableOpacity>
            )}
          </View>

          {showExplanation && (
            <View style={styles.explanationContainer}>
              <Text style={styles.explanationText}>
                {t.lab.explanation(labKey) ||
                  t.charts.noExplanation(t.lab.name(labKey))}
              </Text>
            </View>
          )}

          <View style={styles.svgContainer}>
            {containerWidth ? (
              <Svg
                width={effectiveChartDimensions.width}
                height={effectiveChartDimensions.height}
                viewBox={`0 0 ${effectiveChartDimensions.width} ${effectiveChartDimensions.height}`}
                preserveAspectRatio="xMidYMid meet"
              >
                {renderChartGradient()}
                {renderReferenceAreaPaths()}

                {createVerticalGridLines(
                  data,
                  minTime,
                  maxTime,
                  effectiveChartDimensions,
                  formatDate
                )}
                {createHorizontalGridLines(
                  minValue,
                  maxValue,
                  effectiveChartDimensions,
                  unit
                )}

                <Path
                  d={linePath}
                  fill="none"
                  stroke={theme.chart.line.color}
                  strokeWidth={theme.chart.line.width}
                />

                {createDataPoints(
                  data,
                  minTime,
                  maxTime,
                  minValue,
                  maxValue,
                  effectiveChartDimensions,
                  referenceRangesByDate
                )}
              </Svg>
            ) : (
              <View
                style={[
                  styles.placeholderContainer,
                  {
                    width: chartDimensions.width,
                    height: chartDimensions.height,
                  },
                ]}
              />
            )}
          </View>

          <ChartLegend latestRefRange={latestRefRange} unit={unit} />
        </GlassCard>
      </View>

      {showStats && (
        <View style={styles.statsContainer}>
          {renderStatCard(
            t.charts.latest,
            latestValue,
            data[data.length - 1].date
          )}
          {renderStatCard(t.charts.average, averageValue)}
          {renderStatCard(
            t.charts.max,
            maxPointValue,
            data[values.indexOf(maxPointValue)].date
          )}
        </View>
      )}
    </View>
  );
};

const ChartLegend = ({
  latestRefRange,
  unit,
}: {
  latestRefRange: { min: number; max: number };
  unit: string;
}) => {
  const { t } = useLanguage();

  return (
    <View style={styles.referenceLegend}>
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View
            style={[
              styles.legendColor,
              { backgroundColor: theme.chart.point.alert.fill },
            ]}
          />
          <View
            style={[
              styles.legendColor,
              { backgroundColor: theme.chart.point.normal.fill },
            ]}
          />
          <Text style={styles.legendText}>{t.charts.measuredValue}</Text>
        </View>
        <View style={styles.legendItem}>
          <View
            style={[
              styles.legendColor,
              { backgroundColor: colorPalette.feedback.success },
            ]}
          />
          <Text style={styles.legendText}>{t.charts.normalRange}</Text>
        </View>
      </View>
      <Text style={styles.rangeText}>
        {t.charts.currentNormalRange} {latestRefRange.min.toFixed(1)} -{" "}
        {latestRefRange.max.toFixed(1)} {unit}
      </Text>
    </View>
  );
};

export const ChartScreen: React.FC<ChartScreenProps> = ({
  getAnalysesUseCase,
  getLabTestDataUseCase,
  calculateStatisticsUseCase,
  getReferenceRangeUseCase,
  navigation,
}) => {
  const { t } = useLanguage();

  const insets = useSafeAreaInsets();
  const [analyses, setAnalyses] = useState<BiologicalAnalysis[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const { selectedTimeRange, setSelectedTimeRange } = useTimeRange();
  const [screenWidth, setScreenWidth] = useState<number>(
    Dimensions.get("window").width
  );
  const dimensionsInitialized = useRef<boolean>(false);
  const previousWidth = useRef<number>(Dimensions.get("window").width);
  const hasInitiallyLoaded = useRef<boolean>(false);

  // Set loading to false if we already have data
  useEffect(() => {
    if (hasInitiallyLoaded.current && analyses.length > 0) {
      setLoading(false);
    }
  }, [analyses.length]);

  // More robust dimension change detection
  useEffect(() => {
    const updateDimensions = ({ window }: { window: ScaledSize }) => {
      const newWidth = window.width;
      if (Math.abs(newWidth - previousWidth.current) > 10) {
        // Only update if significant change
        previousWidth.current = newWidth;
        setScreenWidth(newWidth);
      }
    };

    // Set up dimensions listener
    const subscription = Dimensions.addEventListener(
      "change",
      updateDimensions
    );

    // Also set initial value immediately
    const initialDimensions = Dimensions.get("window");
    if (!dimensionsInitialized.current) {
      previousWidth.current = initialDimensions.width;
      setScreenWidth(initialDimensions.width);
      dimensionsInitialized.current = true;
    }

    return () => {
      subscription.remove();
    };
  }, []); // Remove screenWidth dependency to prevent re-subscription loop

  // Backup layout listener for additional responsiveness
  const handleScreenLayoutChange = useCallback((event: LayoutChangeEvent) => {
    const { width } = event.nativeEvent.layout;
    if (width > 0 && Math.abs(width - previousWidth.current) > 10) {
      previousWidth.current = width;
      setScreenWidth(width);
    }
  }, []);

  const chartDimensions = useMemo<ChartDimensions>(() => {
    // Calculate responsive chart layout matching AnalysisDetailsScreen thresholds
    const isLargeScreen = screenWidth >= 1000; // Match the responsive layout threshold
    const availableWidth = screenWidth - (isLargeScreen ? 40 : 16); // Light padding in portrait mode

    const baseWidth = isLargeScreen
      ? Math.min((availableWidth - 40) / 2, 500) // Two charts per row with generous spacing
      : Math.min(availableWidth, 800); // Single chart per row with maxWidth limitation like AnalysisDetailsScreen

    return {
      width: baseWidth,
      height: 200,
      paddingTop: 20,
      paddingRight: 20,
      paddingBottom: 40,
      paddingLeft: 40,
    };
  }, [screenWidth]);

  useEffect(() => {
    if (!hasInitiallyLoaded.current) {
      initializeAndLoadData();
      hasInitiallyLoaded.current = true;
    }
  }, []);

  const initializeAndLoadData = async () => {
    try {
      await getReferenceRangeUseCase.initialize();
      loadAnalyses();
    } catch {
      setError(t.charts.rangeServiceError);
    }
  };

  const loadAnalyses = async (isRefresh: boolean = false): Promise<void> => {
    try {
      if (!isRefresh) {
        setLoading(true);
      }
      const result = await getAnalysesUseCase.execute("asc");
      setAnalyses(result);
      setError(null);
    } catch {
      setError(t.analysis.loadAllError);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = (): void => {
    setRefreshing(true);
    loadAnalyses(true);
  };

  const getLabTestData = useCallback(
    (labKey: string): DataPoint[] => {
      if (!getLabTestDataUseCase) {
        setError(t.common.notInitialized);
        return getFallbackLabTestData(labKey);
      }
      return getLabTestDataUseCase.execute(analyses, labKey);
    },
    [analyses, getLabTestDataUseCase, t]
  );

  const getFallbackLabTestData = (labKey: string): DataPoint[] => {
    return analyses
      .map((analysis) => {
        /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
        const labData = (analysis as any)[labKey];
        const hasValidValue =
          labData &&
          typeof labData.value === "number" &&
          !Number.isNaN(labData.value);

        return {
          date: new Date(analysis.date),
          value: hasValidValue ? labData.value : 0,
          timestamp: new Date(analysis.date).getTime(),
        };
      })
      .filter((point) => point.value !== null && point.value !== 0);
  };

  const getFilteredDataByTimeRange = useCallback(
    (data: DataPoint[]): DataPoint[] => {
      if (selectedTimeRange === "Max" || data.length === 0) {
        return data;
      }

      const cutoffTimestamp = calculateCutoffTimestamp(selectedTimeRange);
      return data.filter((point) => point.timestamp >= cutoffTimestamp);
    },
    [selectedTimeRange]
  );

  const calculateCutoffTimestamp = (timeRange: TimeRangeOption): number => {
    const currentDate = new Date();
    const yearsToSubtract = timeRange === "1y" ? 1 : timeRange === "3y" ? 3 : 5;

    const cutoffDate = new Date();
    cutoffDate.setFullYear(currentDate.getFullYear() - yearsToSubtract);
    return cutoffDate.getTime();
  };

  const formatDate = useCallback((date: Date): string => {
    return `${date.getDate()}/${date.getMonth() + 1}/${date
      .getFullYear()
      .toString()
      .slice(2)}`;
  }, []);

  const chartDataByCategory = useMemo(() => {
    const categorizedData: Record<string, ChartData[]> = {};

    Object.entries(LAB_VALUE_CATEGORIES).forEach(([category, keys]) => {
      const categoryData = keys
        .map((labKey) => {
          const allData = getLabTestData(labKey);
          const filteredData = getFilteredDataByTimeRange(allData);
          const unit = LAB_VALUE_UNITS[labKey] || "";

          return {
            labKey,
            filteredData,
            unit,
          };
        })
        .filter((item) => item.filteredData.length >= 2)
        .filter(
          (item) =>
            searchQuery === "" || isTextMatch(searchQuery, item.labKey, t.lab)
        );

      if (categoryData.length > 0) {
        categorizedData[category] = categoryData;
      }
    });

    return categorizedData;
  }, [
    analyses,
    selectedTimeRange,
    searchQuery,
    getLabTestData,
    getFilteredDataByTimeRange,
    t,
  ]);

  const renderSectionHeader = useCallback(
    (title: string) => (
      <View style={styles.sectionHeaderContainer}>
        <LinearGradient
          colors={[
            generateAlpha(colorPalette.neutral.background, 1),
            generateAlpha(colorPalette.neutral.background, 0.9),
            generateAlpha(colorPalette.neutral.background, 0),
          ]}
          style={styles.sectionHeaderGradientOverlay}
        >
          <Text style={styles.sectionHeaderTitle}>{t.lab.category(title)}</Text>
          <View style={styles.sectionHeaderLine} />
        </LinearGradient>
      </View>
    ),
    [t]
  );

  const renderChartItem = useCallback(
    /* eslint-disable-next-line @typescript-eslint/no-unused-vars */
    (chartData: ChartData, index: number, isLargeScreen: boolean) => (
      <ChartItem
        labKey={chartData.labKey}
        data={chartData.filteredData}
        unit={chartData.unit}
        getReferenceRangeUseCase={getReferenceRangeUseCase}
        calculateStatisticsUseCase={calculateStatisticsUseCase}
        chartDimensions={chartDimensions}
        formatDate={formatDate}
        showStats={true}
        showInfoButton={true}
      />
    ),
    [
      getReferenceRangeUseCase,
      calculateStatisticsUseCase,
      chartDimensions,
      formatDate,
    ]
  );

  const sections = useMemo(
    () =>
      Object.entries(chartDataByCategory).map(([category, chartData]) => ({
        title: category,
        data: chartData,
      })),
    [chartDataByCategory]
  );

  const keyExtractor = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    (chartData: ChartData, index: number) => `chart-${chartData.labKey}`,
    []
  );

  const hasCharts = !loading && !error && analyses.length >= 2;
  const accessory = useMemo<TabBarAccessoryContent | null>(
    () =>
      hasCharts
        ? {
            kind: "segments",
            segments: TIME_RANGES.map((value) => ({
              key: value,
              label: t.charts.ranges[value],
              accessibilityLabel:
                value === "Max" ? t.charts.allPeriod : t.charts.ranges[value],
              selected: value === selectedTimeRange,
              onPress: () => setSelectedTimeRange(value),
            })),
          }
        : null,
    [hasCharts, selectedTimeRange, setSelectedTimeRange, t]
  );
  useTabBarAccessory(accessory);
  const bottomInset = useAccessoryBottomInset();

  if (loading && !refreshing) {
    return renderLoadingScreen();
  }

  if (error && !refreshing) {
    return renderErrorScreen(error);
  }

  if (analyses.length < 2 && !refreshing) {
    return renderInsufficientDataScreen();
  }

  const headerHeight = insets.top + 50;

  if (Object.keys(chartDataByCategory).length === 0) {
    return (
      <ScreenLayout>
        <View
          style={[styles.screenContainer]}
          onLayout={handleScreenLayoutChange}
        >
          <View style={{ paddingTop: headerHeight, paddingHorizontal: 10 }}>
            <View style={{ paddingTop: 12 }}>
              <SearchBar
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={t.charts.search}
              />
            </View>
          </View>
          <ScrollView
            contentContainerStyle={{ flexGrow: 1, paddingBottom: bottomInset }}
          >
            {searchQuery.length > 0 ? (
              <NoSearchResultsEmptyState searchQuery={searchQuery} />
            ) : (
              <NoDataEmptyState selectedTimeRange={selectedTimeRange} />
            )}
          </ScrollView>
        </View>
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout>
      <View style={styles.screenContainer} onLayout={handleScreenLayoutChange}>
        <ResponsiveSectionList
          sections={sections}
          renderSectionHeader={renderSectionHeader}
          renderItem={renderChartItem}
          keyExtractor={keyExtractor}
          contentContainerStyle={[
            styles.chartsContainer,
            { paddingTop: headerHeight },
          ]}
          bottomInset={bottomInset}
          maxColumns={2}
          thresholds={{ twoColumns: 1000 }}
          contentInsetAdjustmentBehavior="never"
          showsVerticalScrollIndicator={true}
          stickySectionHeadersEnabled={true}
          ListHeaderComponent={
            <View style={{ paddingTop: 12 }}>
              <SearchBar
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={t.charts.search}
              />
            </View>
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colorPalette.feedback.info]}
              tintColor={colorPalette.feedback.info}
              title={t.common.pullToRefresh}
              titleColor={colorPalette.neutral.light}
            />
          }
        />
      </View>
    </ScreenLayout>
  );

  function renderLoadingScreen() {
    return (
      <ScreenLayout>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colorPalette.primary.main} />
          <Text style={styles.loadingText}>{t.charts.loading}</Text>
        </View>
      </ScreenLayout>
    );
  }

  function renderErrorScreen(errorMessage: string) {
    return (
      <ScreenLayout>
        <View style={styles.centered}>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      </ScreenLayout>
    );
  }

  function renderInsufficientDataScreen() {
    return (
      <ScreenLayout>
        <EmptyState
          /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
          navigation={navigation as any}
          message={t.charts.insufficientTitle}
          subMessage={t.charts.insufficientHint}
          iconName="stats-chart-outline"
        />
      </ScreenLayout>
    );
  }
};

type NoDataEmptyStateProps = {
  selectedTimeRange: TimeRangeOption;
};

const NoDataEmptyState: React.FC<NoDataEmptyStateProps> = ({
  selectedTimeRange,
}) => {
  const { t } = useLanguage();

  return (
    <View style={styles.emptyStateContainer}>
      <View style={styles.emptyStateContent}>
        <View style={styles.emptyStateIconContainer}>
          <Ionicons
            name="time-outline"
            size={60}
            color={colorPalette.neutral.white}
          />
        </View>
        <Text style={styles.emptyStateTitle}>{t.charts.noDataTitle}</Text>
        <Text style={styles.emptyStateDescription}>
          {t.charts.noDataDescription}
        </Text>
        <View style={styles.timeRangeInfo}>
          <Text style={styles.currentTimeRangeLabel}>
            {t.charts.currentRange}{" "}
            <Text style={styles.currentTimeRangeValue}>
              {t.charts.ranges[selectedTimeRange]}
            </Text>
          </Text>
        </View>
        <View style={styles.emptyStateActionContainer}>
          <Text style={styles.emptyStateActionLabel}>
            {t.charts.tryOtherRange}
          </Text>
        </View>
      </View>
    </View>
  );
};

type NoSearchResultsEmptyStateProps = {
  searchQuery: string;
};

const NoSearchResultsEmptyState: React.FC<NoSearchResultsEmptyStateProps> = ({
  searchQuery,
}) => {
  const { t } = useLanguage();

  return (
    <View style={styles.emptyStateContainer}>
      <View style={styles.emptyStateContent}>
        <View style={styles.emptyStateIconContainer}>
          <Ionicons
            name="search-outline"
            size={60}
            color={colorPalette.neutral.white}
          />
        </View>
        <Text style={styles.emptyStateTitle}>{t.charts.noResultsTitle}</Text>
        <Text style={styles.emptyStateDescription}>
          {t.charts.noResultsDescription}
        </Text>
        <View style={styles.timeRangeInfo}>
          <Text style={styles.currentTimeRangeLabel}>
            {t.charts.query}{" "}
            <Text style={styles.currentTimeRangeValue}>
              &quot;{searchQuery}&quot;
            </Text>
          </Text>
        </View>
        <View style={styles.emptyStateActionContainer}>
          <Text style={styles.emptyStateActionLabel}>
            {t.charts.tryOtherQuery}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  chartsContainer: {
    paddingHorizontal: 10,
    paddingBottom: 0,
    marginTop: 0,
    flexGrow: 1,
  },
  chartsContainerLarge: {
    paddingHorizontal: 20,
  },
  chartsContainerPortrait: {
    paddingHorizontal: 10,
  },
  screenContainer: {
    flex: 1,
    width: "100%",
  },
  timeRangeIndicator: {
    alignItems: "center",
    marginBottom: 15,
    paddingVertical: 8,
    backgroundColor: generateAlpha(colorPalette.neutral.lighter, 0.7),
    borderRadius: 20,
  },
  timeRangeLabel: {
    fontSize: 14,
    color: colorPalette.neutral.main,
  },
  timeRangeValue: {
    fontWeight: "bold",
    color: colorPalette.primary.main,
  },
  chartSection: {
    marginBottom: 30,
  },
  chartTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: colorPalette.neutral.main,
    textAlign: "center",
    marginBottom: 10,
  },
  chartCard: {
    padding: 12,
    marginBottom: 10,
  },
  metricIdentifier: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: colorPalette.neutral.lighter,
    width: "100%",
    marginBottom: 8,
    position: "relative",
  },
  metricNameContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
  },
  metricName: {
    fontSize: 18,
    fontWeight: "600",
    color: colorPalette.neutral.main,
  },
  metricUnit: {
    fontSize: 14,
    color: colorPalette.neutral.light,
    marginLeft: 8,
  },
  explanationContainer: {
    backgroundColor: colorPalette.neutral.background,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    width: "100%",
  },
  explanationText: {
    fontSize: 14,
    color: colorPalette.neutral.main,
    lineHeight: 20,
    textAlign: "justify",
  },
  referenceLegend: {
    width: "100%",
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colorPalette.neutral.lighter,
    flexDirection: "column",
    alignItems: "center",
  },
  legendRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 4,
    width: "100%",
    paddingHorizontal: 20,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 12,
  },
  legendColor: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginLeft: -7,
    marginRight: 4,
  },
  legendText: {
    fontSize: 12,
    color: colorPalette.neutral.light,
  },
  rangeText: {
    fontSize: 12,
    color: colorPalette.neutral.main,
    marginTop: 4,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
  },
  statCard: {
    flex: 1,
    backgroundColor:
      Platform.OS === "android"
        ? "rgba(255,255,255,0.95)"
        : glass.overlay.solid,
    borderRadius: glass.radii.md,
    padding: 12,
    marginHorizontal: 4,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Platform.OS === "android" ? "rgba(0,0,0,0.06)" : glass.border,
    shadowColor: glass.shadow.color,
    shadowOffset: glass.shadow.offset,
    shadowOpacity: glass.shadow.opacity,
    shadowRadius: glass.shadow.radius,
    elevation: Platform.OS === "android" ? 2 : glass.shadow.elevation,
    overflow: "hidden",
  },
  statCardAlert: {
    backgroundColor: theme.chart.stats.card.alert.backgroundColor,
    borderColor: "rgba(229,54,63,0.2)",
  },
  statLabel: {
    fontSize: theme.chart.stats.label.fontSize,
    color: theme.chart.stats.label.color,
    marginBottom: 4,
  },
  statValue: {
    fontSize: theme.chart.stats.value.normal.fontSize,
    fontWeight: "bold",
    color: theme.chart.stats.value.normal.color,
  },
  statValueAlert: {
    color: theme.chart.stats.value.alert.color,
  },
  statDate: {
    fontSize: theme.chart.stats.date.fontSize,
    color: theme.chart.stats.date.color,
    marginTop: 2,
  },
  errorText: {
    fontSize: 18,
    color: colorPalette.feedback.error,
    textAlign: "center",
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "bold",
    color: colorPalette.neutral.main,
    textAlign: "center",
  },
  emptySubtext: {
    fontSize: 16,
    color: colorPalette.neutral.light,
    textAlign: "center",
    marginTop: 8,
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  emptyStateContent: {
    backgroundColor: colorPalette.neutral.white,
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
  },
  emptyStateIconContainer: {
    backgroundColor: colorPalette.primary.main,
    borderRadius: 28,
    padding: 12,
    marginBottom: 16,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: colorPalette.neutral.main,
    marginBottom: 8,
  },
  emptyStateDescription: {
    fontSize: 16,
    color: colorPalette.neutral.light,
    textAlign: "center",
    marginBottom: 20,
  },
  timeRangeInfo: {
    marginBottom: 20,
  },
  currentTimeRangeLabel: {
    fontSize: 14,
    color: colorPalette.neutral.main,
  },
  currentTimeRangeValue: {
    fontWeight: "bold",
    color: colorPalette.primary.main,
  },
  emptyStateActionContainer: {
    alignItems: "center",
    width: "100%",
  },
  emptyStateActionLabel: {
    fontSize: 14,
    color: colorPalette.neutral.light,
    marginBottom: 12,
  },
  categoryContainer: {
    marginBottom: 20,
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
    color: colorPalette.neutral.main,
    textAlign: "center",
  },
  sectionHeaderContainer: {
    marginTop: -8,
    marginBottom: 16,
    paddingHorizontal: 0,
    alignItems: "center",
    paddingVertical: 0,
    borderRadius: 0,
    marginHorizontal: -30,
  },
  sectionHeaderGradientOverlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 0,
    width: "100%",
  },
  sectionHeaderTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: colorPalette.neutral.main,
    letterSpacing: 0.5,
    marginBottom: 8,
    textAlign: "center",
    marginTop: 8,
  },
  sectionHeaderLine: {
    height: 3,
    width: 80,
    backgroundColor: colorPalette.primary.main,
    borderRadius: 3,
  },
  svgContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
    width: "100%",
    minHeight: 200,
  },
  placeholderContainer: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colorPalette.neutral.white,
    borderRadius: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  loadingText: {
    fontSize: 16,
    color: colorPalette.neutral.main,
    marginTop: 16,
    textAlign: "center",
  },
  infoIconContainer: {
    position: "absolute",
    right: 4,
    top: "50%",
    marginTop: -9,
    padding: 4,
  },
});

function createLinePath(
  dataPoints: DataPoint[],
  minTime: number,
  maxTime: number,
  minValue: number,
  maxValue: number,
  dimensions: ChartDimensions,
  createLinePathUseCase: CreateLinePathUseCase
): string {
  return createLinePathUseCase.execute(
    dataPoints,
    minTime,
    maxTime,
    minValue,
    maxValue,
    dimensions,
    0.1
  );
}

function createDynamicReferenceAreaPaths(
  referenceRanges: DynamicReferenceRangePoint[],
  minTime: number,
  maxTime: number,
  minValue: number,
  maxValue: number,
  dimensions: ChartDimensions
): string[] {
  const {
    width,
    height,
    paddingLeft,
    paddingRight,
    paddingTop,
    paddingBottom,
  } = dimensions;
  const graphWidth = width - paddingLeft - paddingRight;
  const graphHeight = height - paddingTop - paddingBottom;
  const valueRange = maxValue - minValue || 1;
  const timeRange = maxTime - minTime || 1;

  // Ensure reference ranges are sorted by timestamp
  const sortedRanges = [...referenceRanges].sort(
    (a, b) => a.timestamp - b.timestamp
  );
  const paths: string[] = [];

  // Create a single continuous path for the entire reference area
  if (sortedRanges.length >= 2) {
    // Start with the top boundary from left to right
    let path = `M ${paddingLeft} ${
      height -
      paddingBottom -
      ((sortedRanges[0].max - minValue) / valueRange) * graphHeight
    }`;

    // Add points for the top boundary (max values)
    for (let i = 0; i < sortedRanges.length; i++) {
      const x =
        paddingLeft +
        ((sortedRanges[i].timestamp - minTime) / timeRange) * graphWidth;
      const maxY =
        height -
        paddingBottom -
        ((sortedRanges[i].max - minValue) / valueRange) * graphHeight;
      path += ` L ${x} ${maxY}`;
    }

    // Continue to the right edge at max level
    path += ` L ${width - paddingRight} ${
      height -
      paddingBottom -
      ((sortedRanges[sortedRanges.length - 1].max - minValue) / valueRange) *
        graphHeight
    }`;

    // Now go to the bottom boundary on the right edge
    path += ` L ${width - paddingRight} ${
      height -
      paddingBottom -
      ((sortedRanges[sortedRanges.length - 1].min - minValue) / valueRange) *
        graphHeight
    }`;

    // Add points for the bottom boundary (min values) from right to left
    for (let i = sortedRanges.length - 1; i >= 0; i--) {
      const x =
        paddingLeft +
        ((sortedRanges[i].timestamp - minTime) / timeRange) * graphWidth;
      const minY =
        height -
        paddingBottom -
        ((sortedRanges[i].min - minValue) / valueRange) * graphHeight;
      path += ` L ${x} ${minY}`;
    }

    // Close the path
    path += ` Z`;

    paths.push(path);
  }

  return paths;
}

function createVerticalGridLines(
  dataPoints: DataPoint[],
  minTime: number,
  maxTime: number,
  dimensions: ChartDimensions,
  formatDate: (date: Date) => string
) {
  const {
    width,
    height,
    paddingLeft,
    paddingRight,
    paddingTop,
    paddingBottom,
  } = dimensions;
  const graphWidth = width - paddingLeft - paddingRight;

  const pointsToShow =
    dataPoints.length <= 6
      ? dataPoints
      : [
          dataPoints[0],
          ...dataPoints.filter(
            (_, i) =>
              i > 0 &&
              i < dataPoints.length - 1 &&
              i % Math.ceil(dataPoints.length / 5) === 0
          ),
          dataPoints[dataPoints.length - 1],
        ];

  return pointsToShow.map((point, index) => {
    const timeRange = maxTime - minTime || 1;
    const x =
      paddingLeft + ((point.timestamp - minTime) / timeRange) * graphWidth;

    return (
      <React.Fragment key={`grid-${index}`}>
        <Line
          x1={x}
          y1={paddingTop}
          x2={x}
          y2={height - paddingBottom}
          stroke={theme.chart.grid.line.color}
          strokeWidth={theme.chart.grid.line.width}
        />
        <SvgText
          x={x}
          y={height - paddingBottom + 20}
          fill={theme.chart.grid.text.color}
          fontSize={theme.chart.grid.text.fontSize}
          textAnchor="middle"
          transform={`rotate(-45, ${x}, ${height - paddingBottom + 20})`}
        >
          {formatDate(point.date)}
        </SvgText>
      </React.Fragment>
    );
  });
}

function createHorizontalGridLines(
  minValue: number,
  maxValue: number,
  dimensions: ChartDimensions,
  unit: string
) {
  const {
    width,
    height,
    paddingLeft,
    paddingRight,
    paddingTop,
    paddingBottom,
  } = dimensions;
  const graphHeight = height - paddingTop - paddingBottom;

  const valueRange = maxValue - minValue || 1;
  const step = valueRange / 4;

  return Array.from({ length: 5 }).map((_, index) => {
    const value = minValue + step * index;
    const y = height - paddingBottom - (index * graphHeight) / 4;

    return (
      <React.Fragment key={`h-grid-${index}`}>
        <Line
          x1={paddingLeft}
          y1={y}
          x2={width - paddingRight}
          y2={y}
          stroke={theme.chart.grid.line.color}
          strokeWidth={theme.chart.grid.line.width}
        />
        <SvgText
          x={paddingLeft - 5}
          y={y + 3}
          fill={theme.chart.grid.text.color}
          fontSize={theme.chart.grid.text.fontSize}
          textAnchor="middle"
        >
          {`${value.toFixed(1)} ${unit}`}
        </SvgText>
      </React.Fragment>
    );
  });
}

function createDataPoints(
  dataPoints: DataPoint[],
  minTime: number,
  maxTime: number,
  minValue: number,
  maxValue: number,
  dimensions: ChartDimensions,
  referenceRanges: DynamicReferenceRangePoint[]
) {
  const {
    width,
    height,
    paddingLeft,
    paddingRight,
    paddingTop,
    paddingBottom,
  } = dimensions;
  const graphWidth = width - paddingLeft - paddingRight;
  const graphHeight = height - paddingTop - paddingBottom;

  // Sort reference ranges by timestamp
  const sortedReferenceRanges = [...referenceRanges].sort(
    (a, b) => a.timestamp - b.timestamp
  );

  return dataPoints.map((point, index) => {
    const timeRange = maxTime - minTime || 1;
    const x =
      paddingLeft + ((point.timestamp - minTime) / timeRange) * graphWidth;

    const valueRange = maxValue - minValue || 1;
    const y =
      height -
      paddingBottom -
      (((point.value ?? 0) - minValue) / valueRange) * graphHeight;

    // Find the appropriate reference range for this point's timestamp
    const getReferenceRangeForTimestamp = (
      timestamp: number
    ): { min: number; max: number } => {
      // If timestamp is before the first reference range, use the first one
      if (timestamp <= sortedReferenceRanges[0].timestamp) {
        return {
          min: sortedReferenceRanges[0].min,
          max: sortedReferenceRanges[0].max,
        };
      }

      // If timestamp is after the last reference range, use the last one
      if (
        timestamp >=
        sortedReferenceRanges[sortedReferenceRanges.length - 1].timestamp
      ) {
        const lastRange =
          sortedReferenceRanges[sortedReferenceRanges.length - 1];
        return {
          min: lastRange.min,
          max: lastRange.max,
        };
      }

      // Find the two reference ranges that surround this timestamp and interpolate
      for (let i = 0; i < sortedReferenceRanges.length - 1; i++) {
        const currentRange = sortedReferenceRanges[i];
        const nextRange = sortedReferenceRanges[i + 1];

        if (
          timestamp >= currentRange.timestamp &&
          timestamp <= nextRange.timestamp
        ) {
          // Calculate how far along we are between the two reference points (0 to 1)
          const timeDelta = nextRange.timestamp - currentRange.timestamp || 1;
          const ratio = (timestamp - currentRange.timestamp) / timeDelta;

          // Interpolate the min and max values
          const min =
            currentRange.min + ratio * (nextRange.min - currentRange.min);
          const max =
            currentRange.max + ratio * (nextRange.max - currentRange.max);

          return { min, max };
        }
      }

      // Fallback - shouldn't happen if the code is correct
      return {
        min: sortedReferenceRanges[0].min,
        max: sortedReferenceRanges[0].max,
      };
    };

    const refRange = getReferenceRangeForTimestamp(point.timestamp);
    const isOutsideRange =
      (point.value ?? 0) < refRange.min || (point.value ?? 0) > refRange.max;

    const pointStyle = isOutsideRange
      ? theme.chart.point.alert
      : theme.chart.point.normal;

    return (
      <Circle
        key={`point-${index}`}
        cx={x}
        cy={y}
        r={pointStyle.radius}
        fill={pointStyle.fill}
        stroke={pointStyle.stroke}
        strokeWidth={pointStyle.strokeWidth}
      />
    );
  });
}
