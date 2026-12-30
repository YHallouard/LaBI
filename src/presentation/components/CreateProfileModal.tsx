import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Platform,
  Alert,
  KeyboardAvoidingView,
  ActivityIndicator,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ScreenLayout } from "./ScreenLayout";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as ImagePicker from "expo-image-picker";
import { UserProfile, Gender } from "../../domain/UserProfile";
import { SaveUserProfileUseCase } from "../../domain/usecases/SaveUserProfileUseCase";
import { RepositoryFactory } from "../../infrastructure/repositories/RepositoryFactory";
import { UserProfileRepository } from "../../ports/repositories/UserProfileRepository";
import { colorPalette, generateAlpha } from "../../config/themes";
import { useLanguage } from "../i18n";

type CreateProfileModalProps = {
  visible: boolean;
  onProfileCreated: () => void;
};

export const CreateProfileModal: React.FC<CreateProfileModalProps> = ({
  visible,
  onProfileCreated,
}) => {
  const { t } = useLanguage();

  const [profile, setProfile] = useState<UserProfile>({
    id: "",
    firstName: "",
    lastName: "",
    birthDate: new Date(),
    gender: "male" as Gender,
    profileImage: undefined,
  });

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  /* eslint-disable-next-line @typescript-eslint/no-unused-vars */
  const [error, setError] = useState<string | null>(null);
  const [userProfileRepository, setUserProfileRepository] =
    useState<UserProfileRepository | null>(null);
  const [saveUserProfileUseCase, setSaveUserProfileUseCase] =
    useState<SaveUserProfileUseCase | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    const initializeRepository = async () => {
      try {
        setIsInitializing(true);
        const repository = await RepositoryFactory.getUserProfileRepository();
        setUserProfileRepository(repository);
        setSaveUserProfileUseCase(new SaveUserProfileUseCase(repository));
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : t.common.unknownError;
        Alert.alert(t.profile.repositoryError, errorMessage);
      } finally {
        setIsInitializing(false);
      }
    };

    initializeRepository();
  }, []);

  const saveProfile = async () => {
    if (!userProfileRepository || !saveUserProfileUseCase) {
      Alert.alert(t.common.error, t.profile.repositoryNotReady);
      return;
    }

    if (!isProfileValid()) {
      return;
    }

    const validatedProfile = createValidatedProfile();

    setIsSaving(true);
    try {
      const saveResult = await saveUserProfileUseCase.execute(validatedProfile);
      if (saveResult) {
        showSuccessAndNotifyCreation();
      } else {
        throw new Error("Save operation returned false");
      }
    } catch (error) {
      handleSaveError(error);
    } finally {
      setIsSaving(false);
    }
  };

  const createValidatedProfile = (): UserProfile => {
    return {
      ...profile,
      firstName: profile.firstName ? profile.firstName.trim() : "Unknown",
      lastName: profile.lastName ? profile.lastName.trim() : "Unknown",
    };
  };

  const showSuccessAndNotifyCreation = () => {
    setSuccessMessage(t.profile.saved);
    scheduleSuccessMessageDismissal();
    scheduleProfileCreatedCallback();
  };

  const scheduleSuccessMessageDismissal = () => {
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const scheduleProfileCreatedCallback = () => {
    setTimeout(() => {
      onProfileCreated();
    }, 1500);
  };

  const handleSaveError = (error: unknown) => {
    const errorMessage =
      error instanceof Error ? error.message : t.common.unknownError;
    Alert.alert(t.common.error, t.profile.saveError(errorMessage));
  };

  const isProfileValid = (): boolean => {
    if (!isFirstNameValid()) return false;
    if (!isLastNameValid()) return false;
    if (!isBirthDateValid()) return false;
    if (!isGenderSelected()) return false;

    return true;
  };

  const isFirstNameValid = (): boolean => {
    if (!profile.firstName.trim()) {
      Alert.alert(t.common.error, t.profile.firstNameRequired);
      return false;
    }
    return true;
  };

  const isLastNameValid = (): boolean => {
    if (!profile.lastName.trim()) {
      Alert.alert(t.common.error, t.profile.lastNameRequired);
      return false;
    }
    return true;
  };

  const isBirthDateValid = (): boolean => {
    if (!profile.birthDate) {
      Alert.alert(t.common.error, t.profile.birthDateRequired);
      return false;
    }
    return true;
  };

  const isGenderSelected = (): boolean => {
    if (!profile.gender) {
      Alert.alert(t.common.error, t.profile.genderRequired);
      return false;
    }
    return true;
  };

  const pickImage = async () => {
    const permissionResult = await requestMediaLibraryPermission();
    if (!permissionResult) return;

    const result = await launchImagePicker();
    handleImageSelectionResult(result);
  };

  const requestMediaLibraryPermission = async (): Promise<boolean> => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== "granted") {
      Alert.alert(t.profile.permissionTitle, t.profile.permissionMessage);
      return false;
    }
    return true;
  };

  const launchImagePicker = async () => {
    return await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });
  };

  const handleImageSelectionResult = (
    result: ImagePicker.ImagePickerResult
  ) => {
    if (!result.canceled && result.assets && result.assets.length > 0) {
      updateProfileWithSelectedImage(result.assets[0].uri);
    }
  };

  const updateProfileWithSelectedImage = (imageUri: string) => {
    setProfile({ ...profile, profileImage: imageUri });
  };
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  const handleDateChange = (event: any, selectedDate?: Date) => {
    handleDatePickerVisibilityForAndroid();
    updateBirthDateIfSelected(selectedDate);
  };

  const handleDatePickerVisibilityForAndroid = () => {
    if (Platform.OS === "android") {
      setShowDatePicker(false);
    }
  };

  const updateBirthDateIfSelected = (selectedDate?: Date) => {
    if (selectedDate) {
      setProfile({ ...profile, birthDate: selectedDate });
    }
  };

  const openDatePicker = () => {
    setShowDatePicker(true);
  };

  const hideDatePicker = () => {
    setShowDatePicker(false);
  };

  const formatBirthDate = (date?: Date): string => {
    if (!date) return t.profile.selectDate;

    const options: Intl.DateTimeFormatOptions = {
      year: "numeric",
      month: "long",
      day: "numeric",
    };
    return date.toLocaleDateString(t.locale, options);
  };

  const calculateAge = (birthDate: Date): number => {
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();

    if (isBirthdayNotYetOccurred(today, birthDate)) {
      age--;
    }

    return age;
  };

  const isBirthdayNotYetOccurred = (today: Date, birthDate: Date): boolean => {
    const m = today.getMonth() - birthDate.getMonth();
    return m < 0 || (m === 0 && today.getDate() < birthDate.getDate());
  };

  const updateFirstName = (text: string) => {
    setProfile({ ...profile, firstName: text });
  };

  const updateLastName = (text: string) => {
    setProfile({ ...profile, lastName: text });
  };

  const selectMaleGender = () => {
    setProfile({ ...profile, gender: "male" as Gender });
  };

  const selectFemaleGender = () => {
    setProfile({ ...profile, gender: "female" as Gender });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      presentationStyle="formSheet"
    >
      <ScreenLayout>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={100}
        >
          {isInitializing ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator
                size="large"
                color={colorPalette.primary.main}
              />
              <Text style={styles.loadingText}>{t.profile.initializing}</Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.container}>
              <HeaderSection />

              {successMessage && (
                <SuccessMessageDisplay message={successMessage} />
              )}
              {error && <ErrorMessageDisplay message={error} />}

              <ProfileImageSection profile={profile} onPickImage={pickImage} />

              <PersonalInformationSection
                profile={profile}
                onFirstNameChange={updateFirstName}
                onLastNameChange={updateLastName}
                birthDateFormatted={formatBirthDate(profile.birthDate)}
                age={calculateAge(profile.birthDate)}
                onOpenDatePicker={openDatePicker}
                showDatePicker={showDatePicker}
                onDateChange={handleDateChange}
                onDatePickerDismiss={hideDatePicker}
                onSelectMale={selectMaleGender}
                onSelectFemale={selectFemaleGender}
              />

              <SaveButton onPress={saveProfile} isSaving={isSaving} />

              <View style={styles.bottomSpacer} />
            </ScrollView>
          )}
        </KeyboardAvoidingView>
      </ScreenLayout>
    </Modal>
  );
};

const HeaderSection = () => {
  const { t } = useLanguage();

  return (
    <>
      <Text style={styles.title}>{t.profile.createTitle}</Text>
      <Text style={styles.subtitle}>{t.profile.createSubtitle}</Text>
    </>
  );
};

const SuccessMessageDisplay = ({ message }: { message: string }) => (
  <View style={styles.successMessageContainer}>
    <Text style={styles.successMessageText}>{message}</Text>
  </View>
);

const ErrorMessageDisplay = ({ message }: { message: string }) => (
  <View style={styles.errorContainer}>
    <Text style={styles.errorText}>{message}</Text>
  </View>
);

const ProfileImageSection = ({
  profile,
  onPickImage,
}: {
  profile: UserProfile;
  onPickImage: () => void;
}) => {
  const { t } = useLanguage();

  const renderProfileImage = () => {
    if (profile.profileImage) {
      return (
        <Image
          source={{ uri: profile.profileImage }}
          style={styles.profileImage}
        />
      );
    } else {
      return (
        <InitialsDisplay
          firstName={profile.firstName}
          lastName={profile.lastName}
        />
      );
    }
  };

  return (
    <View style={styles.imageSection}>
      {renderProfileImage()}
      <TouchableOpacity style={styles.changeImageButton} onPress={onPickImage}>
        <Ionicons
          name="camera-outline"
          size={24}
          color={colorPalette.primary.main}
        />
        <Text style={styles.changeImageText}>{t.profile.addPhoto}</Text>
      </TouchableOpacity>
    </View>
  );
};

const InitialsDisplay = ({
  firstName,
  lastName,
}: {
  firstName: string;
  lastName: string;
}) => {
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();

  return (
    <View style={styles.initialsContainer}>
      <Text style={styles.initialsText}>{initials}</Text>
    </View>
  );
};

const PersonalInformationSection = ({
  profile,
  onFirstNameChange,
  onLastNameChange,
  birthDateFormatted,
  age,
  onOpenDatePicker,
  showDatePicker,
  onDateChange,
  onDatePickerDismiss,
  onSelectMale,
  onSelectFemale,
}: {
  profile: UserProfile;
  onFirstNameChange: (text: string) => void;
  onLastNameChange: (text: string) => void;
  birthDateFormatted: string;
  age: number;
  onOpenDatePicker: () => void;
  showDatePicker: boolean;
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  onDateChange: (event: any, date?: Date) => void;
  onDatePickerDismiss: () => void;
  onSelectMale: () => void;
  onSelectFemale: () => void;
}) => {
  const { t } = useLanguage();

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>{t.profile.personalInformation}</Text>
      </View>

      <NameInputFields
        firstName={profile.firstName}
        lastName={profile.lastName}
        onFirstNameChange={onFirstNameChange}
        onLastNameChange={onLastNameChange}
      />

      <DateOfBirthField
        birthDateFormatted={birthDateFormatted}
        age={age}
        onOpenDatePicker={onOpenDatePicker}
        showDatePicker={showDatePicker}
        birthDate={profile.birthDate}
        onDateChange={onDateChange}
        onDatePickerDismiss={onDatePickerDismiss}
      />

      <GenderSelectionField
        selectedGender={profile.gender}
        onSelectMale={onSelectMale}
        onSelectFemale={onSelectFemale}
      />
    </View>
  );
};

const NameInputFields = ({
  firstName,
  lastName,
  onFirstNameChange,
  onLastNameChange,
}: {
  firstName: string;
  lastName: string;
  onFirstNameChange: (text: string) => void;
  onLastNameChange: (text: string) => void;
}) => {
  const { t } = useLanguage();

  return (
    <>
      <View style={styles.inputGroup}>
        <Text style={styles.label}>{t.profile.firstName}</Text>
        <TextInput
          style={styles.input}
          value={firstName}
          onChangeText={onFirstNameChange}
          placeholder={t.profile.firstNamePlaceholder}
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>{t.profile.lastName}</Text>
        <TextInput
          style={styles.input}
          value={lastName}
          onChangeText={onLastNameChange}
          placeholder={t.profile.lastNamePlaceholder}
        />
      </View>
    </>
  );
};

const DateOfBirthField = ({
  birthDateFormatted,
  age,
  onOpenDatePicker,
  showDatePicker,
  birthDate,
  onDateChange,
  onDatePickerDismiss,
}: {
  birthDateFormatted: string;
  age: number;
  onOpenDatePicker: () => void;
  showDatePicker: boolean;
  birthDate: Date;
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  onDateChange: (event: any, date?: Date) => void;
  onDatePickerDismiss: () => void;
}) => {
  const { t } = useLanguage();

  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{t.profile.birthDate}</Text>
      <TouchableOpacity
        style={styles.datePickerButton}
        onPress={onOpenDatePicker}
        activeOpacity={0.6}
      >
        <Ionicons
          name="calendar-outline"
          size={18}
          color={colorPalette.primary.main}
          style={styles.calendarIcon}
        />
        <Text style={styles.datePickerButtonText}>
          {birthDateFormatted} ({t.profile.age(age)})
        </Text>
        <Ionicons
          name="chevron-down"
          size={16}
          color={colorPalette.neutral.light}
        />
      </TouchableOpacity>

      {showDatePicker && (
        <DatePickerDisplay
          birthDate={birthDate}
          onDateChange={onDateChange}
          onDismiss={onDatePickerDismiss}
        />
      )}
      <Text style={styles.fieldHint}>{t.profile.changeDate}</Text>
    </View>
  );
};

const DatePickerDisplay = ({
  birthDate,
  onDateChange,
  onDismiss,
}: {
  birthDate: Date;
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  onDateChange: (event: any, date?: Date) => void;
  onDismiss: () => void;
}) => (
  <View style={styles.inlineDatePickerContainer}>
    {Platform.OS === "ios" ? (
      <IOSDatePicker
        birthDate={birthDate}
        onDateChange={onDateChange}
        onDismiss={onDismiss}
      />
    ) : (
      <AndroidDatePicker birthDate={birthDate} onDateChange={onDateChange} />
    )}
  </View>
);

const IOSDatePicker = ({
  birthDate,
  onDateChange,
  onDismiss,
}: {
  birthDate: Date;
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  onDateChange: (event: any, date?: Date) => void;
  onDismiss: () => void;
}) => {
  const { t } = useLanguage();

  return (
    <View style={styles.iosInlinePicker}>
      <DateTimePicker
        value={birthDate || new Date()}
        mode="date"
        locale={t.locale}
        display="spinner"
        onChange={onDateChange}
        maximumDate={new Date()}
        minimumDate={new Date(1900, 0, 1)}
        style={styles.iosPicker}
      />
      <View style={styles.iosButtonRow}>
        <TouchableOpacity
          onPress={onDismiss}
          style={styles.iosDatePickerButton}
        >
          <Text style={styles.iosDatePickerButtonText}>{t.common.cancel}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onDismiss}
          style={[styles.iosDatePickerButton, styles.iosDatePickerDoneButton]}
        >
          <Text
            style={[
              styles.iosDatePickerButtonText,
              styles.iosDatePickerDoneText,
            ]}
          >
            {t.common.done}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const AndroidDatePicker = ({
  birthDate,
  onDateChange,
}: {
  birthDate: Date;
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  onDateChange: (event: any, date?: Date) => void;
}) => {
  const { t } = useLanguage();

  return (
    <DateTimePicker
      value={birthDate || new Date()}
      mode="date"
      locale={t.locale}
      display="default"
      onChange={onDateChange}
      maximumDate={new Date()}
      minimumDate={new Date(1900, 0, 1)}
    />
  );
};

const GenderSelectionField = ({
  selectedGender,
  onSelectMale,
  onSelectFemale,
}: {
  selectedGender: Gender;
  onSelectMale: () => void;
  onSelectFemale: () => void;
}) => {
  const { t } = useLanguage();

  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{t.profile.gender}</Text>
      <Text style={styles.genderNote}>{t.profile.genderNote}</Text>

      <View style={styles.genderOptions}>
        <GenderOption
          label={t.profile.male}
          isSelected={selectedGender === "male"}
          onSelect={onSelectMale}
        />

        <GenderOption
          label={t.profile.female}
          isSelected={selectedGender === "female"}
          onSelect={onSelectFemale}
        />
      </View>
    </View>
  );
};

const GenderOption = ({
  label,
  isSelected,
  onSelect,
}: {
  label: string;
  isSelected: boolean;
  onSelect: () => void;
}) => (
  <TouchableOpacity
    style={[styles.genderOption, isSelected && styles.genderOptionSelected]}
    onPress={onSelect}
  >
    <Text
      style={[
        styles.genderOptionText,
        isSelected && styles.genderOptionTextSelected,
      ]}
    >
      {label}
    </Text>
  </TouchableOpacity>
);

const SaveButton = ({
  onPress,
  isSaving,
}: {
  onPress: () => void;
  isSaving: boolean;
}) => {
  const { t } = useLanguage();

  return (
    <TouchableOpacity
      style={styles.saveButton}
      onPress={onPress}
      disabled={isSaving}
    >
      {isSaving ? (
        <ActivityIndicator size="small" color={colorPalette.neutral.white} />
      ) : (
        <Text style={styles.saveButtonText}>{t.profile.continue}</Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 20,
    flexGrow: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: colorPalette.neutral.main,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: colorPalette.neutral.light,
    marginBottom: 24,
  },
  imageSection: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 30,
    width: "100%",
  },
  profileImage: {
    width: 140,
    height: 140,
    borderRadius: 70,
    marginBottom: 15,
    borderWidth: 3,
    borderColor: colorPalette.neutral.background,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  initialsContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colorPalette.primary.main,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
    borderWidth: 3,
    borderColor: colorPalette.neutral.background,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  initialsText: {
    color: colorPalette.neutral.white,
    fontSize: 40,
    fontWeight: "bold",
  },
  changeImageButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
  },
  changeImageText: {
    color: colorPalette.primary.main,
    marginLeft: 5,
    fontSize: 16,
  },
  section: {
    backgroundColor: colorPalette.neutral.white,
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
    width: "100%",
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colorPalette.neutral.main,
  },
  inputGroup: {
    marginBottom: 20,
    width: "100%",
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 8,
    color: colorPalette.neutral.light,
  },
  input: {
    borderWidth: 1,
    borderColor: colorPalette.neutral.lighter,
    borderRadius: 5,
    padding: 12,
    fontSize: 16,
    width: "100%",
    backgroundColor: colorPalette.neutral.background,
  },
  datePickerButton: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colorPalette.neutral.lighter,
    borderRadius: 8,
    padding: 14,
    paddingRight: 16,
    width: "100%",
    backgroundColor: colorPalette.neutral.background,
    marginBottom: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  datePickerButtonText: {
    fontSize: 16,
    color: colorPalette.neutral.main,
    flex: 1,
    marginRight: 10,
  },
  genderNote: {
    fontSize: 12,
    color: colorPalette.neutral.light,
    marginBottom: 10,
    fontStyle: "italic",
  },
  genderOptions: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  genderOption: {
    flex: 1,
    borderWidth: 1,
    borderColor: colorPalette.neutral.lighter,
    borderRadius: 5,
    padding: 10,
    alignItems: "center",
    marginHorizontal: 5,
  },
  genderOptionSelected: {
    backgroundColor: colorPalette.primary.main,
    borderColor: colorPalette.primary.main,
  },
  genderOptionText: {
    fontSize: 16,
    color: colorPalette.neutral.main,
  },
  genderOptionTextSelected: {
    color: colorPalette.neutral.white,
  },
  saveButton: {
    backgroundColor: colorPalette.primary.main,
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 20,
    marginBottom: 30,
    width: "100%",
    shadowColor: colorPalette.primary.main,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },
  saveButtonText: {
    color: colorPalette.neutral.white,
    fontSize: 16,
    fontWeight: "bold",
  },
  calendarIcon: {
    marginRight: 10,
  },
  fieldHint: {
    fontSize: 12,
    color: colorPalette.neutral.light,
    marginTop: 2,
    marginLeft: 5,
    fontStyle: "italic",
  },
  inlineDatePickerContainer: {
    width: "100%",
    marginTop: 5,
    marginBottom: 10,
  },
  iosInlinePicker: {
    backgroundColor: colorPalette.neutral.white,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 5,
    borderWidth: 1,
    borderColor: colorPalette.neutral.lighter,
    overflow: "hidden",
  },
  iosButtonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 10,
    backgroundColor: colorPalette.neutral.background,
    borderBottomWidth: 1,
    borderBottomColor: colorPalette.neutral.lighter,
  },
  iosDatePickerButton: {
    padding: 8,
    paddingHorizontal: 12,
  },
  iosDatePickerButtonText: {
    fontSize: 16,
    color: colorPalette.primary.main,
  },
  iosDatePickerDoneButton: {
    backgroundColor: colorPalette.primary.main,
    borderRadius: 6,
  },
  iosDatePickerDoneText: {
    color: colorPalette.neutral.white,
    fontWeight: "600",
  },
  iosPicker: {
    height: 200,
    width: "100%",
  },
  successMessageContainer: {
    backgroundColor: generateAlpha(colorPalette.feedback.success, 0.1),
    padding: 12,
    borderRadius: 4,
    marginBottom: 20,
  },
  successMessageText: {
    color: colorPalette.feedback.success,
    fontSize: 16,
    textAlign: "center",
  },
  errorContainer: {
    backgroundColor: generateAlpha(colorPalette.feedback.error, 0.1),
    padding: 12,
    borderRadius: 4,
    marginBottom: 20,
  },
  errorText: {
    color: colorPalette.feedback.error,
    fontSize: 16,
    textAlign: "center",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: colorPalette.primary.main,
    fontSize: 16,
    marginTop: 10,
  },
  bottomSpacer: {
    height: 90,
  },
});
