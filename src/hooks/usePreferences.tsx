import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  TRANSLATIONS,
  type AccentTheme,
  type AppLanguage,
  type ThemeMode,
  type TranslationDict,
} from "@/src/i18n/translations";

interface PreferencesContextValue {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  isDark: boolean;
  toggleQuickDark: () => void;
  accentTheme: AccentTheme;
  setAccentTheme: (accent: AccentTheme) => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  t: TranslationDict;
  resetPreferences: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function getSystemPrefersDark(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem("devvidu_theme_mode");
    return saved === "dark" || saved === "light" || saved === "system" ? saved : "light";
  });

  const [systemDark, setSystemDark] = useState<boolean>(getSystemPrefersDark);

  const [accentTheme, setAccentTheme] = useState<AccentTheme>(() => {
    const saved = localStorage.getItem("devvidu_theme_accent");
    return saved === "emerald" || saved === "haramain" || saved === "madinah"
      ? saved
      : "emerald";
  });

  const [language, setLanguage] = useState<AppLanguage>(() => {
    const saved = localStorage.getItem("devvidu_lang");
    return saved === "id" || saved === "en" || saved === "ar" ? saved : "id";
  });

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, []);

  const isDark = themeMode === "dark" || (themeMode === "system" && systemDark);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", isDark);
    root.setAttribute("data-accent", accentTheme);
    root.setAttribute("lang", language);
    root.setAttribute("dir", language === "ar" ? "rtl" : "ltr");

    localStorage.setItem("devvidu_theme_mode", themeMode);
    localStorage.setItem("devvidu_theme_accent", accentTheme);
    localStorage.setItem("devvidu_lang", language);
  }, [isDark, themeMode, accentTheme, language]);

  const toggleQuickDark = () => {
    setThemeMode(isDark ? "light" : "dark");
  };

  const resetPreferences = () => {
    setThemeMode("light");
    setAccentTheme("emerald");
    setLanguage("id");
  };

  const value = useMemo<PreferencesContextValue>(
    () => ({
      themeMode,
      setThemeMode,
      isDark,
      toggleQuickDark,
      accentTheme,
      setAccentTheme,
      language,
      setLanguage,
      t: TRANSLATIONS[language],
      resetPreferences,
    }),
    [themeMode, isDark, accentTheme, language],
  );

  return (
    <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used within PreferencesProvider");
  }
  return ctx;
}
