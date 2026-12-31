import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SyncDevicesUseCase } from "../../../domain/usecases/SyncDevicesUseCase";
import { SyncingServiceFactory } from "../../../infrastructure/service/SyncingServiceFactory";
import {
  SyncDeviceInfo,
  SyncProgress,
  SyncRole,
  SyncStatus,
} from "../../../ports/services/SyncingServicePort";
import * as Device from "expo-device";
import { useLanguage } from "../../i18n";
import { RetrieveUserProfileUseCase } from "../../../domain/usecases/RetrieveUserProfileUseCase";
import { ProfileService } from "../../../domain/services/ProfileService";
import { RepositoryFactory } from "../../../infrastructure/repositories/RepositoryFactory";
import { getDatabaseStorage } from "../../../infrastructure/database/DatabaseInitializer";
import {
  colors,
  spacing,
  radii,
  elevation,
  typography,
  ScreenHeader,
  ListSection,
  PrimaryButton,
  SyncHeroCard,
  DeviceDiscoveryRow,
  ModalGrabber,
} from "../../../design-system";

export function SyncScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();

  const [active, setActive] = useState(false);
  const [syncRole, setSyncRole] = useState<SyncRole | null>(null);
  const [discoveredDevices, setDiscoveredDevices] = useState<SyncDeviceInfo[]>(
    []
  );
  const [syncProgress, setSyncProgress] = useState<SyncProgress>({
    status: SyncStatus.IDLE,
    progress: 0,
  });
  const [deviceName, setDeviceName] = useState(
    `Héméa ${Device.modelName ?? t.sync.device}`
  );
  const [isLoading, setIsLoading] = useState(true);

  const ucRef = useRef<SyncDevicesUseCase | null>(null);

  // Load profile for device display name
  useEffect(() => {
    (async () => {
      try {
        const repo = await RepositoryFactory.getUserProfileRepository();
        const profile = await new RetrieveUserProfileUseCase(repo).execute();
        if (profile)
          setDeviceName(
            `${profile.firstName} - ${Device.modelName ?? t.sync.device}`
          );
      } catch {
        /* keep default */
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  // Initialize use case once profile is known
  useEffect(() => {
    if (isLoading) return;
    let isCurrent = true;
    let uc: SyncDevicesUseCase | null = null;
    const initialize = async () => {
      try {
        const syncingService = SyncingServiceFactory.createSyncingService();
        const dbAdapter = await getDatabaseStorage();
        const analysisRepo =
          await RepositoryFactory.getBiologicalAnalysisRepository();
        const profileRepo = await RepositoryFactory.getUserProfileRepository();
        const profileService = ProfileService.getInstance();
        profileService.initialize(profileRepo);
        uc = new SyncDevicesUseCase(
          syncingService,
          dbAdapter,
          analysisRepo,
          profileRepo,
          profileService,
          deviceName
        );
        await uc.initialize();
        if (!isCurrent) return;
        // La déconnexion qui suit ne doit pas effacer le résultat affiché.
        uc.setProgressCallback((next) =>
          setSyncProgress((shown) =>
            next.status === SyncStatus.IDLE &&
            (shown.status === SyncStatus.COMPLETED ||
              shown.status === SyncStatus.ERROR)
              ? shown
              : next
          )
        );
        ucRef.current = uc;
      } catch (e) {
        Alert.alert(t.common.error, t.sync.initError(String(e)));
      }
    };
    initialize();
    return () => {
      isCurrent = false;
      uc?.stopListening().catch(() => {});
    };
  }, [deviceName, isLoading]);

  const showError = (e: unknown) =>
    Alert.alert(
      t.common.error,
      t.status(e instanceof Error ? e.message : String(e))
    );

  // Tant que l'écoute est active, même après un échange raté.
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      setDiscoveredDevices([...(ucRef.current?.getDiscoveredDevices() ?? [])]);
    }, 1000);
    return () => clearInterval(timer);
  }, [active]);

  const handleToggle = async (val: boolean) => {
    const uc = ucRef.current;
    if (!uc) return;
    setActive(val);
    if (val) {
      try {
        await uc.startListening();
      } catch (e) {
        setActive(false);
        showError(e);
      }
    } else {
      try {
        await uc.stopListening();
        setDiscoveredDevices([]);
        setSyncRole(null);
        setSyncProgress({ status: SyncStatus.IDLE, progress: 0 });
      } catch (e) {
        showError(e);
      }
    }
  };

  const handleDevicePress = (device: SyncDeviceInfo) => {
    Alert.alert(device.name, t.sync.chooseRole, [
      { text: t.sync.send, onPress: () => startAsSender() },
      { text: t.sync.receive, onPress: () => startAsReceiver(device.id) },
      { text: t.common.cancel, style: "cancel" },
    ]);
  };

  const startAsSender = async () => {
    const uc = ucRef.current;
    if (!uc) return;
    try {
      setSyncRole(SyncRole.SENDER);
      await uc.startAsSender();
    } catch (e) {
      setSyncRole(null);
      showError(e);
    }
  };

  const startAsReceiver = async (deviceId: string) => {
    const uc = ucRef.current;
    if (!uc) return;
    try {
      setSyncRole(SyncRole.RECEIVER);
      await uc.startAsReceiver();
      const ok = await uc.connectToDevice(deviceId);
      if (!ok) {
        setSyncRole(null);
        Alert.alert(t.common.error, t.sync.connectError);
      }
    } catch (e) {
      setSyncRole(null);
      showError(e);
    }
  };

  const startSync = async () => {
    const uc = ucRef.current;
    if (!uc) return;
    try {
      await uc.startSync();
    } catch (e) {
      showError(e);
    }
  };

  const cancelSync = async () => {
    try {
      await ucRef.current?.stopListening();
      setSyncRole(null);
      setSyncProgress({ status: SyncStatus.IDLE, progress: 0 });
      // Resume listening if hero toggle is still on
      if (active && ucRef.current) {
        await ucRef.current.startListening();
      }
    } catch (e) {
      showError(e);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.root}>
        <ScreenHeader
          title={t.settings.sync}
          subtitle={t.sync.subtitle}
          onBack={() => router.back()}
        />
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text
            style={[
              typography.small,
              { color: colors.textBody, marginTop: spacing[3] },
            ]}
          >
            {t.sync.initializing}
          </Text>
        </View>
      </View>
    );
  }

  const isCompleted = syncProgress.status === SyncStatus.COMPLETED;
  const isError = syncProgress.status === SyncStatus.ERROR;
  const isTransferring = syncProgress.status === SyncStatus.TRANSFERRING;
  const isConnected = syncProgress.status === SyncStatus.CONNECTED;
  const isSenderWaiting =
    syncRole === SyncRole.SENDER && syncProgress.status === SyncStatus.IDLE;
  const showProgress =
    syncRole !== null &&
    !isSenderWaiting &&
    syncProgress.status !== SyncStatus.IDLE;

  return (
    <View style={styles.root}>
      <ModalGrabber />
      <ScreenHeader
        title={t.settings.sync}
        subtitle={t.sync.subtitle}
        onBack={() => router.back()}
      />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero card */}
        <View style={styles.heroWrap}>
          <SyncHeroCard
            active={active}
            onToggle={handleToggle}
            deviceName={deviceName}
          />
        </View>

        {/* Sender: waiting for receiver to connect */}
        {isSenderWaiting && (
          <View style={styles.statusCard}>
            <ActivityIndicator color={colors.primary} />
            <Text style={[typography.small, styles.statusText]}>
              {t.sync.waitingReceiver}
            </Text>
            <PrimaryButton
              onPress={cancelSync}
              variant="ghost"
              size="md"
              style={{ marginTop: spacing[3] }}
            >
              {t.common.cancel}
            </PrimaryButton>
          </View>
        )}

        {/* Connected / transferring / result */}
        {showProgress && (
          <View style={styles.statusCard}>
            {isConnected ? (
              <>
                <Ionicons
                  name={
                    syncRole === SyncRole.RECEIVER
                      ? "cloud-download-outline"
                      : "cloud-upload-outline"
                  }
                  size={48}
                  color={colors.primary}
                />
                {syncRole === SyncRole.SENDER ? (
                  <>
                    <Text style={[typography.small, styles.statusText]}>
                      {t.sync.receiverReady}
                    </Text>
                    <PrimaryButton
                      onPress={startSync}
                      size="lg"
                      style={{ marginTop: spacing[3] }}
                    >
                      {t.sync.start}
                    </PrimaryButton>
                  </>
                ) : (
                  <Text style={[typography.small, styles.statusText]}>
                    {t.sync.waitingSender}
                  </Text>
                )}
                <PrimaryButton
                  onPress={cancelSync}
                  variant="ghost"
                  size="md"
                  style={{ marginTop: spacing[2] }}
                >
                  {t.common.cancel}
                </PrimaryButton>
              </>
            ) : (
              <>
                <View style={styles.progressIconWrap}>
                  <Ionicons
                    name={
                      isCompleted
                        ? "checkmark-circle"
                        : isError
                        ? "alert-circle"
                        : syncRole === SyncRole.RECEIVER
                        ? "cloud-download"
                        : "cloud-upload"
                    }
                    size={52}
                    color={
                      isError
                        ? colors.danger
                        : isCompleted
                        ? colors.successDeep
                        : colors.primary
                    }
                  />
                  {isTransferring && (
                    <ActivityIndicator
                      size="large"
                      color={colors.primary}
                      style={StyleSheet.absoluteFill}
                    />
                  )}
                </View>
                <View style={styles.progressBarBg}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${syncProgress.progress}%` as `${number}%`,
                        backgroundColor: isError
                          ? colors.danger
                          : colors.primary,
                      },
                    ]}
                  />
                </View>
                <Text
                  style={[
                    typography.small,
                    { color: colors.textBody, textAlign: "center" },
                  ]}
                >
                  {syncProgress.message
                    ? t.status(syncProgress.message)
                    : `${syncProgress.progress}%`}
                </Text>
                {isCompleted || isError ? (
                  <PrimaryButton
                    onPress={() => {
                      setSyncRole(null);
                      setSyncProgress({ status: SyncStatus.IDLE, progress: 0 });
                      if (isError) {
                        ucRef.current?.endSession().catch(showError);
                      }
                    }}
                    size="lg"
                    style={{ marginTop: spacing[3] }}
                  >
                    {isCompleted ? t.common.done : t.common.close}
                  </PrimaryButton>
                ) : (
                  <PrimaryButton
                    onPress={cancelSync}
                    variant="ghost"
                    size="md"
                    style={{ marginTop: spacing[3] }}
                  >
                    {t.common.cancel}
                  </PrimaryButton>
                )}
              </>
            )}
          </View>
        )}

        {/* Discovery section — hidden while a sync role is active */}
        {!isSenderWaiting && !showProgress && (
          <ListSection title={t.sync.devices}>
            {!active && (
              <View style={styles.emptyRow}>
                <Text
                  style={[
                    typography.small,
                    { color: colors.textMuted, textAlign: "center" },
                  ]}
                >
                  {t.sync.enableHint}
                </Text>
              </View>
            )}
            {active && discoveredDevices.length === 0 && (
              <View style={styles.emptyRow}>
                <ActivityIndicator size="small" color={colors.textMuted} />
                <Text
                  style={[
                    typography.small,
                    {
                      color: colors.textMuted,
                      marginTop: spacing[2],
                      textAlign: "center",
                    },
                  ]}
                >
                  {t.sync.noDevice}
                </Text>
              </View>
            )}
            {active &&
              discoveredDevices.map((d, i) => (
                <DeviceDiscoveryRow
                  key={d.id}
                  name={d.name}
                  onPress={() => handleDevicePress(d)}
                  isLast={i === discoveredDevices.length - 1}
                />
              ))}
          </ListSection>
        )}

        {/* Privacy footer */}
        <View style={styles.privacyRow}>
          <Ionicons
            name="wifi-outline"
            size={16}
            color={colors.textMuted}
            style={{ marginTop: 1 }}
          />
          <Text style={styles.privacyText}>
            {t.sync.privacyBefore}{" "}
            <Text style={{ color: colors.textStrong, fontWeight: "600" }}>
              {t.sync.privacyDirect}
            </Text>
            {t.sync.privacyAfter}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { paddingTop: spacing[2] },
  heroWrap: {
    marginHorizontal: spacing[4],
    marginBottom: 22,
  },
  statusCard: {
    marginHorizontal: spacing[4],
    marginBottom: 22,
    backgroundColor: colors.bgElevated,
    borderRadius: radii.xl,
    padding: spacing[5],
    alignItems: "center",
    ...elevation[1],
  },
  statusText: {
    color: colors.textBody,
    textAlign: "center",
    marginTop: spacing[3],
  },
  progressIconWrap: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    width: 52,
    height: 52,
  },
  progressBarBg: {
    width: "100%",
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 999,
    overflow: "hidden",
    marginVertical: spacing[3],
  },
  progressBarFill: { height: "100%", borderRadius: 999 },
  emptyRow: {
    padding: spacing[5],
    alignItems: "center",
  },
  privacyRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing[2],
    paddingHorizontal: spacing[5],
    paddingTop: spacing[3],
    paddingBottom: spacing[4],
  },
  privacyText: {
    flex: 1,
    fontSize: 12,
    color: colors.textBody,
    lineHeight: 18,
  },
});
