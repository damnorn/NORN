import { useEffect, useRef, useState } from "react";
import { Check, Lock, ShieldCheck, Sparkles, Timer, Volume2 } from "lucide-react";
import { BrandLogo } from "@/src/components/BrandLogo";
import { useSpatialTilt } from "@/src/hooks/useMotion";

export interface FocusSessionState {
  active: boolean;
  ibadahType: string;
  targetMinutes: number;
  startedAt: number;
  triggeredByAdzan?: boolean;
  prayerName?: string;
  city?: string;
  voiceId?: string;
}

export interface CompletedFocusSession {
  id: string;
  ibadahType: string;
  durationMinutes: number;
  completedAt: number;
  prayerName?: string;
}

interface FocusModeOverlayProps {
  session: FocusSessionState;
  onUnlockSuccess: (completed: CompletedFocusSession) => void;
}

const HOLD_DURATION_MS = 3000;

export function playAdzanMelodicTone(voiceId = "makkah"): () => void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return () => {};
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    // Gentle multi-phrase Hijaz / Bayati harmonic call
    const phrases =
      voiceId === "makkah"
        ? [293.66, 329.63, 392.0, 440.0, 392.0, 349.23, 329.63, 293.66]
        : voiceId === "madinah"
          ? [261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 261.63]
          : voiceId === "alaqsa"
            ? [293.66, 349.23, 440.0, 466.16, 440.0, 349.23, 329.63, 293.66]
            : [261.63, 293.66, 349.23, 392.0, 349.23, 329.63, 293.66, 261.63];

    const oscillators: OscillatorNode[] = [];

    phrases.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? "sine" : "triangle";
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.48;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.08, start + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.47);
      oscillators.push(osc);
    });

    return () => {
      oscillators.forEach((osc) => {
        try {
          osc.stop();
        } catch {
          // ignore already stopped
        }
      });
      void ctx.close().catch(() => {});
    };
  } catch {
    return () => {};
  }
}

export function FocusModeOverlay({ session, onUnlockSuccess }: FocusModeOverlayProps) {
  const stageTilt = useSpatialTilt<HTMLDivElement>(4);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [oathDialogOpen, setOathDialogOpen] = useState(false);
  const [oathChecked, setOathChecked] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [holdHint, setHoldHint] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);

  const holdRafRef = useRef<number>(0);
  const holdStartRef = useRef<number>(0);
  const completedLockRef = useRef(false);

  // Live 1-second timer update
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  // Attempt fullscreen entry and lock page unload while Focus Mode is active
  useEffect(() => {
    const enterFullscreen = async () => {
      try {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
          setIsFullscreen(true);
        }
      } catch {
        setIsFullscreen(false);
      }
    };
    void enterFullscreen();

    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      // If user pressed ESC out of browser fullscreen while locked, bring up the oath dialog
      if (!document.fullscreenElement && !completedLockRef.current) {
        setOathDialogOpen(true);
      }
    };

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!completedLockRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !completedLockRef.current) {
        e.preventDefault();
        setOathDialogOpen(true);
      }
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("keydown", onKeyDown);
      cancelAnimationFrame(holdRafRef.current);
    };
  }, []);

  const elapsedSec = Math.max(0, Math.floor((nowMs - session.startedAt) / 1000));
  const targetSec = session.targetMinutes * 60;
  const remainingSec = Math.max(0, targetSec - elapsedSec);
  const timerRatio = Math.min(1, elapsedSec / Math.max(1, targetSec));

  const formatClock = (totalSec: number) => {
    const m = String(Math.floor(totalSec / 60)).padStart(2, "0");
    const s = String(totalSec % 60).padStart(2, "0");
    return `${m}:${s}`;
  };

  const playGentleReminder = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      [432, 540].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const start = ctx.currentTime + i * 0.18;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.06, start + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.65);
      });
    } catch {
      // Ignore audio block
    }
  };

  const stopAdzanRef = useRef<(() => void) | null>(null);
  const [adzanPlaying, setAdzanPlaying] = useState(Boolean(session.triggeredByAdzan));

  // If lock was triggered automatically by Adzan, keep ref synced if user replays or stops audio
  useEffect(() => {
    if (!session.triggeredByAdzan) return;
    stopAdzanRef.current = playAdzanMelodicTone(session.voiceId || "makkah");
    const doneTimer = window.setTimeout(() => setAdzanPlaying(false), 4000);
    return () => {
      window.clearTimeout(doneTimer);
      stopAdzanRef.current?.();
      stopAdzanRef.current = null;
    };
  }, [session.triggeredByAdzan, session.voiceId]);

  const finishUnlock = () => {
    completedLockRef.current = true;
    cancelAnimationFrame(holdRafRef.current);
    stopAdzanRef.current?.();
    if (document.fullscreenElement && document.exitFullscreen) {
      void document.exitFullscreen().catch(() => {});
    }
    onUnlockSuccess({
      id: `focus-${Date.now()}`,
      ibadahType: session.ibadahType,
      durationMinutes: Math.max(1, Math.round(elapsedSec / 60)),
      completedAt: Date.now(),
      prayerName: session.prayerName,
    });
  };

  const startHold = () => {
    if (!oathChecked) {
      setHoldHint("Centang pernyataan sumpah ibadah terlebih dahulu.");
      return;
    }
    setHoldHint("");
    cancelAnimationFrame(holdRafRef.current);
    holdStartRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - holdStartRef.current;
      const pct = Math.min(100, (elapsed / HOLD_DURATION_MS) * 100);
      setHoldProgress(pct);

      if (elapsed >= HOLD_DURATION_MS) {
        finishUnlock();
        return;
      }
      holdRafRef.current = requestAnimationFrame(tick);
    };

    holdRafRef.current = requestAnimationFrame(tick);
  };

  const cancelHold = (showShortNotice = true) => {
    cancelAnimationFrame(holdRafRef.current);
    if (holdProgress > 0 && holdProgress < 100 && showShortNotice) {
      setHoldHint("Tahan penuh selama 3 detik tanpa melepas untuk mengonfirmasi sumpah.");
    }
    setHoldProgress(0);
  };

  const remainingHoldSec = Math.max(0, ((100 - holdProgress) / 100) * 3).toFixed(1);
  const circleCircumference = 2 * Math.PI * 108;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between overflow-y-auto bg-[#061812] p-5 text-hero-foreground sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="focus-mode-title"
    >
      {/* Lapis 0: Living 3D Atmospheric Background */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="animate-aura absolute left-1/2 top-1/2 size-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(228, 185, 98, 0.16) 0%, rgba(20, 83, 62, 0.25) 45%, transparent 72%)",
          }}
        />
        <svg
          viewBox="0 0 1200 800"
          fill="none"
          className="absolute inset-0 size-full opacity-20"
          preserveAspectRatio="xMidYMid slice"
        >
          <path
            d="M250 800V360C250 180 410 70 600 70C790 70 950 180 950 360V800"
            stroke="#E4B962"
            strokeWidth="1.2"
          />
          <circle cx="600" cy="370" r="240" stroke="#F7FAF8" strokeOpacity="0.18" strokeWidth="1" />
        </svg>
      </div>

      {/* Top Locked Bar */}
      <div className="relative z-10 flex w-full max-w-4xl items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <BrandLogo className="size-8 shrink-0" />
          <span className="font-display text-sm font-bold tracking-wide text-hero-foreground">
            DEVVIDU · Mode Fokus
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs text-gold">
          <Lock className="size-3.5 shrink-0" />
          <span className="whitespace-nowrap font-semibold">
            {isFullscreen ? "Layar Penuh Terkunci" : "Navigasi Terkunci"}
          </span>
        </div>
      </div>

      {/* Center 3D Spatial Stage */}
      <div className="layer-3d-stage relative z-10 my-auto w-full max-w-xl py-6">
        <div
          ref={stageTilt.ref}
          onPointerMove={stageTilt.onPointerMove}
          onPointerLeave={stageTilt.onPointerLeave}
          className="layer-3d-panel rounded-[2rem] border border-hero-foreground/15 bg-[#0B281E]/90 p-7 text-center shadow-2xl sm:p-10"
        >
          {/* Lapis 1: Background Glow Plane */}
          <div
            aria-hidden="true"
            className="layer-3d-back pointer-events-none absolute inset-4 rounded-[1.5rem] border border-gold/15"
          />

          {/* Lapis 2: Mid Header Info */}
          <div className="layer-3d-mid">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              {session.triggeredByAdzan
                ? `Adzan ${session.prayerName} Berkumandang${session.city ? ` · ${session.city}` : ""}`
                : `Fokus Ibadah · ${session.ibadahType}`}
            </p>
            <h1
              id="focus-mode-title"
              className="mt-2 font-display text-2xl font-extrabold text-hero-foreground sm:text-3xl"
            >
              {session.triggeredByAdzan
                ? `Waktunya Sholat ${session.prayerName}`
                : "Hadirkan Hati, Lepaskan Gadget"}
            </h1>
            {session.triggeredByAdzan && (
              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-hero-foreground/80">
                Layar otomatis terblokir saat Adzan terputar. Tunaikan sholat terlebih dahulu, lalu konfirmasi sumpah untuk membuka layar.
              </p>
            )}
          </div>

          {/* Lapis 3: Elevated 3D Timer Ring */}
          <div className="layer-3d-front relative mx-auto my-8 flex size-60 items-center justify-center">
            <svg viewBox="0 0 240 240" className="size-full -rotate-90" aria-hidden="true">
              <circle
                cx="120"
                cy="120"
                r="108"
                fill="rgba(9, 38, 29, 0.55)"
                stroke="rgba(247, 250, 248, 0.12)"
                strokeWidth="8"
              />
              <circle
                cx="120"
                cy="120"
                r="108"
                fill="none"
                stroke="#E4B962"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circleCircumference}
                strokeDashoffset={circleCircumference * (1 - timerRatio)}
                className="transition-[stroke-dashoffset] duration-500 ease-out"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xs text-hero-foreground/70">Sisa Target</span>
              <span className="mt-1 font-display text-5xl font-extrabold tabular-nums tracking-tight text-hero-foreground">
                {formatClock(remainingSec)}
              </span>
              <span className="mt-2 flex items-center gap-1.5 text-xs tabular-nums text-gold">
                <Timer className="size-3.5" />
                Berjalan {formatClock(elapsedSec)}
              </span>
            </div>
          </div>

          {/* Lapis 2/3 Controls */}
          <div className="layer-3d-front flex flex-wrap items-center justify-center gap-3">
            {session.triggeredByAdzan ? (
              <button
                type="button"
                onClick={() => {
                  if (adzanPlaying) {
                    stopAdzanRef.current?.();
                    setAdzanPlaying(false);
                  } else {
                    stopAdzanRef.current?.();
                    stopAdzanRef.current = playAdzanMelodicTone(session.voiceId || "makkah");
                    setAdzanPlaying(true);
                  }
                }}
                className="press inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-hero-foreground/20 bg-hero-foreground/10 px-4 py-2.5 text-xs font-semibold text-hero-foreground hover:bg-hero-foreground/15"
              >
                <Volume2 className="size-4 text-gold" />
                <span>{adzanPlaying ? "Hentikan Suara Adzan" : "Putar Ulang Adzan"}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={playGentleReminder}
                className="press inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-hero-foreground/20 bg-hero-foreground/10 px-4 py-2.5 text-xs font-semibold text-hero-foreground hover:bg-hero-foreground/15"
              >
                <Volume2 className="size-4 text-gold" />
                <span>Nada Tenang</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setOathDialogOpen(true)}
              className="press btn-sheen inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-sm font-bold text-primary-deep shadow-lg shadow-black/30 hover:brightness-105"
            >
              <ShieldCheck className="size-4" />
              <span>{session.triggeredByAdzan ? "Sudah Sholat · Buka Layar" : "Akhiri Mode Fokus"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Quiet Guidance */}
      <p className="relative z-10 text-center text-xs text-hero-foreground/65">
        Pengguna tidak dapat meninggalkan Mode Fokus sebelum mengonfirmasi sumpah penyelesaian ibadah.
      </p>

      {/* Sumpah Konfirmasi Ibadah Modal */}
      {oathDialogOpen && (
        <div
          className="modal-backdrop fixed inset-0 z-60 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="oath-title"
        >
          <div className="modal-panel layer-3d-panel w-full max-w-md rounded-3xl border border-gold/30 bg-[#0D3024] p-6 text-hero-foreground shadow-2xl sm:p-7">
            <div className="flex items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gold/20 text-gold">
                <Sparkles className="size-5" />
              </div>
              <div>
                <h2 id="oath-title" className="font-display text-lg font-bold">
                  Sumpah Konfirmasi Ibadah
                </h2>
                <p className="text-xs text-hero-foreground/75">
                  Sesi: {session.ibadahType} · {formatClock(elapsedSec)}
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-hero-foreground/15 bg-primary-deep/80 p-4 text-sm leading-relaxed text-hero-foreground/95">
              “Saya bersumpah atas nama Allah bahwa saya telah menunaikan atau menyelesaikan sesi{" "}
              <strong className="text-gold">{session.ibadahType}</strong> ini dengan sungguh-sungguh.”
            </div>

            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-hero-foreground/15 bg-hero-foreground/5 p-3.5 text-xs leading-relaxed">
              <input
                type="checkbox"
                checked={oathChecked}
                onChange={(e) => {
                  setOathChecked(e.target.checked);
                  setHoldHint("");
                }}
                className="sr-only"
              />
              <span
                className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                  oathChecked
                    ? "border-gold bg-gold text-primary-deep"
                    : "border-hero-foreground/35 bg-transparent"
                }`}
              >
                {oathChecked && <Check className="size-3.5 stroke-[2.5]" />}
              </span>
              <span>Ya, saya bersumpah sudah melaksanakan ibadah tersebut dengan jujur.</span>
            </label>

            {holdHint && (
              <p role="alert" className="mt-3 text-xs font-medium text-amber-300">
                {holdHint}
              </p>
            )}

            <div className="mt-5 space-y-2.5">
              {/* Hold 3 seconds button */}
              <button
                type="button"
                onPointerDown={startHold}
                onPointerUp={() => cancelHold(true)}
                onPointerLeave={() => cancelHold(false)}
                onPointerCancel={() => cancelHold(false)}
                onKeyDown={(e) => {
                  if ((e.key === " " || e.key === "Enter") && !e.repeat) {
                    e.preventDefault();
                    startHold();
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === " " || e.key === "Enter") {
                    cancelHold(true);
                  }
                }}
                className={`relative flex min-h-12 w-full select-none items-center justify-center overflow-hidden rounded-xl px-5 py-3 text-sm font-bold transition-opacity ${
                  oathChecked
                    ? "cursor-pointer bg-gold/20 text-hero-foreground ring-1 ring-gold"
                    : "cursor-not-allowed bg-hero-foreground/10 text-hero-foreground/45"
                }`}
              >
                {/* GPU scaleX progress fill */}
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 w-full origin-left bg-gold transition-none"
                  style={{ transform: `scaleX(${(holdProgress / 100).toFixed(4)})` }}
                />
                <span
                  className={`relative z-10 flex items-center gap-2 tabular-nums ${
                    holdProgress > 45 ? "text-primary-deep" : "text-hero-foreground"
                  }`}
                >
                  {holdProgress > 0
                    ? `Menahan Konfirmasi (${remainingHoldSec}d)...`
                    : "Tahan 3 Detik untuk Keluar"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  cancelHold(false);
                  setOathDialogOpen(false);
                  setHoldHint("");
                  if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
                    void document.documentElement.requestFullscreen().catch(() => {});
                  }
                }}
                className="press min-h-11 w-full cursor-pointer rounded-xl border border-hero-foreground/15 py-2.5 text-xs font-semibold text-hero-foreground/85 hover:bg-hero-foreground/10"
              >
                Kembali ke Mode Fokus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
