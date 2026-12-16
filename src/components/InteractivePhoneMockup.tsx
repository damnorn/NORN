import { useState } from "react";
import {
  Activity,
  BookOpen,
  CalendarHeart,
  Check,
  Clock,
  Compass,
  MessageCircle,
  Salad,
  Timer,
  Volume2,
} from "lucide-react";
import { BrandLogo } from "@/src/components/BrandLogo";
import { useTilt } from "@/src/hooks/useMotion";

export type FeatureKey =
  | "sholat"
  | "quran"
  | "ustadz"
  | "gizi"
  | "kiblat"
  | "olahraga"
  | "haid"
  | "ibadah";

interface InteractivePhoneMockupProps {
  activeFeature: FeatureKey;
  onSelectFeature: (key: FeatureKey) => void;
}

const CITY_TIMES: Record<string, { next: string; time: string; countdown: string; schedule: [string, string][] }> = {
  Jakarta: {
    next: "Ashar",
    time: "15:18",
    countdown: "01:24:12",
    schedule: [
      ["Subuh", "04:36"],
      ["Dzuhur", "11:58"],
      ["Ashar", "15:18"],
      ["Maghrib", "18:04"],
      ["Isya", "19:16"],
    ],
  },
  Bandung: {
    next: "Ashar",
    time: "15:15",
    countdown: "01:21:08",
    schedule: [
      ["Subuh", "04:33"],
      ["Dzuhur", "11:55"],
      ["Ashar", "15:15"],
      ["Maghrib", "18:02"],
      ["Isya", "19:13"],
    ],
  },
  Yogyakarta: {
    next: "Ashar",
    time: "15:05",
    countdown: "01:11:40",
    schedule: [
      ["Subuh", "04:22"],
      ["Dzuhur", "11:45"],
      ["Ashar", "15:05"],
      ["Maghrib", "17:52"],
      ["Isya", "19:04"],
    ],
  },
  Surabaya: {
    next: "Ashar",
    time: "14:56",
    countdown: "01:02:19",
    schedule: [
      ["Subuh", "04:14"],
      ["Dzuhur", "11:36"],
      ["Ashar", "14:56"],
      ["Maghrib", "17:43"],
      ["Isya", "18:55"],
    ],
  },
};

const TAJWID_SEGMENTS = [
  { text: "قُلْ هُوَ اللّٰهُ", rule: "Lafzhul Jalalah Tafkhim — dibaca tebal karena didahului harakat dhammah.", color: "text-emerald-200" },
  { text: " أَحَدٌۚ", rule: "Qalqalah Kubra — pantulan jelas saat waqaf di akhir ayat.", color: "text-amber-300 underline decoration-amber-400/60 underline-offset-4" },
  { text: " اَللّٰهُ الصَّمَدُۚ", rule: "Alif Lam Syamsiyah — huruf lam melebur ke huruf shad.", color: "text-sky-300 underline decoration-sky-400/60 underline-offset-4" },
];

const USTADZ_QA = [
  {
    q: "Bolehkah menjama' sholat saat perjalanan jauh?",
    a: "Boleh bagi musafir dengan jarak minimal ±82 km. Sholat Dzuhur & Ashar, serta Maghrib & Isya dapat digabung (taqdim atau ta'khir) disertai qashar untuk sholat 4 rakaat (QS. An-Nisa: 101).",
  },
  {
    q: "Kapan waktu terbaik membaca dzikir pagi?",
    a: "Sejak terbit fajar (setelah Subuh) hingga matahari meninggi menjelang waktu Dhuha. Bila terlewat karena uzur, boleh dibaca setelahnya.",
  },
];

const TABS: { key: FeatureKey; label: string; icon: typeof Clock }[] = [
  { key: "sholat", label: "Sholat", icon: Clock },
  { key: "quran", label: "Qur'an", icon: BookOpen },
  { key: "ustadz", label: "Ustadz", icon: MessageCircle },
  { key: "gizi", label: "Gizi", icon: Salad },
  { key: "kiblat", label: "Kiblat", icon: Compass },
  { key: "olahraga", label: "Lari", icon: Activity },
  { key: "haid", label: "Siklus", icon: CalendarHeart },
  { key: "ibadah", label: "Target", icon: Timer },
];

function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.14;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.08, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.5);
    });
  } catch {
    // Ignore audio context restrictions if blocked
  }
}

export function InteractivePhoneMockup({
  activeFeature,
  onSelectFeature,
}: InteractivePhoneMockupProps) {
  const tilt = useTilt<HTMLDivElement>(6);

  const [city, setCity] = useState<string>("Jakarta");
  const [chimePlayed, setChimePlayed] = useState(false);
  const [tajwidIndex, setTajwidIndex] = useState(1);
  const [qaIndex, setQaIndex] = useState(0);
  const [mealIndex, setMealIndex] = useState(0);
  const [heading, setHeading] = useState(295);
  const [sportMode, setSportMode] = useState<"Lari" | "Jalan" | "Sepeda">("Lari");
  const [cycleDay, setCycleDay] = useState(4);
  const [tasks, setTasks] = useState<Record<string, boolean>>({
    Subuh: true,
    Tilawah: true,
    Dzikir: false,
    Sedekah: true,
  });

  const cityData = CITY_TIMES[city] ?? CITY_TIMES.Jakarta;
  const completedCount = Object.values(tasks).filter(Boolean).length;
  const totalTasks = Object.keys(tasks).length;
  const progressRatio = completedCount / totalTasks;

  const handleChime = () => {
    playSoftChime();
    setChimePlayed(true);
    window.setTimeout(() => setChimePlayed(false), 1800);
  };

  return (
    <div className="tilt mx-auto w-full max-w-[300px]">
      <div
        ref={tilt.ref}
        onPointerMove={tilt.onPointerMove}
        onPointerLeave={tilt.onPointerLeave}
        className="animate-float tilt-inner rounded-[2.4rem] border-4 border-hero-foreground/25 bg-primary-deep p-3 shadow-2xl"
      >
        <div className="flex h-[430px] flex-col overflow-hidden rounded-[1.8rem] bg-[#0B2E24] text-hero-foreground">
          {/* Phone status bar */}
          <div className="flex items-center justify-between border-b border-hero-foreground/10 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <BrandLogo className="size-5 rounded-md" />
              <span className="font-display text-xs font-bold tracking-wide">DEVVIDU</span>
            </div>
            <span className="text-[11px] font-medium tabular-nums text-gold">
              {cityData.time} WIB
            </span>
          </div>

          {/* Interactive Screen Content */}
          <div key={activeFeature} className="screen-enter flex-1 overflow-y-auto p-3.5">
            {activeFeature === "sholat" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="city-select" className="text-[11px] text-hero-foreground/75">
                    Kota
                  </label>
                  <select
                    id="city-select"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="cursor-pointer rounded-lg border border-hero-foreground/15 bg-primary-deep px-2 py-1 text-xs font-semibold text-hero-foreground focus-visible:outline-2 focus-visible:outline-gold"
                  >
                    {Object.keys(CITY_TIMES).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="rounded-2xl bg-hero-foreground/10 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-hero-foreground/80">Menuju {cityData.next}</span>
                    <button
                      type="button"
                      onClick={handleChime}
                      className="press inline-flex cursor-pointer items-center gap-1 rounded-lg bg-gold/20 px-2 py-1 text-[11px] font-semibold text-gold hover:bg-gold/30"
                    >
                      <Volume2 className="size-3.5" />
                      <span>{chimePlayed ? "Berbunyi" : "Tes Adzan"}</span>
                    </button>
                  </div>
                  <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-gold">
                    {cityData.countdown}
                  </p>
                </div>

                <ul className="space-y-1.5 text-xs">
                  {cityData.schedule.map(([name, time]) => (
                    <li
                      key={name}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 ${
                        name === cityData.next
                          ? "bg-gold/15 font-bold text-gold"
                          : "bg-hero-foreground/5 text-hero-foreground/90"
                      }`}
                    >
                      <span>{name}</span>
                      <span className="tabular-nums">{time}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {activeFeature === "quran" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-hero-foreground/80">
                  <span className="font-semibold">QS. Al-Ikhlas · Ayat 1–2</span>
                  <span>Tajwid Aktif</span>
                </div>
                <div className="rounded-2xl bg-hero-foreground/10 p-3.5 text-right leading-loose">
                  <p className="text-lg font-bold tracking-normal">
                    {TAJWID_SEGMENTS.map((seg, idx) => (
                      <button
                        key={seg.text}
                        type="button"
                        onClick={() => setTajwidIndex(idx)}
                        className={`cursor-pointer rounded px-0.5 transition-colors hover:bg-hero-foreground/10 ${seg.color} ${
                          tajwidIndex === idx ? "bg-hero-foreground/15" : ""
                        }`}
                      >
                        {seg.text}
                      </button>
                    ))}
                  </p>
                </div>
                <div className="rounded-xl border border-gold/25 bg-primary-deep/80 p-3 text-xs leading-relaxed text-hero-foreground/90">
                  <p className="font-semibold text-gold">Hukum Tajwid Terpilih</p>
                  <p className="mt-1">{TAJWID_SEGMENTS[tajwidIndex].rule}</p>
                </div>
              </div>
            )}

            {activeFeature === "ustadz" && (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-hero-foreground/80">Pilih Pertanyaan Fiqih</p>
                <div className="space-y-1.5">
                  {USTADZ_QA.map((item, idx) => (
                    <button
                      key={item.q}
                      type="button"
                      onClick={() => setQaIndex(idx)}
                      className={`press w-full cursor-pointer rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                        qaIndex === idx
                          ? "bg-gold text-primary-deep font-bold"
                          : "bg-hero-foreground/10 text-hero-foreground/85 hover:bg-hero-foreground/15"
                      }`}
                    >
                      {item.q}
                    </button>
                  ))}
                </div>
                <div className="rounded-2xl bg-hero-foreground/10 p-3 text-xs leading-relaxed text-hero-foreground/90">
                  <p className="font-semibold text-gold">Ringkasan Jawaban</p>
                  <p className="mt-1">{USTADZ_QA[qaIndex].a}</p>
                </div>
              </div>
            )}

            {activeFeature === "gizi" && (
              <div className="space-y-3">
                <div className="flex gap-1.5">
                  {["Nasi Kebuli", "Kurma & Susu"].map((label, idx) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setMealIndex(idx)}
                      className={`press flex-1 cursor-pointer rounded-xl py-2 text-xs font-semibold transition-colors ${
                        mealIndex === idx
                          ? "bg-gold text-primary-deep"
                          : "bg-hero-foreground/10 text-hero-foreground/85"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="rounded-2xl bg-hero-foreground/10 p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-hero-foreground">
                      {mealIndex === 0 ? "Nasi Kebuli Ayam" : "Kurma Ajwa & Susu"}
                    </span>
                    <span className="font-semibold text-emerald-300">Halal Toyyib</span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center tabular-nums">
                    <div className="rounded-xl bg-primary-deep/60 p-2">
                      <p className="text-sm font-bold text-gold">{mealIndex === 0 ? "540" : "245"}</p>
                      <p className="text-[10px] text-hero-foreground/75">kkal</p>
                    </div>
                    <div className="rounded-xl bg-primary-deep/60 p-2">
                      <p className="text-sm font-bold text-hero-foreground">{mealIndex === 0 ? "28g" : "9g"}</p>
                      <p className="text-[10px] text-hero-foreground/75">Protein</p>
                    </div>
                    <div className="rounded-xl bg-primary-deep/60 p-2">
                      <p className="text-sm font-bold text-hero-foreground">{mealIndex === 0 ? "62g" : "38g"}</p>
                      <p className="text-[10px] text-hero-foreground/75">Karbo</p>
                    </div>
                  </div>
                  <p className="mt-3 text-[11px] leading-relaxed text-hero-foreground/80">
                    {mealIndex === 0
                      ? "Nasihat Thibb Nabawi: makan secukupnya dan seimbangkan rempah dengan sayuran segar."
                      : "Sunnah berbuka dengan kurma ganjil untuk pemulihan energi cepat yang lembut di lambung."}
                  </p>
                </div>
              </div>
            )}

            {activeFeature === "kiblat" && (
              <div className="space-y-3 text-center">
                <p className="text-xs text-hero-foreground/80">Putar kompas untuk uji arah kiblat</p>
                <div className="mx-auto flex size-32 items-center justify-center rounded-full border-2 border-gold/40 bg-primary-deep/70">
                  <div
                    className="transition-transform duration-200 ease-out"
                    style={{ transform: `rotate(${295 - heading}deg)` }}
                  >
                    <Compass className="size-14 text-gold" />
                  </div>
                </div>
                <p className="font-display text-sm font-bold tabular-nums text-gold">
                  {Math.abs(295 - heading) < 6 ? "Tepat Menghadap Kiblat (295°)" : `Selisih ${Math.abs(295 - heading)}° dari Kiblat`}
                </p>
                <input
                  type="range"
                  min={220}
                  max={360}
                  value={heading}
                  aria-label="Sudut arah kompas"
                  onChange={(e) => setHeading(Number(e.target.value))}
                  className="w-full cursor-pointer accent-[#e4b962]"
                />
              </div>
            )}

            {activeFeature === "olahraga" && (
              <div className="space-y-3">
                <div className="flex gap-1.5">
                  {(["Lari", "Jalan", "Sepeda"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setSportMode(mode)}
                      className={`press flex-1 cursor-pointer rounded-xl py-1.5 text-xs font-semibold ${
                        sportMode === mode
                          ? "bg-gold text-primary-deep"
                          : "bg-hero-foreground/10 text-hero-foreground/85"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
                <div className="rounded-2xl bg-hero-foreground/10 p-3.5">
                  <p className="text-xs text-hero-foreground/75">Rekaman Rute {sportMode}</p>
                  <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-gold">
                    {sportMode === "Lari" ? "5.42 km" : sportMode === "Jalan" ? "3.15 km" : "14.8 km"}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs tabular-nums">
                    <div className="rounded-xl bg-primary-deep/60 p-2.5">
                      <p className="text-hero-foreground/70">Pace</p>
                      <p className="font-bold">
                        {sportMode === "Lari" ? "5:45 /km" : sportMode === "Jalan" ? "9:50 /km" : "24.2 km/j"}
                      </p>
                    </div>
                    <div className="rounded-xl bg-primary-deep/60 p-2.5">
                      <p className="text-hero-foreground/70">Kalori</p>
                      <p className="font-bold">
                        {sportMode === "Lari" ? "364 kkal" : sportMode === "Jalan" ? "165 kkal" : "410 kkal"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeFeature === "haid" && (
              <div className="space-y-3">
                <p className="text-xs text-hero-foreground/80">Pilih Hari Siklus (Fiqih Syafi'i)</p>
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 3, 6, 8, 16].map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setCycleDay(day)}
                      className={`press cursor-pointer rounded-lg py-2 text-xs font-bold tabular-nums ${
                        cycleDay === day
                          ? "bg-gold text-primary-deep"
                          : "bg-hero-foreground/10 text-hero-foreground/85"
                      }`}
                    >
                      H-{day}
                    </button>
                  ))}
                </div>
                <div className="rounded-2xl bg-hero-foreground/10 p-3.5 text-xs leading-relaxed">
                  <p className="font-bold text-gold">
                    {cycleDay <= 15 ? "Masa Haid Normal (1–15 Hari)" : "Istihadhah (> 15 Hari)"}
                  </p>
                  <p className="mt-1.5 text-hero-foreground/85">
                    {cycleDay <= 15
                      ? "Sholat dan puasa tidak dilakukan; puasa Ramadhan wajib diqadha pada hari suci."
                      : "Wajib mandi atau bersuci setiap masuk waktu sholat dan tetap melaksanakan sholat fardhu."}
                  </p>
                </div>
              </div>
            )}

            {activeFeature === "ibadah" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-2xl bg-hero-foreground/10 p-3">
                  <div>
                    <p className="text-xs text-hero-foreground/75">Target Harian</p>
                    <p className="font-display text-lg font-extrabold tabular-nums text-gold">
                      {completedCount} / {totalTasks} Selesai
                    </p>
                  </div>
                  <svg viewBox="0 0 44 44" className="size-11 -rotate-90" aria-hidden="true">
                    <circle
                      cx="22"
                      cy="22"
                      r="17"
                      fill="none"
                      stroke="rgba(255,255,255,0.15)"
                      strokeWidth="4"
                    />
                    <circle
                      cx="22"
                      cy="22"
                      r="17"
                      fill="none"
                      stroke="#E4B962"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={106.8}
                      strokeDashoffset={106.8 * (1 - progressRatio)}
                      className="transition-[stroke-dashoffset] duration-300 ease-out"
                    />
                  </svg>
                </div>

                <div className="space-y-1.5">
                  {Object.entries(tasks).map(([name, done]) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setTasks((prev) => ({ ...prev, [name]: !prev[name] }))}
                      className="press flex w-full cursor-pointer items-center justify-between rounded-xl bg-hero-foreground/10 px-3 py-2 text-xs hover:bg-hero-foreground/15"
                    >
                      <span className={done ? "font-semibold text-hero-foreground" : "text-hero-foreground/75"}>
                        {name}
                      </span>
                      <span
                        className={`flex size-5 items-center justify-center rounded-md transition-colors ${
                          done ? "bg-gold text-primary-deep" : "border border-hero-foreground/30"
                        }`}
                      >
                        {done && <Check className="size-3.5 stroke-[2.5]" />}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Mini Bottom Navigation Tabs inside Phone */}
          <div className="grid grid-cols-4 gap-1 border-t border-hero-foreground/10 bg-primary-deep/90 p-1.5">
            {TABS.slice(0, 4).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeFeature === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => onSelectFeature(tab.key)}
                  className={`press flex cursor-pointer flex-col items-center gap-0.5 rounded-lg py-1 text-[10px] font-medium transition-colors ${
                    isActive
                      ? "bg-hero-foreground/15 text-gold"
                      : "text-hero-foreground/65 hover:text-hero-foreground"
                  }`}
                >
                  <Icon className="size-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
