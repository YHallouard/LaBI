import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { en } from "./en";
import { fr, Translations } from "./fr";

const TRANSLATIONS = { fr, en };

export type Language = keyof typeof TRANSLATIONS;
/** `system` suit la langue du téléphone. */
export type LanguagePreference = Language | "system";

/** Chaque langue s'écrit dans sa propre langue, pour être reconnue. */
export const LANGUAGE_NAMES: Record<Language, string> = {
  fr: "Français",
  en: "English",
};

const STORAGE_KEY = "language";
const FALLBACK: Language = "en";

const isLanguage = (value: string | null): value is Language =>
  value !== null && Object.keys(TRANSLATIONS).includes(value);

export const detectLanguage = (
  locale: string = Intl.DateTimeFormat().resolvedOptions().locale
): Language => {
  const code = locale.split(/[-_]/)[0].toLowerCase();
  return isLanguage(code) ? code : FALLBACK;
};

interface LanguageContextType {
  t: Translations;
  preference: LanguagePreference;
  setPreference: (preference: LanguagePreference) => void;
}

const LanguageContext = createContext<LanguageContextType>({
  t: TRANSLATIONS[FALLBACK],
  preference: "system",
  setPreference: () => undefined,
});

/** `const { t } = useLanguage();` puis `t.common.save`. */
export const useLanguage = (): LanguageContextType =>
  useContext(LanguageContext);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [preference, setPreferenceState] =
    useState<LanguagePreference>("system");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (isLanguage(stored)) setPreferenceState(stored);
      })
      .catch((error) => console.error("Failed to load language", error));
  }, []);

  const setPreference = useCallback((next: LanguagePreference): void => {
    setPreferenceState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch((error) =>
      console.error("Failed to save language", error)
    );
  }, []);

  const language = preference === "system" ? detectLanguage() : preference;
  const value = useMemo(
    () => ({ t: TRANSLATIONS[language], preference, setPreference }),
    [language, preference, setPreference]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};
