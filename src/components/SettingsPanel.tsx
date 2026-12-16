import { useEffect, useMemo, useState } from "react";
import {
  Award,
  Check,
  Globe,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Shield,
  Sun,
} from "lucide-react";
import type { DevviduUser } from "@/src/components/AuthModal";
import { usePreferences } from "@/src/hooks/usePreferences";
import type { AccentTheme, AppLanguage, ThemeMode } from "@/src/i18n/translations";

interface SettingsPanelProps {
  user: DevviduUser;
}

const LEVELS = [
  { level: 1, nameId: "Mubtadi (Perintis)", nameEn: "Seeker", nameAr: "مبتدئ", minXp: 0 },
  { level: 2, nameId: "Istiqomah", nameEn: "Steadfast", nameAr: "مستقيم", minXp: 120 },
  { level: 3, nameId: "Muttaqin", nameEn: "Mindful", nameAr: "متقٍ", minXp: 280 },
  { level: 4, nameId: "Muhsin", nameEn: "Devoted", nameAr: "محسن", minXp: 500 },
  { level: 5, nameId: "Hafizh Fokus", nameEn: "Guardian of Focus", nameAr: "حافظ التركيز", minXp: 800 },
];

export function SettingsPanel({ user }: SettingsPanelProps) {
  const {
    themeMode,
    setThemeMode,
    accentTheme,
    setAccentTheme,
    language,
    setLanguage,
    t,
    resetPreferences,
  } = usePreferences();

  const [confirmReset, setConfirmReset] = useState(false);
  const [resetNotice, setResetNotice] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const onDataChange = () => setRefreshTick((n) => n + 1);
    window.addEventListener("devvidu-data-updated", onDataChange);
    return () => window.removeEventListener("devvidu-data-updated", onDataChange);
  }, []);

  const stats = useMemo(() => {
    void refreshTick;
    const readCount = (key: string, fn: (val: unknown) => number) => {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return 0;
        return fn(JSON.parse(raw));
      } catch {
        return 0;
      }
    };

    const prayersDone = readCount("devvidu_prayed", (obj) =>
      obj && typeof obj === "object"
        ? Object.values(obj as Record<string, boolean>).filter(Boolean).length
        : 0,
    );
    const habitsDone = readCount("devvidu_habits", (obj) =>
      obj && typeof obj === "object"
        ? Object.values(obj as Record<string, boolean>).filter(Boolean).length
        : 0,
    );
    const focusDone = readCount("devvidu_focus_history", (arr) =>
      Array.isArray(arr) ? arr.length : 0,
    );
    const workoutsDone = readCount("devvidu_workouts", (arr) =>
      Array.isArray(arr) ? arr.length : 0,
    );
    const mealsLogged = readCount("devvidu_meals_v1", (arr) =>
      Array.isArray(arr) ? arr.length : 0,
    );

    const totalXp =
      prayersDone * 25 +
      habitsDone * 20 +
      focusDone * 40 +
      workoutsDone * 30 +
      mealsLogged * 15;

    let currentLevel = LEVELS[0];
    let nextLevel = LEVELS[1];
    for (let i = 0; i < LEVELS.length; i++) {
      if (totalXp >= LEVELS[i].minXp) {
        currentLevel = LEVELS[i];
        nextLevel = LEVELS[i + 1] ?? LEVELS[i];
      }
    }

    const span = Math.max(1, nextLevel.minXp - currentLevel.minXp);
    const progressPct =
      currentLevel.level === nextLevel.level
        ? 100
        : Math.min(100, Math.round(((totalXp - currentLevel.minXp) / span) * 100));

    return {
      prayersDone,
      habitsDone,
      focusDone,
      workoutsDone,
      mealsLogged,
      totalXp,
      currentLevel,
      nextLevel,
      progressPct,
    };
  }, [refreshTick]);

  const levelName =
    language === "en"
      ? stats.currentLevel.nameEn
      : language === "ar"
        ? stats.currentLevel.nameAr
        : stats.currentLevel.nameId;

  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  const handleConfirmReset = () => {
    resetPreferences();
    setConfirmReset(false);
    setResetNotice(t.settings.resetDoneNotice);
  };

  const languages: { id: AppLanguage; label: string; native: string }[] = [
    { id: "id", label: "Indonesia", native: "Bahasa Indonesia" },
    { id: "en", label: "Inggris", native: "English" },
    { id: "ar", label: "Arab", native: "العربية" },
  ];

  const modes: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
    { id: "light", label: t.settings.modeLight, icon: Sun },
    { id: "dark", label: t.settings.modeDark, icon: Moon },
    { id: "system", label: t.settings.modeSystem, icon: Monitor },
  ];

  const accents: { id: AccentTheme; label: string; swatch: string }[] = [
    { id: "emerald", label: t.settings.accentEmerald, swatch: "#14533e" },
    { id: "haramain", label: t.settings.accentHaramain, swatch: "#1e40af" },
    { id: "madinah", label: t.settings.accentMadinah, swatch: "#854d0e" },
  ];

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="card-elegant p-6">
        <h2 className="font-display text-xl font-extrabold text-foreground sm:text-2xl">
          {t.settings.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t.settings.subtitle}</p>
      </div>

      {/* 1. Profile Level Ibadah */}
      <div className="card-elegant space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-lg font-extrabold text-primary-foreground shadow-sm">
              {initials || "DV"}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-primary">
                {t.settings.profileSection}
              </p>
              <h3 className="truncate font-display text-lg font-extrabold text-foreground">
                {user.name}
              </h3>
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-2xl border border-primary/25 bg-primary-container px-4 py-2.5 text-primary-container-foreground">
            <Award className="size-5 shrink-0 text-primary" />
            <div>
              <p className="text-xs font-extrabold tabular-nums">
                {t.settings.levelBadgePrefix} {stats.currentLevel.level} · {levelName}
              </p>
              <p className="text-[11px] tabular-nums opacity-85">
                {stats.totalXp} {t.settings.xpProgressLabel}
              </p>
            </div>
          </div>
        </div>

        {/* XP Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className="font-semibold text-foreground">
              {stats.totalXp} / {stats.nextLevel.minXp} XP
            </span>
            <span className="text-muted-foreground">
              {t.settings.nextRankLabel} · {stats.progressPct}%
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${stats.progressPct}%` }}
            />
          </div>
        </div>

        {/* Activity Breakdown */}
        <div className="border-t border-border pt-4">
          <p className="mb-3 text-xs font-semibold text-muted-foreground">
            {t.settings.activityStatsTitle}
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              [t.settings.prayersDone, stats.prayersDone],
              [t.settings.habitsDone, stats.habitsDone],
              [t.settings.focusDone, stats.focusDone],
              [t.settings.workoutsDone, stats.workoutsDone],
              [t.settings.mealsLogged, stats.mealsLogged],
            ].map(([label, val]) => (
              <div
                key={String(label)}
                className="rounded-xl border border-border bg-background p-3"
              >
                <p className="font-display text-xl font-extrabold tabular-nums text-primary">
                  {val}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Bahasa & Tema Aplikasi */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Bahasa Aplikasi */}
        <div className="card-elegant space-y-4 p-6">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-container text-primary">
              <Globe className="size-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-foreground">
                {t.settings.languageSection}
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {t.settings.languageDesc}
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            {languages.map((item) => {
              const active = language === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLanguage(item.id)}
                  className={`press flex w-full cursor-pointer items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors ${
                    active
                      ? "border-primary bg-primary-container/60 text-foreground"
                      : "border-border bg-background text-foreground hover:bg-muted/60"
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold">{item.native}</p>
                    <p className="text-[11px] text-muted-foreground">{item.label}</p>
                  </div>
                  {active && <Check className="size-4 shrink-0 text-primary" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tema Aplikasi & Mode Gelap */}
        <div className="card-elegant space-y-5 p-6">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-container text-primary">
              <Palette className="size-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-foreground">
                {t.settings.themeSection}
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {t.settings.themeDesc}
              </p>
            </div>
          </div>

          {/* Mode Tampilan (Terang / Gelap / Sistem) */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-foreground">{t.settings.modeLabel}</p>
            <div className="grid grid-cols-3 gap-2">
              {modes.map((m) => {
                const Icon = m.icon;
                const active = themeMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setThemeMode(m.id)}
                    className={`press flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border py-3 text-xs font-semibold transition-colors ${
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-foreground hover:bg-muted"
                    }`}
                  >
                    <Icon className="size-4" />
                    <span className="whitespace-nowrap">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pilihan Aksen Warna */}
          <div className="space-y-2 border-t border-border pt-4">
            <p className="text-xs font-semibold text-foreground">{t.settings.accentLabel}</p>
            <div className="grid gap-2">
              {accents.map((acc) => {
                const active = accentTheme === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => setAccentTheme(acc.id)}
                    className={`press flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                      active
                        ? "border-primary bg-primary-container/50 text-foreground"
                        : "border-border bg-background text-foreground hover:bg-muted"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className="size-4 rounded-full border border-white/40 shadow-xs"
                        style={{ backgroundColor: acc.swatch }}
                      />
                      <span>{acc.label}</span>
                    </span>
                    {active && <Check className="size-4 text-primary" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Kebijakan Privasi */}
      <div className="card-elegant space-y-4 p-6">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-container text-primary">
            <Shield className="size-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-foreground">
              {t.settings.privacySection}
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              {t.settings.privacyDesc}
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {t.settings.privacyPoints.map((pt) => (
            <div
              key={pt.title}
              className="rounded-2xl border border-border bg-background p-4"
            >
              <p className="text-xs font-bold text-foreground">{pt.title}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {pt.detail}
              </p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => {
                setResetNotice("");
                setConfirmReset(true);
              }}
              className="press inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted"
            >
              <RotateCcw className="size-3.5 text-primary" />
              <span>{t.settings.resetCacheBtn}</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-semibold text-foreground">
                {t.settings.resetConfirmText}
              </span>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="press cursor-pointer rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                {t.settings.resetConfirmAction}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="press cursor-pointer rounded-xl border border-border px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-muted"
              >
                {t.settings.resetCancelAction}
              </button>
            </div>
          )}

          {resetNotice && (
            <p className="text-xs font-semibold text-primary">{resetNotice}</p>
          )}
        </div>
      </div>
    </div>
  );
}
