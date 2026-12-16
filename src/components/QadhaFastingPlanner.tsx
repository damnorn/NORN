import { useState, type Dispatch, type SetStateAction } from "react";
import {
  AlarmClock,
  BellOff,
  BellRing,
  CalendarPlus,
  Check,
  MoonStar,
  Plus,
  Trash2,
  Volume2,
} from "lucide-react";

export interface QadhaFastDay {
  id: string;
  date: string; // YYYY-MM-DD local date
  status: "scheduled" | "completed";
}

export interface SahurAlarmConfig {
  enabled: boolean;
  offsetMinutes: number; // 30, 45, 60, 90 before Subuh
  customTime: string; // optional HH:MM override, "" means auto-offset from Subuh
}

export function getLocalDateKey(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function subtractMinutesFromHm(hm: string, minsToSubtract: number): string {
  const [hh, mm] = hm.split(":").map(Number);
  const total = ((hh * 60 + mm - minsToSubtract) % 1440 + 1440) % 1440;
  const outH = String(Math.floor(total / 60)).padStart(2, "0");
  const outM = String(total % 60).padStart(2, "0");
  return `${outH}:${outM}`;
}

export function computeSahurAndImsak(
  subuhHm: string,
  config: SahurAlarmConfig,
): { imsakHm: string; sahurHm: string } {
  const imsakHm = subtractMinutesFromHm(subuhHm, 10);
  const sahurHm =
    config.customTime && /^\d{2}:\d{2}$/.test(config.customTime)
      ? config.customTime
      : subtractMinutesFromHm(subuhHm, config.offsetMinutes || 45);
  return { imsakHm, sahurHm };
}

export function playSahurAlarmTone(): () => void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return () => {};

    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    let stopped = false;
    const chimeNotes = [523.25, 659.25, 783.99, 659.25, 880.0, 783.99];
    let loopTimer: number | null = null;

    const playSequence = () => {
      if (stopped || ctx.state === "closed") return;
      const now = ctx.currentTime;
      chimeNotes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.24);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.24);
        gain.gain.exponentialRampToValueAtTime(0.16, now + idx * 0.24 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.24 + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.24);
        osc.stop(now + idx * 0.24 + 0.58);
      });
    };

    playSequence();
    loopTimer = window.setInterval(playSequence, 3200);

    return () => {
      stopped = true;
      if (loopTimer !== null) {
        window.clearInterval(loopTimer);
      }
      if (ctx.state !== "closed") {
        void ctx.close().catch(() => {});
      }
    };
  } catch {
    return () => {};
  }
}

function formatDateIndonesian(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getNextSahurCountdown(
  nextScheduledDate: string | null,
  sahurHm: string,
  now: Date,
): string | null {
  if (!nextScheduledDate) return null;
  const [y, m, d] = nextScheduledDate.split("-").map(Number);
  const [hh, mm] = sahurHm.split(":").map(Number);
  const target = new Date(y, (m || 1) - 1, d || 1, hh || 3, mm || 45, 0, 0);
  const diffSec = Math.floor((target.getTime() - now.getTime()) / 1000);
  if (diffSec <= 0) return null;

  const days = Math.floor(diffSec / 86400);
  const hrs = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  const hms = `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  return days > 0 ? `${days}h ${hms}` : hms;
}

interface QadhaFastingPlannerProps {
  qadhaCount: number;
  setQadhaCount: Dispatch<SetStateAction<number>>;
  fastDays: QadhaFastDay[];
  setFastDays: Dispatch<SetStateAction<QadhaFastDay[]>>;
  sahurConfig: SahurAlarmConfig;
  setSahurConfig: Dispatch<SetStateAction<SahurAlarmConfig>>;
  subuhTime: string;
  city: string;
  nowDate: Date;
  onTriggerTestAlarm: () => void;
}

export function QadhaFastingPlanner({
  qadhaCount,
  setQadhaCount,
  fastDays,
  setFastDays,
  sahurConfig,
  setSahurConfig,
  subuhTime,
  city,
  nowDate,
  onTriggerTestAlarm,
}: QadhaFastingPlannerProps) {
  const todayKey = getLocalDateKey(nowDate);
  const tomorrow = new Date(nowDate);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const [pickedDate, setPickedDate] = useState<string>(() => getLocalDateKey(tomorrow));
  const [scheduleNotice, setScheduleNotice] = useState("");

  const { imsakHm, sahurHm } = computeSahurAndImsak(subuhTime, sahurConfig);

  const armAlarmAndPermissions = () => {
    setSahurConfig((prev) => ({ ...prev, enabled: true }));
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
  };

  const addDates = (dateKeys: string[]) => {
    armAlarmAndPermissions();
    let addedCount = 0;

    setFastDays((prev) => {
      const existing = new Set(prev.map((d) => d.date));
      const nextEntries: QadhaFastDay[] = [];
      for (const dk of dateKeys) {
        if (!existing.has(dk)) {
          existing.add(dk);
          addedCount += 1;
          nextEntries.push({
            id: `qf-${dk}`,
            date: dk,
            status: "scheduled",
          });
        }
      }
      return [...prev, ...nextEntries].sort((a, b) => a.date.localeCompare(b.date));
    });

    if (addedCount > 0) {
      setScheduleNotice(
        `${addedCount} hari jadwal qadha ditambahkan · Alarm sahur otomatis aktif pukul ${sahurHm}.`,
      );
    } else {
      setScheduleNotice(`Tanggal tersebut sudah ada di jadwal · Alarm sahur aktif pukul ${sahurHm}.`);
    }
  };

  const handleAddSingleDate = () => {
    if (!pickedDate) return;
    addDates([pickedDate]);
  };

  const handleAddConsecutiveDays = (count: number) => {
    const start = new Date(nowDate);
    // Start tomorrow unless before Subuh today
    const [subH, subM] = subuhTime.split(":").map(Number);
    const nowMins = nowDate.getHours() * 60 + nowDate.getMinutes();
    if (nowMins >= (subH || 4) * 60 + (subM || 30)) {
      start.setDate(start.getDate() + 1);
    }
    const keys: string[] = [];
    for (let i = 0; i < count; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      keys.push(getLocalDateKey(d));
    }
    addDates(keys);
  };

  const handleAddSeninKamis = () => {
    const keys: string[] = [];
    const cursor = new Date(nowDate);
    cursor.setDate(cursor.getDate() + 1);
    while (keys.length < 2) {
      const day = cursor.getDay(); // 1 = Senin, 4 = Kamis
      if (day === 1 || day === 4) {
        keys.push(getLocalDateKey(cursor));
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    addDates(keys);
  };

  const handleCompleteDay = (id: string) => {
    let changed = false;
    setFastDays((prev) =>
      prev.map((item) => {
        if (item.id === id && item.status !== "completed") {
          changed = true;
          return { ...item, status: "completed" };
        }
        return item;
      }),
    );
    if (changed) {
      setQadhaCount((c) => Math.max(0, c - 1));
    }
  };

  const handleRemoveDay = (id: string) => {
    setFastDays((prev) => prev.filter((item) => item.id !== id));
  };

  const scheduledDays = fastDays
    .filter((d) => d.status === "scheduled")
    .sort((a, b) => a.date.localeCompare(b.date));
  const completedDays = fastDays
    .filter((d) => d.status === "completed")
    .sort((a, b) => b.date.localeCompare(a.date));

  const nextUpcoming = scheduledDays.find((d) => d.date >= todayKey)?.date ?? null;
  const countdown = getNextSahurCountdown(nextUpcoming, sahurHm, nowDate);

  return (
    <div className="card-elegant space-y-6 p-6">
      {/* Header + Qadha Counter */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-container text-primary">
              <MoonStar className="size-4.5" />
            </span>
            <h2 className="font-display text-lg font-extrabold text-foreground sm:text-xl">
              Jadwal Qadha Puasa & Alarm Sahur Otomatis
            </h2>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Tentukan beberapa hari puasa qadha Anda. Ketika jadwal disetel, alarm sahur otomatis aktif menyesuaikan waktu Subuh di {city}.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-border bg-background px-4 py-2.5">
          <div className="text-right">
            <p className="text-[11px] font-medium text-muted-foreground">Hutang Qadha</p>
            <p className="font-display text-xl font-extrabold tabular-nums text-primary">
              {qadhaCount} hari
            </p>
          </div>
          <div className="flex flex-col gap-1 pl-2">
            <button
              type="button"
              onClick={() => setQadhaCount((c) => c + 1)}
              aria-label="Tambah 1 hari qadha"
              className="press flex size-6 cursor-pointer items-center justify-center rounded-md border border-border text-xs font-bold hover:bg-muted"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => setQadhaCount((c) => Math.max(0, c - 1))}
              aria-label="Kurangi 1 hari qadha"
              className="press flex size-6 cursor-pointer items-center justify-center rounded-md border border-border text-xs font-bold hover:bg-muted"
            >
              -
            </button>
          </div>
        </div>
      </div>

      {/* Automatic Sahur Alarm Control Card */}
      <div className="rounded-2xl border border-primary/25 bg-primary-container/35 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <AlarmClock className="size-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-foreground">
                Alarm Sahur Otomatis ·{" "}
                <span className="font-mono tabular-nums text-primary">{sahurHm}</span>
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                Imsak {imsakHm} · Subuh {subuhTime} ({city})
                {countdown && sahurConfig.enabled ? ` · Sahur berikutnya dalam ${countdown}` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!sahurConfig.enabled) {
                  armAlarmAndPermissions();
                } else {
                  setSahurConfig((prev) => ({ ...prev, enabled: false }));
                }
              }}
              className={`press inline-flex min-h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold ${
                sahurConfig.enabled
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-white text-muted-foreground dark:bg-[#0d221b]"
              }`}
            >
              {sahurConfig.enabled ? (
                <>
                  <BellRing className="size-3.5" />
                  <span>Alarm Aktif</span>
                </>
              ) : (
                <>
                  <BellOff className="size-3.5" />
                  <span>Alarm Dijeda</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onTriggerTestAlarm}
              className="press inline-flex min-h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-primary/30 bg-white px-3.5 py-2 text-xs font-bold text-primary hover:bg-primary hover:text-white dark:bg-[#0d221b]"
            >
              <Volume2 className="size-3.5" />
              <span>Uji Alarm Sahur</span>
            </button>
          </div>
        </div>

        {/* Wakeup Time Offset Presets */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-primary/15 pt-3">
          <span className="text-xs font-semibold text-foreground">Waktu Bangun Sahur:</span>
          {[30, 45, 60, 90].map((mins) => {
            const active = !sahurConfig.customTime && sahurConfig.offsetMinutes === mins;
            return (
              <button
                key={mins}
                type="button"
                onClick={() =>
                  setSahurConfig((prev) => ({
                    ...prev,
                    enabled: true,
                    offsetMinutes: mins,
                    customTime: "",
                  }))
                }
                className={`press cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold tabular-nums ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-white text-foreground hover:bg-muted dark:bg-[#0d221b]"
                }`}
              >
                {mins} mnt sblm Subuh
              </button>
            );
          })}
          <label className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>Atau jam khusus:</span>
            <input
              type="time"
              value={sahurConfig.customTime}
              onChange={(e) =>
                setSahurConfig((prev) => ({
                  ...prev,
                  enabled: true,
                  customTime: e.target.value,
                }))
              }
              className="rounded-lg border border-border bg-white px-2 py-1 font-mono text-xs font-semibold text-foreground dark:bg-[#0d221b]"
            />
          </label>
        </div>
      </div>

      {/* Multi-Day Scheduling Controls */}
      <div className="space-y-3">
        <p className="text-xs font-semibold text-foreground">
          Tambah Jadwal Puasa (Alarm Sahur Otomatis Disetel):
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2">
            <input
              type="date"
              min={todayKey}
              value={pickedDate}
              onChange={(e) => setPickedDate(e.target.value)}
              aria-label="Pilih tanggal puasa qadha"
              className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground"
            />
            <button
              type="button"
              onClick={handleAddSingleDate}
              className="press inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground hover:bg-primary-deep"
            >
              <Plus className="size-3.5" />
              <span>Jadwalkan Tanggal</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleAddSeninKamis}
            className="press inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted"
          >
            <CalendarPlus className="size-3.5 text-primary" />
            <span>+ Senin & Kamis Berikutnya</span>
          </button>

          <button
            type="button"
            onClick={() => handleAddConsecutiveDays(3)}
            className="press inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted"
          >
            <CalendarPlus className="size-3.5 text-primary" />
            <span>+ 3 Hari Berturut</span>
          </button>

          {qadhaCount > 0 && (
            <button
              type="button"
              onClick={() => handleAddConsecutiveDays(Math.min(7, qadhaCount))}
              className="press inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-gold/50 bg-gold/15 px-3 py-2 text-xs font-bold text-primary-deep hover:bg-gold/25 dark:text-gold"
            >
              <CalendarPlus className="size-3.5" />
              <span>+ Jadwalkan {Math.min(7, qadhaCount)} Hari Qadha</span>
            </button>
          )}
        </div>

        {scheduleNotice && (
          <p className="text-xs font-semibold text-primary">{scheduleNotice}</p>
        )}
      </div>

      {/* Scheduled Days List */}
      <div className="space-y-3 border-t border-border pt-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold text-foreground">
            Daftar Hari Puasa Terjadwal ({scheduledDays.length})
          </h3>
          {completedDays.length > 0 && (
            <span className="text-xs font-semibold text-primary tabular-nums">
              {completedDays.length} hari tuntas
            </span>
          )}
        </div>

        {scheduledDays.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-background/60 px-4 py-4 text-xs text-muted-foreground">
            Belum ada hari puasa qadha yang dijadwalkan. Pilih tanggal atau klik salah satu preset di atas—alarm sahur otomatis aktif begitu jadwal ditambahkan.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-2xl border border-border bg-background">
            {scheduledDays.map((item) => {
              const isToday = item.date === todayKey;
              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      {formatDateIndonesian(item.date)}
                      {isToday ? " · Hari Ini" : ""}
                    </p>
                    <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                      Alarm Sahur {sahurHm} · Imsak {imsakHm} · Subuh {subuhTime}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCompleteDay(item.id)}
                      className="press inline-flex cursor-pointer items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground hover:bg-primary-deep"
                    >
                      <Check className="size-3.5" />
                      <span>Selesai Puasa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveDay(item.id)}
                      aria-label="Hapus jadwal puasa"
                      className="press flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Niat Puasa Qadha Reference */}
      <div className="rounded-2xl border border-border bg-background/70 p-4">
        <p className="text-xs font-bold text-primary">Niat Puasa Qadha Ramadhan (Dibaca Saat Sahur / Malam Hari)</p>
        <p dir="rtl" lang="ar" className="mt-2 text-right font-arabic text-xl leading-[2.1] text-foreground">
          نَوَيْتُ صَوْمَ غَدٍ عَنْ قَضَاءِ فَرْضِ شَهْرِ رَمَضَانَ لِلّٰهِ تَعَالَى
        </p>
        <p className="mt-1.5 text-xs italic text-muted-foreground">
          Nawaitu shauma ghadin &apos;an qadhā&apos;i fardhi syahri Ramadhāna lillāhi ta&apos;ālā.
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Artinya: &ldquo;Aku berniat berpuasa esok hari untuk mengqadha fardhu bulan Ramadhan karena Allah Ta&apos;ala.&rdquo;
        </p>
      </div>
    </div>
  );
}
