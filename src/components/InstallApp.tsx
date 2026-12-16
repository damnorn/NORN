import { useEffect, useState } from "react";
import { CheckCircle2, Download, Share, Smartphone } from "lucide-react";
import { useMagnetic } from "@/src/hooks/useMotion";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallApp() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [platformGuide, setPlatformGuide] = useState<"android" | "ios" | null>(null);
  const magnetic = useMagnetic<HTMLButtonElement>(4);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }

    const ua = navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    setPlatformGuide((prev) => (prev ? null : isIos ? "ios" : "android"));
  };

  if (installed) {
    return (
      <div className="inline-flex items-center gap-2.5 rounded-xl bg-hero-foreground/15 px-4 py-3 text-sm font-semibold text-hero-foreground">
        <CheckCircle2 className="size-5 shrink-0 text-gold" />
        <span>DEVVIDU sudah terpasang di perangkat Anda</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button
          ref={magnetic.ref}
          type="button"
          onClick={handleInstallClick}
          onPointerMove={magnetic.onPointerMove}
          onPointerLeave={magnetic.onPointerLeave}
          className="press magnetic btn-sheen inline-flex min-h-11 cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-xl bg-gold px-5 py-3 text-sm font-bold text-primary-deep shadow-lg shadow-black/20 hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          <Download className="size-4 shrink-0" />
          <span>{deferredPrompt ? "Pasang DEVVIDU Sekarang" : "Panduan Pasang Aplikasi"}</span>
        </button>

        <div className="flex items-center gap-1 rounded-xl bg-hero-foreground/10 p-1">
          <button
            type="button"
            onClick={() => setPlatformGuide(platformGuide === "android" ? null : "android")}
            className={`press min-h-9 cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              platformGuide === "android"
                ? "bg-hero-foreground text-primary-deep"
                : "text-hero-foreground/85 hover:text-hero-foreground"
            }`}
          >
            Android
          </button>
          <button
            type="button"
            onClick={() => setPlatformGuide(platformGuide === "ios" ? null : "ios")}
            className={`press min-h-9 cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              platformGuide === "ios"
                ? "bg-hero-foreground text-primary-deep"
                : "text-hero-foreground/85 hover:text-hero-foreground"
            }`}
          >
            iPhone
          </button>
        </div>
      </div>

      {platformGuide && (
        <div className="screen-enter max-w-lg rounded-2xl border border-hero-foreground/15 bg-primary-deep/65 p-4 text-xs leading-relaxed text-hero-foreground/90">
          {platformGuide === "android" ? (
            <div className="flex items-start gap-3">
              <Smartphone className="mt-0.5 size-4 shrink-0 text-gold" />
              <p>
                Buka menu browser Chrome (ikon titik tiga di kanan atas), lalu pilih{" "}
                <strong className="font-semibold text-hero-foreground">Tambahkan ke Layar Utama</strong>{" "}
                atau <strong className="font-semibold text-hero-foreground">Install app</strong>.
              </p>
            </div>
          ) : (
            <div className="flex items-start gap-3">
              <Share className="mt-0.5 size-4 shrink-0 text-gold" />
              <p>
                Buka halaman ini di Safari, ketuk ikon <strong className="font-semibold text-hero-foreground">Bagikan</strong>{" "}
                di bilah bawah, lalu pilih{" "}
                <strong className="font-semibold text-hero-foreground">Tambahkan ke Layar Utama</strong>.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
