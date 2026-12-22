import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import en from "./en";
import ar from "./ar";
import fr from "./fr";

const LANGUAGE_KEY = "@werewolf/language";
const dictionaries = { en, fr, ar };

const I18nContext = createContext(null);

const PARAM_TOKEN_REGEX = /\{\{?(\w+)\}?\}/g;

function interpolate(template, params) {
  if (!params || typeof template !== "string") return template;
  return template.replace(PARAM_TOKEN_REGEX, (match, key) =>
    Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : match,
  );
}

export function I18nProvider({ children }) {
  const [language, setLanguageState] = useState("en");

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(LANGUAGE_KEY);
        if (saved === "en" || saved === "fr" || saved === "ar") {
          setLanguageState(saved);
        }
      } catch (e) {
        // Storage unavailable; fall back to default language silently.
      }
    })();
  }, []);

  const setLanguage = useCallback((value) => {
    setLanguageState(value);
    AsyncStorage.setItem(LANGUAGE_KEY, value).catch(() => {});
  }, []);

  const isRTL = language === "ar";

  // Translates a UI string key from the centralized dictionaries.
  const t = useMemo(() => {
    return (key, params) => {
      const dict = dictionaries[language] || dictionaries.en;
      const template = dict[key] ?? dictionaries.en[key] ?? key;
      return interpolate(template, params);
    };
  }, [language]);

  // Reads a { en, ar } style localized field straight off a data object
  // (used for role names/descriptions, which live in data/roles.js
  // rather than in the UI-string dictionaries above).
  const localize = useMemo(() => {
    return (localizedField) => {
      if (!localizedField) return "";
      return localizedField[language] ?? localizedField.en ?? "";
    };
  }, [language]);

  const value = useMemo(
    () => ({ language, setLanguage, isRTL, t, localize }),
    [language, isRTL, t, localize],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within an I18nProvider");
  return ctx;
}
