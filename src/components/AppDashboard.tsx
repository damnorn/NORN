import { useEffect, useRef, useState } from "react";
import {
  Activity,
  AlarmClock,
  BellRing,
  BookOpen,
  CalendarHeart,
  Check,
  Clock,
  Compass,
  Lock,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  Moon,
  MoonStar,
  Salad,
  Settings,
  ShieldCheck,
  Sun,
  Timer,
  Volume2,
} from "lucide-react";
import { BrandLogo } from "@/src/components/BrandLogo";
import type { DevviduUser } from "@/src/components/AuthModal";
import { CurvedSidebar, type DashboardSection } from "@/src/components/CurvedSidebar";
import {
  FocusModeOverlay,
  playAdzanMelodicTone,
  type CompletedFocusSession,
  type FocusSessionState,
} from "@/src/components/FocusModeOverlay";
import { GiziAiAnalyzer } from "@/src/components/GiziAiAnalyzer";
import type { FeatureKey } from "@/src/components/InteractivePhoneMockup";
import {
  QadhaFastingPlanner,
  computeSahurAndImsak,
  getLocalDateKey,
  playSahurAlarmTone,
  type QadhaFastDay,
  type SahurAlarmConfig,
} from "@/src/components/QadhaFastingPlanner";
import { QuranReader } from "@/src/components/QuranReader";
import { SettingsPanel } from "@/src/components/SettingsPanel";
import { SportsGpsTracker } from "@/src/components/SportsGpsTracker";
import { UstadzAiChat } from "@/src/components/UstadzAiChat";
import { useGsapStagger } from "@/src/hooks/useGsapStagger";
import { useSpatialTilt } from "@/src/hooks/useMotion";
import { usePreferences } from "@/src/hooks/usePreferences";

interface AppDashboardProps {
  user: DevviduUser;
  initialSection?: FeatureKey;
  onLogout: () => void;
}

const PRAYER_CITIES: Record<string, { subuh: string; dzuhur: string; ashar: string; maghrib: string; isya: string }> = {
  "Jakarta Pusat": { subuh: "04:36", dzuhur: "11:58", ashar: "15:18", maghrib: "18:04", isya: "19:16" },
  "Bandung": { subuh: "04:33", dzuhur: "11:55", ashar: "15:15", maghrib: "18:02", isya: "19:13" },
  "Yogyakarta": { subuh: "04:22", dzuhur: "11:45", ashar: "15:05", maghrib: "17:52", isya: "19:04" },
  "Surabaya": { subuh: "04:14", dzuhur: "11:36", ashar: "14:56", maghrib: "17:43", isya: "18:55" },
  "Medan": { subuh: "05:03", dzuhur: "12:28", ashar: "15:48", maghrib: "18:32", isya: "19:44" },
  "Makassar": { subuh: "04:38", dzuhur: "12:02", ashar: "15:23", maghrib: "18:09", isya: "19:21" },
};

const ADZAN_VOICES = [
  { id: "makkah", name: "Adzan Makkah", muezzin: "Syaikh Ali Ahmad Mulla" },
  { id: "madinah", name: "Adzan Madinah", muezzin: "Syaikh Essam Bukhari" },
  { id: "alaqsa", name: "Adzan Al-Aqsa", muezzin: "Gaya Syam Klasik" },
  { id: "nusantara", name: "Adzan Nusantara", muezzin: "Irama Hijaz Lembut" },
];

const NEARBY_MOSQUES = [
  { name: "Masjid Istiqlal", distance: "1.2 km", address: "Taman Wijaya Kusuma, Jakarta Pusat", status: "Buka 24 Jam" },
  { name: "Masjid Cut Meutia", distance: "1.9 km", address: "Jl. Taman Cut Mutiah No.1, Menteng", status: "Dzuhur & Kajian Rutin" },
  { name: "Masjid Sunda Kelapa", distance: "2.6 km", address: "Jl. Taman Sunda Kelapa No.16, Menteng", status: "Area Parkir Luas" },
  { name: "Masjid Al-Bina", distance: "4.1 km", address: "Jl. Pintu Satu Senayan", status: "Kajian Harian" },
];

function getNextPrayerCountdown(
  schedule: { subuh: string; dzuhur: string; ashar: string; maghrib: string; isya: string },
  now: Date,
): { name: string; time: string; countdown: string } {
  const entries: [string, string][] = [
    ["Subuh", schedule.subuh],
    ["Dzuhur", schedule.dzuhur],
    ["Ashar", schedule.ashar],
    ["Maghrib", schedule.maghrib],
    ["Isya", schedule.isya],
  ];

  const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  for (const [name, time] of entries) {
    const [hh, mm] = time.split(":").map(Number);
    const targetSec = hh * 3600 + mm * 60;
    if (targetSec > nowSec) {
      const diff = targetSec - nowSec;
      const h = String(Math.floor(diff / 3600)).padStart(2, "0");
      const m = String(Math.floor((diff % 3600) / 60)).padStart(2, "0");
      const s = String(diff % 60).padStart(2, "0");
      return { name, time, countdown: `${h}:${m}:${s}` };
    }
  }

  // Next is tomorrow's Subuh
  const [hh, mm] = schedule.subuh.split(":").map(Number);
  const diff = 24 * 3600 - nowSec + hh * 3600 + mm * 60;
  const h = String(Math.floor(diff / 3600)).padStart(2, "0");
  const m = String(Math.floor((diff % 3600) / 60)).padStart(2, "0");
  const s = String(diff % 60).padStart(2, "0");
  return { name: "Subuh", time: schedule.subuh, countdown: `${h}:${m}:${s}` };
}

export function AppDashboard({ user, initialSection = "sholat", onLogout }: AppDashboardProps) {
  const { t, isDark, toggleQuickDark } = usePreferences();
  const [section, setSection] = useState<DashboardSection>(initialSection);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { key: DashboardSection; label: string; icon: typeof Clock }[] = [
    { key: "sholat", label: t.nav.sholat, icon: Clock },
    { key: "quran", label: t.nav.quran, icon: BookOpen },
    { key: "ustadz", label: t.nav.ustadz, icon: MessageCircle },
    { key: "gizi", label: t.nav.gizi, icon: Salad },
    { key: "kiblat", label: t.nav.kiblat, icon: MapPin },
    { key: "olahraga", label: t.nav.olahraga, icon: Activity },
    { key: "haid", label: t.nav.haid, icon: CalendarHeart },
    { key: "ibadah", label: t.nav.ibadah, icon: Timer },
    { key: "settings", label: t.nav.settings, icon: Settings },
  ];

  // 1. Sholat & Adzan state
  const [city, setCity] = useState<string>(() => localStorage.getItem("devvidu_city") || "Jakarta Pusat");
  const [voice, setVoice] = useState<string>(() => localStorage.getItem("devvidu_voice") || "makkah");
  const [autoAdzanEnabled, setAutoAdzanEnabled] = useState<boolean>(
    () => localStorage.getItem("devvidu_auto_adzan") !== "false",
  );
  const [prayed, setPrayed] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem("devvidu_prayed");
      return saved ? JSON.parse(saved) : { Subuh: true, Dzuhur: true, Ashar: false, Maghrib: false, Isya: false };
    } catch {
      return { Subuh: true, Dzuhur: true, Ashar: false, Maghrib: false, Isya: false };
    }
  });
  const [nowDate, setNowDate] = useState(() => new Date());
  const nowStr = nowDate.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  // 5. Kiblat state
  const [bearing, setBearing] = useState(295);

  // 6. Kalender Haid state
  const [selectedDay, setSelectedDay] = useState(4);
  const [qadhaCount, setQadhaCount] = useState<number>(() => Number(localStorage.getItem("devvidu_qadha") || 2));
  const [qadhaFastDays, setQadhaFastDays] = useState<QadhaFastDay[]>(() => {
    try {
      const saved = localStorage.getItem("devvidu_qadha_fasting_v1");
      return saved ? (JSON.parse(saved) as QadhaFastDay[]) : [];
    } catch {
      return [];
    }
  });
  const [sahurConfig, setSahurConfig] = useState<SahurAlarmConfig>(() => {
    try {
      const saved = localStorage.getItem("devvidu_sahur_alarm_v1");
      if (saved) {
        return JSON.parse(saved) as SahurAlarmConfig;
      }
    } catch {
      // ignore
    }
    return { enabled: true, offsetMinutes: 45, customTime: "" };
  });
  const [sahurAlarmActive, setSahurAlarmActive] = useState<{
    open: boolean;
    isTest?: boolean;
    dateLabel: string;
  } | null>(null);
  const [sahurSnoozeUntil, setSahurSnoozeUntil] = useState<number | null>(null);
  const stopSahurSoundRef = useRef<(() => void) | null>(null);

  useGsapStagger(".card-elegant, .gsap-stagger-card", ".gsap-container");

  // 7. Ibadah checklist state
  const [habits, setHabits] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem("devvidu_habits");
      return saved
        ? JSON.parse(saved)
        : { "Tilawah 1 Juz": true, "Dzikir Pagi": true, "Sholat Dhuha": false, "Sedekah Harian": true };
    } catch {
      return { "Tilawah 1 Juz": true, "Dzikir Pagi": true, "Sholat Dhuha": false, "Sedekah Harian": true };
    }
  });

  // 8. Mode Fokus state (persisted so page refresh cannot bypass lock)
  const [focusSession, setFocusSession] = useState<FocusSessionState | null>(() => {
    try {
      const raw = localStorage.getItem("devvidu_focus_lock");
      if (!raw) return null;
      const parsed = JSON.parse(raw) as FocusSessionState;
      return parsed.active ? parsed : null;
    } catch {
      return null;
    }
  });
  const [focusSetupOpen, setFocusSetupOpen] = useState(false);
  const [focusIbadah, setFocusIbadah] = useState("Sholat Khusyuk");
  const [focusMinutes, setFocusMinutes] = useState(15);
  const [focusNotice, setFocusNotice] = useState("");
  const [focusHistory, setFocusHistory] = useState<CompletedFocusSession[]>(() => {
    try {
      const raw = localStorage.getItem("devvidu_focus_history");
      return raw ? (JSON.parse(raw) as CompletedFocusSession[]) : [];
    } catch {
      return [];
    }
  });

  const panelTilt = useSpatialTilt<HTMLDivElement>(3.5);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowDate(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    localStorage.setItem("devvidu_city", city);
  }, [city]);

  useEffect(() => {
    localStorage.setItem("devvidu_voice", voice);
  }, [voice]);

  useEffect(() => {
    localStorage.setItem("devvidu_auto_adzan", String(autoAdzanEnabled));
  }, [autoAdzanEnabled]);

  useEffect(() => {
    localStorage.setItem("devvidu_prayed", JSON.stringify(prayed));
    window.dispatchEvent(new Event("devvidu-data-updated"));
  }, [prayed]);

  useEffect(() => {
    localStorage.setItem("devvidu_qadha", String(qadhaCount));
  }, [qadhaCount]);

  useEffect(() => {
    localStorage.setItem("devvidu_qadha_fasting_v1", JSON.stringify(qadhaFastDays));
  }, [qadhaFastDays]);

  useEffect(() => {
    localStorage.setItem("devvidu_sahur_alarm_v1", JSON.stringify(sahurConfig));
  }, [sahurConfig]);

  useEffect(() => {
    localStorage.setItem("devvidu_habits", JSON.stringify(habits));
    window.dispatchEvent(new Event("devvidu-data-updated"));
  }, [habits]);

  useEffect(() => {
    if (focusSession?.active) {
      localStorage.setItem("devvidu_focus_lock", JSON.stringify(focusSession));
    } else {
      localStorage.removeItem("devvidu_focus_lock");
    }
  }, [focusSession]);

  useEffect(() => {
    localStorage.setItem("devvidu_focus_history", JSON.stringify(focusHistory));
    window.dispatchEvent(new Event("devvidu-data-updated"));
  }, [focusHistory]);

  useEffect(() => {
    return () => {
      stopSahurSoundRef.current?.();
      stopSahurSoundRef.current = null;
    };
  }, []);

  const currentNav = navItems.find((n) => n.key === section) ?? navItems[0];
  const schedule = PRAYER_CITIES[city] ?? PRAYER_CITIES["Jakarta Pusat"];
  const nextPrayer = getNextPrayerCountdown(schedule, nowDate);
  const { imsakHm, sahurHm } = computeSahurAndImsak(schedule.subuh, sahurConfig);

  const fireSahurAlarm = (isTest = false) => {
    stopSahurSoundRef.current?.();
    stopSahurSoundRef.current = playSahurAlarmTone();

    const dateLabel = nowDate.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });

    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(isTest ? "Simulasi Alarm Sahur Qadha" : "Waktunya Sahur Puasa Qadha", {
          body: `Batas Imsak pukul ${imsakHm} · Subuh pukul ${schedule.subuh} (${city}).`,
        });
      } catch {
        // ignore
      }
    }

    setSahurAlarmActive({ open: true, isTest, dateLabel });
  };

  const dismissSahurAlarm = () => {
    stopSahurSoundRef.current?.();
    stopSahurSoundRef.current = null;
    setSahurAlarmActive(null);
  };

  const snoozeSahurAlarm = () => {
    dismissSahurAlarm();
    setSahurSnoozeUntil(Date.now() + 5 * 60_000);
  };

  const triggerAdzanLock = (prayerName: string) => {
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(`Waktu Sholat ${prayerName} (${city})`, {
          body: "Adzan berkumandang. Layar terkunci hingga Anda mengonfirmasi sumpah ibadah.",
        });
      } catch {
        // Ignore notification errors on restricted environments
      }
    }

    setFocusNotice("");
    setFocusSetupOpen(false);
    setFocusSession({
      active: true,
      ibadahType: `Sholat ${prayerName}`,
      targetMinutes: 15,
      startedAt: Date.now(),
      triggeredByAdzan: true,
      prayerName,
      city,
      voiceId: voice,
    });
  };

  // Automatic Adzan watcher checking exact HH:MM against selected city's prayer schedule
  useEffect(() => {
    if (!autoAdzanEnabled || focusSession?.active) return;

    const hh = String(nowDate.getHours()).padStart(2, "0");
    const mm = String(nowDate.getMinutes()).padStart(2, "0");
    const currentHm = `${hh}:${mm}`;
    const todayKey = nowDate.toISOString().slice(0, 10);

    const prayers: [string, string][] = [
      ["Subuh", schedule.subuh],
      ["Dzuhur", schedule.dzuhur],
      ["Ashar", schedule.ashar],
      ["Maghrib", schedule.maghrib],
      ["Isya", schedule.isya],
    ];

    for (const [name, time] of prayers) {
      if (time === currentHm) {
        const triggerKey = `${todayKey}:${city}:${name}`;
        if (localStorage.getItem("devvidu_last_adzan_trigger") !== triggerKey) {
          localStorage.setItem("devvidu_last_adzan_trigger", triggerKey);
          triggerAdzanLock(name);
        }
        break;
      }
    }
  }, [autoAdzanEnabled, focusSession?.active, nowDate, schedule, city, voice]);

  // Automatic Sahur Alarm watcher for scheduled Qadha fasting days + snooze check
  useEffect(() => {
    if (sahurAlarmActive?.open) return;

    if (sahurSnoozeUntil && nowDate.getTime() >= sahurSnoozeUntil) {
      setSahurSnoozeUntil(null);
      fireSahurAlarm(false);
      return;
    }

    if (!sahurConfig.enabled) return;

    const todayKey = getLocalDateKey(nowDate);
    const hasFastToday = qadhaFastDays.some(
      (d) => d.date === todayKey && d.status === "scheduled",
    );
    if (!hasFastToday) return;

    const hh = String(nowDate.getHours()).padStart(2, "0");
    const mm = String(nowDate.getMinutes()).padStart(2, "0");
    const currentHm = `${hh}:${mm}`;

    if (currentHm === sahurHm) {
      const triggerKey = `${todayKey}:${city}:${sahurHm}`;
      if (localStorage.getItem("devvidu_last_sahur_trigger") !== triggerKey) {
        localStorage.setItem("devvidu_last_sahur_trigger", triggerKey);
        fireSahurAlarm(false);
      }
    }
  }, [
    sahurConfig.enabled,
    sahurHm,
    qadhaFastDays,
    nowDate,
    city,
    sahurSnoozeUntil,
    sahurAlarmActive?.open,
  ]);

  const handleToggleAutoAdzan = () => {
    const next = !autoAdzanEnabled;
    setAutoAdzanEnabled(next);
    if (next) {
      // Unlock audio context on user gesture & request notification permission if needed
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          if (ctx.state === "suspended") void ctx.resume();
          void ctx.close().catch(() => {});
        }
      } catch {
        // ignore
      }
      if ("Notification" in window && Notification.permission === "default") {
        void Notification.requestPermission().catch(() => {});
      }
    }
  };

  const completedHabits = Object.values(habits).filter(Boolean).length;
  const totalHabits = Object.keys(habits).length;
  const habitPct = Math.round((completedHabits / totalHabits) * 100);

  const handleStartFocus = () => {
    setFocusNotice("");
    setFocusSetupOpen(false);
    setFocusSession({
      active: true,
      ibadahType: focusIbadah,
      targetMinutes: focusMinutes,
      startedAt: Date.now(),
    });
  };

  const handleUnlockSuccess = (completed: CompletedFocusSession) => {
    setFocusSession(null);
    setFocusHistory((prev) => [completed, ...prev.slice(0, 9)]);
    if (completed.prayerName) {
      setPrayed((prev) => ({ ...prev, [completed.prayerName!]: true }));
      setFocusNotice(
        `Alhamdulillah, ${completed.ibadahType} (${completed.durationMinutes} menit) dikonfirmasi dengan sumpah dan otomatis ditandai sudah sholat.`,
      );
    } else {
      setFocusNotice(
        `Alhamdulillah, sesi ${completed.ibadahType} (${completed.durationMinutes} menit) selesai dan tercatat.`,
      );
    }
  };

  return (
    <div className="relative flex min-h-screen overflow-x-clip bg-[#071A14] text-foreground">
      {/* Sweeping Atmospheric Background Waves (enhances frosted Curved Sidebar refraction) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 75% 60% at 15% 20%, rgba(28, 107, 78, 0.42), transparent 65%), radial-gradient(circle at 85% 80%, rgba(228, 185, 98, 0.14), transparent 60%), linear-gradient(155deg, #05130E 0%, #09221A 52%, #0E3125 100%)",
          }}
        />
        <svg
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full opacity-55"
        >
          <path
            d="M-80 260 C 260 120, 480 420, 920 260 C 1220 150, 1380 240, 1520 180"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="2"
          />
          <path
            d="M-60 540 C 320 680, 560 360, 980 510 C 1260 610, 1380 480, 1520 530"
            stroke="rgba(228,185,98,0.16)"
            strokeWidth="1.8"
          />
        </svg>
      </div>

      {/* Frosted Glass Curved 3D Sidebar */}
      <CurvedSidebar
        user={user}
        activeSection={section}
        onSelectSection={setSection}
        onOpenFocusMode={() => setFocusSetupOpen(true)}
        onLogout={onLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Elevated Main Workspace Panel */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col lg:p-4">
        <div className="flex flex-1 flex-col overflow-hidden bg-background shadow-2xl lg:rounded-[2rem] lg:border lg:border-white/15">
          {/* Top Workspace Header */}
          <header className="flex items-center justify-between gap-4 border-b border-border bg-white px-5 py-4 transition-colors dark:bg-[#0b1f18] sm:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Buka menu navigasi"
                className="press flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-background text-foreground hover:bg-muted lg:hidden"
              >
                <Menu className="size-4" />
              </button>
              <BrandLogo className="size-8 shrink-0 lg:hidden" />
              <div className="min-w-0">
                <p className="truncate text-xs text-muted-foreground">
                  DEVVIDU / <span className="font-semibold text-foreground">{currentNav.label}</span>
                </p>
                <h1 className="truncate font-display text-lg font-bold sm:text-xl">
                  {t.header.greeting}, {user.name}
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden font-mono text-xs font-semibold tabular-nums text-muted-foreground sm:inline">
                {nowStr}
              </span>
              <button
                type="button"
                onClick={toggleQuickDark}
                aria-label={isDark ? t.header.switchToLight : t.header.switchToDark}
                title={isDark ? t.header.switchToLight : t.header.switchToDark}
                className="press flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-background text-foreground hover:bg-muted"
              >
                {isDark ? <Sun className="size-4 text-gold" /> : <Moon className="size-4 text-primary" />}
              </button>
              <button
                type="button"
                onClick={() => setFocusSetupOpen(true)}
                className="press btn-sheen inline-flex min-h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-primary-deep px-3.5 py-2 text-xs font-bold text-gold shadow-xs hover:brightness-110"
              >
                <Lock className="size-3.5 shrink-0" />
                <span>{t.header.focusButton}</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="press inline-flex min-h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted lg:hidden"
              >
                <LogOut className="size-3.5" />
                <span>{t.nav.logoutShort}</span>
              </button>
            </div>
          </header>

        {/* Mobile Horizontal Tab Navigation */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-border bg-white px-4 py-2.5 dark:bg-[#0b1f18] lg:hidden">
          {navItems.map((item) => {
            const active = section === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSection(item.key)}
                className={`press shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Active Module Panel */}
        <main className="gsap-container flex-1 p-5 sm:p-8">
          {focusNotice && (
            <div className="mx-auto mb-5 flex max-w-4xl items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-primary-container px-4 py-3 text-xs font-semibold text-primary-container-foreground">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 shrink-0 text-primary" />
                <span>{focusNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setFocusNotice("")}
                className="cursor-pointer text-xs underline"
              >
                Tutup
              </button>
            </div>
          )}

          <div key={section} className="screen-enter mx-auto max-w-4xl space-y-6">
            {section === "sholat" && (
              <>
                <div className="layer-3d-stage">
                  <div
                    ref={panelTilt.ref}
                    onPointerMove={panelTilt.onPointerMove}
                    onPointerLeave={panelTilt.onPointerLeave}
                    className="card-elegant layer-3d-panel flex flex-wrap items-center justify-between gap-4 p-6"
                  >
                    <div className="layer-3d-mid">
                      <p className="text-xs font-semibold text-muted-foreground">
                        Wilayah Kota Indonesia · Menuju {nextPrayer.name} ({nextPrayer.time}) dalam{" "}
                        <span className="font-mono font-bold tabular-nums text-primary">
                          {nextPrayer.countdown}
                        </span>
                      </p>
                      <h2 className="mt-1 font-display text-2xl font-extrabold">{city}</h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Suara adzan aktif: {ADZAN_VOICES.find((v) => v.id === voice)?.name}
                      </p>
                    </div>
                    <div className="layer-3d-front flex flex-wrap items-center gap-3">
                      <select
                        aria-label="Pilih kota"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="cursor-pointer rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-semibold"
                      >
                        {Object.keys(PRAYER_CITIES).map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => playAdzanMelodicTone(voice)}
                        className="press btn-sheen inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary-deep"
                      >
                        <Volume2 className="size-4" />
                        <span>Putar Nada Adzan</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Auto-Adzan + Auto Screen Lock Panel */}
                <div className="card-elegant flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-container text-primary">
                      <BellRing className="size-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold text-foreground">
                        Adzan Otomatis & Blokir Layar Saat Sholat
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        Saat jam sholat masuk, adzan otomatis berputar dan layar langsung terblokir hingga Anda mengonfirmasi sumpah sudah beribadah.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleToggleAutoAdzan}
                      className={`press cursor-pointer whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                        autoAdzanEnabled
                          ? "border-primary bg-primary-container text-primary-container-foreground"
                          : "border-border bg-background text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      Otomatis: {autoAdzanEnabled ? "Aktif" : "Nonaktif"}
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerAdzanLock(nextPrayer.name)}
                      className="press btn-sheen inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-primary-deep px-3.5 py-2 text-xs font-bold text-gold shadow-xs hover:brightness-110"
                    >
                      <Lock className="size-3.5" />
                      <span>Simulasi Adzan & Kunci Layar</span>
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-5">
                  {(
                    [
                      ["Subuh", schedule.subuh],
                      ["Dzuhur", schedule.dzuhur],
                      ["Ashar", schedule.ashar],
                      ["Maghrib", schedule.maghrib],
                      ["Isya", schedule.isya],
                    ] as const
                  ).map(([name, time]) => {
                    const done = !!prayed[name];
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => setPrayed((p) => ({ ...p, [name]: !p[name] }))}
                        className={`press card-elegant flex cursor-pointer flex-col items-start justify-between p-4 text-left transition-colors ${
                          done ? "border-primary bg-primary-container/50" : "hover:border-primary/40"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="text-xs font-semibold text-muted-foreground">{name}</span>
                          <span
                            className={`flex size-5 items-center justify-center rounded-md ${
                              done ? "bg-primary text-primary-foreground" : "border border-border"
                            }`}
                          >
                            {done && <Check className="size-3.5" />}
                          </span>
                        </div>
                        <p className="mt-3 font-display text-2xl font-extrabold tabular-nums">{time}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {done ? "Sudah sholat" : "Ketuk untuk tandai"}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="card-elegant p-6">
                  <h3 className="font-display text-base font-bold">Pilihan Suara Adzan</h3>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {ADZAN_VOICES.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setVoice(v.id);
                          playAdzanMelodicTone(v.id);
                        }}
                        className={`press flex cursor-pointer items-center justify-between rounded-xl border p-3.5 text-left ${
                          voice === v.id ? "border-primary bg-primary-container/40" : "border-border hover:bg-muted/50"
                        }`}
                      >
                        <div>
                          <p className="text-sm font-bold">{v.name}</p>
                          <p className="text-xs text-muted-foreground">{v.muezzin}</p>
                        </div>
                        <Volume2 className="size-4 text-primary" />
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {section === "quran" && <QuranReader />}

            {section === "ustadz" && <UstadzAiChat />}

            {section === "gizi" && <GiziAiAnalyzer />}

            {section === "kiblat" && (
              <div className="grid gap-6 md:grid-cols-2">
                <div className="card-elegant flex flex-col items-center justify-center p-6 text-center">
                  <h2 className="font-display text-lg font-bold">Kompas Arah Kiblat</h2>
                  <p className="mt-1 text-xs text-muted-foreground">Arah Ka'bah dari Indonesia (±295° Barat Laut)</p>
                  <div className="my-6 flex size-40 items-center justify-center rounded-full border-2 border-primary/30 bg-primary-container/30">
                    <div
                      className="transition-transform duration-200"
                      style={{ transform: `rotate(${295 - bearing}deg)` }}
                    >
                      <Compass className="size-16 text-primary" />
                    </div>
                  </div>
                  <p className="font-display text-base font-bold tabular-nums text-primary">
                    {Math.abs(295 - bearing) < 5
                      ? "Tepat Menghadap Kiblat (295°)"
                      : `Putar ${Math.abs(295 - bearing)}° menuju 295°`}
                  </p>
                  <input
                    type="range"
                    min={200}
                    max={360}
                    value={bearing}
                    aria-label="Simulasi arah kompas"
                    onChange={(e) => setBearing(Number(e.target.value))}
                    className="mt-4 w-full max-w-xs cursor-pointer accent-[#14533e]"
                  />
                </div>

                <div className="card-elegant p-6">
                  <h2 className="font-display text-lg font-bold">Masjid Terdekat</h2>
                  <ul className="mt-4 divide-y divide-border">
                    {NEARBY_MOSQUES.map((m) => (
                      <li key={m.name} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold">{m.name}</p>
                          <span className="text-xs font-semibold tabular-nums text-primary">{m.distance}</span>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {m.address} · {m.status}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {section === "olahraga" && <SportsGpsTracker />}

            {section === "haid" && (
              <div className="grid gap-6 md:grid-cols-2">
                <div className="card-elegant p-6">
                  <h2 className="font-display text-lg font-bold">Kalender Siklus & Status Sholat</h2>
                  <p className="mt-1 text-xs text-muted-foreground">Pilih hari siklus untuk melihat panduan fiqih Syafi'i.</p>
                  <div className="mt-4 grid grid-cols-6 gap-2">
                    {Array.from({ length: 18 }, (_, i) => i + 1).map((day) => (
                      <button
                        key={day}
                        type="button"
                        onClick={() => setSelectedDay(day)}
                        className={`press cursor-pointer rounded-xl py-2 text-xs font-bold tabular-nums ${
                          selectedDay === day
                            ? "bg-primary text-primary-foreground"
                            : "border border-border hover:bg-muted"
                        }`}
                      >
                        H-{day}
                      </button>
                    ))}
                  </div>
                  <div className="mt-5 rounded-2xl border border-border bg-background p-4 text-sm">
                    <p className="font-bold text-primary">
                      {selectedDay <= 15 ? `Hari ke-${selectedDay}: Masa Haid` : `Hari ke-${selectedDay}: Istihadhah`}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {selectedDay <= 15
                        ? "Batas maksimal haid menurut mazhab Syafi'i adalah 15 hari. Sholat tidak wajib diqadha, sedangkan puasa Ramadhan wajib diqadha."
                        : "Melebihi 15 hari termasuk istihadhah. Wajib mandi wajib setelah batas kebiasaan/15 hari, lalu tetap melaksanakan sholat fardhu."}
                    </p>
                  </div>
                </div>

                <div className="card-elegant flex flex-col justify-between p-6">
                  <div>
                    <h2 className="font-display text-lg font-bold">Catatan Qadha Puasa</h2>
                    <p className="mt-1 text-xs text-muted-foreground">Simpan jumlah hari puasa yang perlu diganti.</p>
                    <p className="mt-6 font-display text-5xl font-extrabold tabular-nums text-primary">
                      {qadhaCount} <span className="text-base font-semibold text-muted-foreground">hari tersisa</span>
                    </p>
                  </div>
                  <div className="mt-6 space-y-2.5">
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => setQadhaCount((c) => c + 1)}
                        className="press flex-1 cursor-pointer rounded-xl border border-border py-2.5 text-sm font-bold hover:bg-muted"
                      >
                        + Tambah Hari
                      </button>
                      <button
                        type="button"
                        onClick={() => setQadhaCount((c) => Math.max(0, c - 1))}
                        className="press flex-1 cursor-pointer rounded-xl bg-primary py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary-deep"
                      >
                        Selesai 1 Hari
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSection("ibadah")}
                      className="press w-full cursor-pointer rounded-xl border border-primary/30 bg-primary-container/40 py-2.5 text-xs font-bold text-primary hover:bg-primary-container"
                    >
                      Atur Jadwal Puasa & Alarm Sahur Otomatis →
                    </button>
                  </div>
                </div>
              </div>
            )}

            {section === "ibadah" && (
              <div className="space-y-6">
                {/* 3D Layered Mode Fokus Quick Launcher */}
                <div className="layer-3d-stage">
                  <div
                    ref={panelTilt.ref}
                    onPointerMove={panelTilt.onPointerMove}
                    onPointerLeave={panelTilt.onPointerLeave}
                    className="layer-3d-panel bg-hero flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6 shadow-xl"
                  >
                    <div className="layer-3d-mid max-w-lg">
                      <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                        Mode Fokus Terkunci
                      </p>
                      <h2 className="mt-1 font-display text-xl font-extrabold">
                        Kunci Gadget Selama Ibadah
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-hero-foreground/85">
                        Saat aktif, layar penuh terkunci dan Anda hanya bisa keluar setelah mengonfirmasi sumpah bahwa ibadah sudah selesai.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFocusSetupOpen(true)}
                      className="layer-3d-front press btn-sheen inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-sm font-bold text-primary-deep shadow-lg"
                    >
                      <Lock className="size-4" />
                      <span>Mulai Mode Fokus</span>
                    </button>
                  </div>
                </div>

                <QadhaFastingPlanner
                  qadhaCount={qadhaCount}
                  setQadhaCount={setQadhaCount}
                  fastDays={qadhaFastDays}
                  setFastDays={setQadhaFastDays}
                  sahurConfig={sahurConfig}
                  setSahurConfig={setSahurConfig}
                  subuhTime={schedule.subuh}
                  city={city}
                  nowDate={nowDate}
                  onTriggerTestAlarm={() => fireSahurAlarm(true)}
                />

                <div className="card-elegant space-y-6 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-xl font-bold">Agenda Ibadah Harian</h2>
                      <p className="text-sm text-muted-foreground">
                        {completedHabits} dari {totalHabits} target hari ini tercapai ({habitPct}%).
                      </p>
                    </div>
                    <span className="font-display text-3xl font-extrabold tabular-nums text-primary">
                      {habitPct}%
                    </span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {Object.entries(habits).map(([title, done]) => (
                      <button
                        key={title}
                        type="button"
                        onClick={() => setHabits((prev) => ({ ...prev, [title]: !prev[title] }))}
                        className={`press flex cursor-pointer items-center justify-between rounded-2xl border p-4 text-left ${
                          done ? "border-primary bg-primary-container/40" : "border-border hover:bg-muted/40"
                        }`}
                      >
                        <span className="text-sm font-semibold">{title}</span>
                        <span
                          className={`flex size-6 items-center justify-center rounded-lg ${
                            done ? "bg-primary text-primary-foreground" : "border border-border"
                          }`}
                        >
                          {done && <Check className="size-4" />}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {focusHistory.length > 0 && (
                  <div className="card-elegant p-6">
                    <h3 className="font-display text-base font-bold">Riwayat Mode Fokus Terkonfirmasi</h3>
                    <ul className="mt-3 divide-y divide-border">
                      {focusHistory.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0"
                        >
                          <span className="font-semibold">{item.ibadahType}</span>
                          <span className="text-xs tabular-nums text-muted-foreground">
                            {item.durationMinutes} menit · Tersumpah selesai
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
            {section === "settings" && <SettingsPanel user={user} />}
          </div>
        </main>
        </div>
      </div>

      {/* Mode Fokus Setup Modal */}
      {focusSetupOpen && !focusSession?.active && (
        <div
          className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-primary-deep/75 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="focus-setup-title"
          onClick={() => setFocusSetupOpen(false)}
        >
          <div
            className="modal-panel layer-3d-panel w-full max-w-md rounded-3xl border border-border bg-white p-6 text-foreground shadow-2xl dark:bg-[#0d221b] sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-deep text-gold">
                <Lock className="size-5" />
              </div>
              <div>
                <h2 id="focus-setup-title" className="font-display text-lg font-bold">
                  Aktifkan Mode Fokus Ibadah
                </h2>
                <p className="text-xs text-muted-foreground">
                  Navigasi terkunci penuh hingga Anda mengonfirmasi sumpah ibadah.
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <p className="text-xs font-semibold text-foreground">Pilih Ibadah</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {["Sholat Khusyuk", "Tilawah Al-Qur'an", "Dzikir & Doa", "Kajian / Tadabbur"].map(
                    (type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setFocusIbadah(type)}
                        className={`press cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold ${
                          focusIbadah === type
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border hover:bg-muted"
                        }`}
                      >
                        {type}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-foreground">Target Durasi</p>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {[10, 15, 25, 45].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setFocusMinutes(mins)}
                      className={`press cursor-pointer rounded-xl border py-2 text-xs font-bold tabular-nums ${
                        focusMinutes === mins
                          ? "border-primary bg-primary-container text-primary"
                          : "border-border hover:bg-muted"
                      }`}
                    >
                      {mins} mnt
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setFocusSetupOpen(false)}
                className="press flex-1 cursor-pointer rounded-xl border border-border py-2.5 text-xs font-semibold hover:bg-muted"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleStartFocus}
                className="press btn-sheen flex-1 cursor-pointer rounded-xl bg-primary-deep py-2.5 text-xs font-bold text-gold hover:brightness-110"
              >
                Kunci & Mulai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sahur Wake-Up Alarm Modal */}
      {sahurAlarmActive?.open && (
        <div
          className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-primary-deep/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sahur-alarm-title"
        >
          <div className="modal-panel layer-3d-panel w-full max-w-md space-y-5 rounded-3xl border border-gold/45 bg-white p-6 text-foreground shadow-2xl dark:bg-[#0d221b] sm:p-7">
            <div className="flex items-center gap-3">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-gold shadow-md">
                <AlarmClock className="size-6" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-primary">
                  {sahurAlarmActive.isTest ? "Simulasi Alarm Sahur" : "Alarm Sahur Aktif"}
                </p>
                <h2 id="sahur-alarm-title" className="font-display text-xl font-extrabold">
                  Waktunya Sahur Puasa Qadha
                </h2>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-background p-4 text-xs">
              <p className="font-semibold text-foreground">{sahurAlarmActive.dateLabel} · {city}</p>
              <p className="mt-1 font-mono text-sm font-bold tabular-nums text-primary">
                Imsak {imsakHm} · Subuh {schedule.subuh}
              </p>
            </div>

            <div className="rounded-2xl border border-primary/20 bg-primary-container/25 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold text-primary">
                <MoonStar className="size-3.5" />
                <span>Niat Puasa Qadha Ramadhan</span>
              </p>
              <p dir="rtl" lang="ar" className="mt-2 text-right font-arabic text-xl leading-[2.1] text-foreground">
                نَوَيْتُ صَوْمَ غَدٍ عَنْ قَضَاءِ فَرْضِ شَهْرِ رَمَضَانَ لِلّٰهِ تَعَالَى
              </p>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Aku berniat berpuasa esok hari untuk mengqadha fardhu bulan Ramadhan karena Allah Ta&apos;ala.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={snoozeSahurAlarm}
                className="press flex-1 cursor-pointer rounded-xl border border-border py-2.5 text-xs font-bold hover:bg-muted"
              >
                Tunda 5 Menit
              </button>
              <button
                type="button"
                onClick={dismissSahurAlarm}
                className="press btn-sheen flex-1 cursor-pointer rounded-xl bg-primary py-2.5 text-xs font-bold text-primary-foreground hover:bg-primary-deep"
              >
                Matikan Alarm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Locked Fullscreen Focus Mode Overlay */}
      {focusSession?.active && (
        <FocusModeOverlay session={focusSession} onUnlockSuccess={handleUnlockSuccess} />
      )}
    </div>
  );
}
