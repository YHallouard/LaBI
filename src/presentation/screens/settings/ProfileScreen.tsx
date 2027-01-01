import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useLanguage } from "../../i18n";
import { DateField } from "../../components/DateField";
import * as ImagePicker from "expo-image-picker";

import { UserProfile, Gender } from "../../../domain/UserProfile";
import { RetrieveUserProfileUseCase } from "../../../domain/usecases/RetrieveUserProfileUseCase";
import { SaveUserProfileUseCase } from "../../../domain/usecases/SaveUserProfileUseCase";
import { EditUserProfileUseCase } from "../../../domain/usecases/EditUserProfileUseCase";
import { RepositoryFactory } from "../../../infrastructure/repositories/RepositoryFactory";
import {
  colors,
  spacing,
  radii,
  elevation,
  typography,
  ScreenHeader,
  PersonAvatar,
  Banner,
  PrimaryButton,
  ModalGrabber,
} from "../../../design-system";
import {
  persistProfileImage,
  resolveProfileImageUri,
} from "../../../infrastructure/profile/profileImageStorage";

type ProfileScreenProps = {
  onboarding?: boolean;
  onProfileSaved?: () => void;
};

export function ProfileScreen({
  onboarding = false,
  onProfileSaved,
}: ProfileScreenProps = {}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();

  const [profile, setProfile] = useState<UserProfile>({
    id: "",
    firstName: "",
    lastName: "",
    birthDate: new Date(),
    gender: "male" as Gender,
    profileImage: undefined,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [profileExists, setProfileExists] = useState(false);
  /** Ce qu'« Annuler » rétablit. */
  const [savedProfile, setSavedProfile] = useState<UserProfile | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [saveUC, setSaveUC] = useState<SaveUserProfileUseCase | null>(null);
  const [editUC, setEditUC] = useState<EditUserProfileUseCase | null>(null);

  const handlePickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      setErrorMsg(t.profile.permissionDenied);
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      const fileName = await persistProfileImage(result.assets[0].uri);
      setProfile((p) => ({ ...p, profileImage: fileName }));
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const repo = await RepositoryFactory.getUserProfileRepository();
        const saveCase = new SaveUserProfileUseCase(repo);
        const editCase = new EditUserProfileUseCase(repo);
        setSaveUC(saveCase);
        setEditUC(editCase);

        const existing = await new RetrieveUserProfileUseCase(repo).execute();
        if (existing) {
          setProfile(existing);
          setSavedProfile(existing);
          setProfileExists(true);
          if (!onboarding) setIsEditMode(false);
        } else {
          setIsEditMode(true);
        }
      } catch {
        setErrorMsg(t.profile.loadError);
        setIsEditMode(true);
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, []);

  const handleSave = async () => {
    if (!profile.firstName.trim()) {
      setErrorMsg(t.profile.firstNameRequired);
      return;
    }
    if (!profile.lastName.trim()) {
      setErrorMsg(t.profile.lastNameRequired);
      return;
    }
    setErrorMsg(null);
    setIsSaving(true);
    try {
      const validated = {
        ...profile,
        firstName: profile.firstName.trim(),
        lastName: profile.lastName.trim(),
      };
      if (profileExists) {
        await editUC?.execute(validated);
      } else {
        await saveUC?.execute(validated);
      }
      setProfile(validated);
      setSavedProfile(validated);
      setProfileExists(true);
      if (onboarding && onProfileSaved) {
        onProfileSaved();
        return;
      }
      setIsEditMode(false);
      setSuccessMsg(t.profile.saved);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (e) {
      setErrorMsg(
        t.profile.saveError(
          e instanceof Error ? e.message : t.common.unknownError
        )
      );
    } finally {
      setIsSaving(false);
    }
  };

  const formatDate = (d?: Date) =>
    d ? new Date(d).toLocaleDateString(t.locale, { dateStyle: "long" }) : "—";

  const calcAge = (d?: Date) => {
    if (!d) return null;
    const today = new Date();
    const bd = new Date(d);
    let age = today.getFullYear() - bd.getFullYear();
    if (
      today.getMonth() < bd.getMonth() ||
      (today.getMonth() === bd.getMonth() && today.getDate() < bd.getDate())
    )
      age--;
    return age;
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const displayName =
    [profile.firstName, profile.lastName].filter(Boolean).join(" ") ||
    undefined;
  const age = calcAge(profile.birthDate);

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {!onboarding && <ModalGrabber />}
      <ScreenHeader
        title={onboarding ? t.profile.createTitle : t.profile.title}
        subtitle={onboarding ? t.profile.createSubtitle : t.profile.subtitle}
        onBack={onboarding ? undefined : () => router.back()}
        safeArea={onboarding}
        right={
          !onboarding && profileExists && !isEditMode ? (
            <Pressable
              onPress={() => setIsEditMode(true)}
              style={styles.editBtn}
              accessibilityRole="button"
              accessibilityLabel={t.common.edit}
            >
              <Ionicons
                name="pencil-outline"
                size={18}
                color={colors.primary}
              />
            </Pressable>
          ) : undefined
        }
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Avatar + name display */}
        <View style={styles.avatarSection}>
          <Pressable
            onPress={isEditMode ? handlePickImage : undefined}
            accessibilityRole="button"
            accessibilityLabel={t.profile.changePhoto}
            style={styles.avatarWrapper}
          >
            <PersonAvatar
              name={displayName}
              size={80}
              imageUri={resolveProfileImageUri(profile.profileImage)}
            />
            {isEditMode && (
              <View style={styles.cameraOverlay}>
                <Ionicons name="camera" size={16} color="#fff" />
              </View>
            )}
          </Pressable>
          {profileExists && (
            <View style={styles.avatarInfo}>
              <Text style={[typography.h2, { textAlign: "center" }]}>
                {displayName || "—"}
              </Text>
              {age !== null && (
                <Text
                  style={[
                    typography.small,
                    { color: colors.textBody, marginTop: 2 },
                  ]}
                >
                  {t.profile.age(age)} ·{" "}
                  {profile.gender === "female"
                    ? t.profile.female
                    : t.profile.male}
                </Text>
              )}
            </View>
          )}
        </View>

        {/* Banners */}
        {successMsg && <Banner kind="success">{successMsg}</Banner>}
        {errorMsg && <Banner kind="error">{errorMsg}</Banner>}

        {/* Form */}
        <View style={styles.formSection}>
          <Text style={[typography.label, styles.sectionLabel]}>
            {t.profile.subtitle}
          </Text>
          <Text
            style={[
              typography.caption,
              { color: colors.textMuted, marginBottom: spacing[3] },
            ]}
          >
            {t.profile.usage}
          </Text>

          {/* First name */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>{t.profile.firstName}</Text>
            {isEditMode ? (
              <TextInput
                style={styles.input}
                value={profile.firstName}
                onChangeText={(text) =>
                  setProfile((p) => ({ ...p, firstName: text }))
                }
                placeholder={t.profile.firstNamePlaceholder}
                placeholderTextColor={colors.textMuted}
                autoCapitalize="words"
              />
            ) : (
              <Text style={styles.fieldValue}>{profile.firstName || "—"}</Text>
            )}
          </View>

          {/* Last name */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>{t.profile.lastName}</Text>
            {isEditMode ? (
              <TextInput
                style={styles.input}
                value={profile.lastName}
                onChangeText={(text) =>
                  setProfile((p) => ({ ...p, lastName: text }))
                }
                placeholder={t.profile.lastNamePlaceholder}
                placeholderTextColor={colors.textMuted}
                autoCapitalize="words"
              />
            ) : (
              <Text style={styles.fieldValue}>{profile.lastName || "—"}</Text>
            )}
          </View>

          {/* Date of birth */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>{t.profile.birthDate}</Text>
            {isEditMode ? (
              <DateField
                value={new Date(profile.birthDate)}
                onChange={(birthDate) =>
                  setProfile((p) => ({ ...p, birthDate }))
                }
                minimumDate={new Date(1900, 0, 1)}
              />
            ) : (
              <Text style={styles.fieldValue}>
                {formatDate(profile.birthDate)}
              </Text>
            )}
          </View>

          {/* Gender */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>{t.profile.gender}</Text>
            <Text
              style={[
                typography.caption,
                { color: colors.textMuted, marginBottom: spacing[2] },
              ]}
            >
              {t.profile.genderNote}
            </Text>
            {isEditMode ? (
              <View style={styles.genderRow}>
                {(["male", "female"] as Gender[]).map((g) => (
                  <Pressable
                    key={g}
                    onPress={() => setProfile((p) => ({ ...p, gender: g }))}
                    style={[
                      styles.genderOpt,
                      profile.gender === g && styles.genderOptActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.genderOptText,
                        profile.gender === g && styles.genderOptTextActive,
                      ]}
                    >
                      {g === "male" ? t.profile.male : t.profile.female}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : (
              <Text style={styles.fieldValue}>
                {profile.gender === "female"
                  ? t.profile.female
                  : t.profile.male}
              </Text>
            )}
          </View>
        </View>

        {/* Save / Cancel buttons */}
        {isEditMode && (
          <View style={styles.actions}>
            <PrimaryButton onPress={handleSave} size="lg" loading={isSaving}>
              {t.common.save}
            </PrimaryButton>
            {profileExists && !onboarding && (
              <PrimaryButton
                onPress={() => {
                  if (savedProfile) setProfile(savedProfile);
                  setIsEditMode(false);
                  setErrorMsg(null);
                }}
                variant="ghost"
                size="md"
              >
                {t.common.cancel}
              </PrimaryButton>
            )}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[2],
    gap: spacing[4],
  },
  avatarSection: {
    alignItems: "center",
    paddingVertical: spacing[4],
    gap: spacing[3],
  },
  avatarWrapper: { position: "relative" },
  cameraOverlay: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.bg,
  },
  avatarInfo: { alignItems: "center", gap: 2 },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.bgBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionLabel: { marginBottom: spacing[1] },
  formSection: {
    backgroundColor: colors.bgElevated,
    borderRadius: radii.xl,
    padding: spacing[4],
    gap: 0,
    ...elevation[1],
  },
  field: { marginBottom: spacing[4] },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.textBody,
    marginBottom: spacing[1],
  },
  fieldValue: {
    fontSize: 16,
    color: colors.textStrong,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[3],
    backgroundColor: colors.bg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: {
    fontSize: 16,
    color: colors.textStrong,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[3],
    backgroundColor: colors.bg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  genderRow: { flexDirection: "row", gap: spacing[3] },
  genderOpt: {
    flex: 1,
    paddingVertical: spacing[3],
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  genderOptActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  genderOptText: { fontSize: 16, fontWeight: "500", color: colors.textStrong },
  genderOptTextActive: { color: colors.textOnColor },
  actions: { gap: spacing[3] },
});
