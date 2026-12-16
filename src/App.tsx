import { useEffect, useState, type CSSProperties } from "react";
import {
  Activity,
  ArrowUpRight,
  BellRing,
  BookOpen,
  CalendarHeart,
  Clock,
  Download,
  MapPin,
  MessageCircle,
  Salad,
  Smartphone,
  Timer,
  Zap,
} from "lucide-react";
import { AppDashboard } from "@/src/components/AppDashboard";
import { AuthModal, type DevviduUser } from "@/src/components/AuthModal";
import { BrandLogo } from "@/src/components/BrandLogo";
import { InstallApp } from "@/src/components/InstallApp";
import { InteractivePhoneMockup, type FeatureKey } from "@/src/components/InteractivePhoneMockup";
import {
  useHeroParallax,
  useMagnetic,
  useRevealAll,
  useScrollProgress,
  useSpatialTilt,
  useTilt,
} from "@/src/hooks/useMotion";
import { PreferencesProvider } from "@/src/hooks/usePreferences";
import { SmoothScrollProvider } from "@/src/components/SmoothScrollProvider";

interface FeatureItem {
  key: FeatureKey;
  icon: typeof Clock;
  title: string;
  text: string;
}

const FEATURES: FeatureItem[] = [
  {
    key: "sholat",
    icon: Clock,
    title: "Jadwal Sholat & Adzan",
    text: "Waktu sholat 36 kota Indonesia dengan empat pilihan suara adzan.",
  },
  {
    key: "quran",
    icon: BookOpen,
    title: "Al-Qur'an Tajwid",
    text: "114 surat & 30 juz dengan warna hukum tajwid dan penanda terakhir baca.",
  },
  {
    key: "ustadz",
    icon: MessageCircle,
    title: "Tanya AI Ustadz",
    text: "Jawaban fiqih harian lengkap dengan dalil Al-Qur'an dan hadits.",
  },
  {
    key: "gizi",
    icon: Salad,
    title: "Gizi AI & Status Halal",
    text: "Foto makananmu, dapatkan nutrisi, status halal dan nasihat thibb nabawi.",
  },
  {
    key: "kiblat",
    icon: MapPin,
    title: "Peta Masjid & Kiblat",
    text: "Masjid terdekat di peta dan arah kiblat dari lokasimu.",
  },
  {
    key: "olahraga",
    icon: Activity,
    title: "Olahraga & GPS Tracker",
    text: "Rekam lari, jalan dan sepeda dengan rute, pace dan kalori.",
  },
  {
    key: "haid",
    icon: CalendarHeart,
    title: "Kalender Haid & Fiqih",
    text: "Catatan siklus, status sholat menurut fiqih Syafi'i dan qadha puasa.",
  },
  {
    key: "ibadah",
    icon: Timer,
    title: "Jadwal Ibadah & Statistik",
    text: "Agenda mengaji, dzikir dan sedekah serta rekap sholat tepat waktu.",
  },
];

const PERKS = [
  {
    icon: Smartphone,
    title: "Seperti aplikasi biasa",
    text: "Ikon DEVVIDU muncul di layar utama dan terbuka layar penuh.",
  },
  {
    icon: Zap,
    title: "Ringan & selalu terbaru",
    text: "Tidak memakan memori besar dan tidak perlu diperbarui manual.",
  },
  {
    icon: BellRing,
    title: "Android & iPhone",
    text: "Satu akun untuk semua perangkat, catatanmu ikut tersimpan.",
  },
];

function FeatureCard({
  feature,
  index,
  isActive,
  onSelect,
}: {
  feature: FeatureItem;
  index: number;
  isActive: boolean;
  onSelect: (key: FeatureKey) => void;
}) {
  const tilt = useTilt<HTMLButtonElement>(7);
  const Icon = feature.icon;

  return (
    <div
      className="reveal tilt h-full"
      style={{ "--reveal-delay": `${index * 55}ms` } as CSSProperties}
    >
      <button
        ref={tilt.ref}
        type="button"
        data-active={isActive}
        onClick={() => onSelect(feature.key)}
        onPointerMove={tilt.onPointerMove}
        onPointerLeave={tilt.onPointerLeave}
        className="press card-elegant tilt-inner group flex h-full w-full cursor-pointer flex-col p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <div className="flex w-full items-start justify-between gap-2">
          <div className="tilt-depth flex size-11 items-center justify-center rounded-xl bg-primary-container text-primary-container-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
            <Icon className="size-5" />
          </div>
          <ArrowUpRight
            className={`size-4 transition-all duration-200 ${
              isActive
                ? "translate-x-0 translate-y-0 text-primary opacity-100"
                : "-translate-x-1 translate-y-1 text-muted-foreground opacity-0 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100"
            }`}
            aria-hidden="true"
          />
        </div>
        <h2 className="mt-4 font-display text-base font-bold text-foreground">{feature.title}</h2>
        <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">{feature.text}</p>
        <span
          className={`mt-4 text-xs font-semibold transition-colors ${
            isActive ? "text-primary" : "text-muted-foreground/70 group-hover:text-primary"
          }`}
        >
          {isActive ? "Sedang ditampilkan di pratinjau" : "Coba di pratinjau"}
        </span>
      </button>
    </div>
  );
}

function HeroArchitectureBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Layered twilight mosque emerald gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 72% 24%, rgba(228, 185, 98, 0.18), transparent 65%), radial-gradient(circle at 20% 20%, rgba(28, 107, 78, 0.55), transparent 60%), linear-gradient(160deg, #071e17 0%, #0d3629 52%, #134a38 100%)",
        }}
      />
      {/* Subtle geometric arch & minaret silhouette SVG */}
      <svg
        viewBox="0 0 1440 720"
        fill="none"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 size-full opacity-30"
      >
        <defs>
          <linearGradient id="arch-stroke" x1="0" y1="0" x2="1440" y2="720" gradientUnits="userSpaceOnUse">
            <stop stopColor="#E4B962" stopOpacity="0.45" />
            <stop offset="1" stopColor="#F7FAF8" stopOpacity="0.06" />
          </linearGradient>
        </defs>
        {/* Architectural arches */}
        <path
          d="M180 720V380C180 230 300 130 420 130C540 130 660 230 660 380V720"
          stroke="url(#arch-stroke)"
          strokeWidth="1.5"
        />
        <path
          d="M780 720V340C780 185 910 85 1040 85C1170 85 1300 185 1300 340V720"
          stroke="url(#arch-stroke)"
          strokeWidth="1.5"
        />
        {/* Mosque dome silhouette on horizon */}
        <path
          d="M0 720H620V560C620 560 665 445 760 400C855 445 900 560 900 560V720H1440V720H0Z"
          fill="#061913"
          fillOpacity="0.55"
        />
        <path
          d="M1040 720V470C1040 470 1075 390 1135 355C1195 390 1230 470 1230 470V720"
          fill="#061913"
          fillOpacity="0.42"
        />
        {/* Crescent accent */}
        <path
          d="M1135 280C1124 280 1115 289 1115 300C1115 311 1124 320 1135 320C1141 320 1146 317.5 1150 313.5C1143 314.5 1136 309 1135 300C1134 291 1141 285.5 1149 286.5C1145 282.5 1140 280 1135 280Z"
          fill="#E4B962"
          fillOpacity="0.55"
        />
      </svg>
    </div>
  );
}

function LandingView({
  activeFeature,
  setActiveFeature,
  onOpenAuth,
}: {
  activeFeature: FeatureKey;
  setActiveFeature: (key: FeatureKey) => void;
  onOpenAuth: () => void;
}) {
  useRevealAll();
  useScrollProgress();

  const hero = useHeroParallax();
  const showcaseTilt = useSpatialTilt<HTMLDivElement>(3);
  const primaryMagnetic = useMagnetic<HTMLButtonElement>(5);
  const secondaryMagnetic = useMagnetic<HTMLAnchorElement>(4);

  const handleSelectFeature = (key: FeatureKey) => {
    setActiveFeature(key);
    const previewSection = document.getElementById("download");
    if (previewSection) {
      const rect = previewSection.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.75 || rect.bottom < 0) {
        previewSection.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* GPU-composited scroll progress indicator */}
      <div
        aria-hidden="true"
        className="scroll-progress fixed inset-x-0 top-0 z-40 h-0.5 bg-gold"
      />

      <header ref={hero.headerRef} className="relative isolate overflow-hidden">
        <div
          ref={hero.bannerRef}
          className="absolute inset-0 -z-10 scale-[1.06] will-change-transform"
        >
          <HeroArchitectureBackdrop />
        </div>
        <div className="absolute inset-0 -z-10 bg-linear-to-b from-primary-deep/30 via-transparent to-background" />

        {/* 3-Zone Top Navigation Bar */}
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-5 py-5 text-hero-foreground sm:px-8">
          <a
            href="#"
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
          >
            <BrandLogo className="size-9 shrink-0" />
            <span className="font-display text-lg font-extrabold tracking-wide">DEVVIDU</span>
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-7 text-sm font-medium text-hero-foreground/85 md:flex"
          >
            <a
              href="#fitur"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-hero-foreground hover:underline hover:underline-offset-4"
            >
              Fitur Utama
            </a>
            <a
              href="#download"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-hero-foreground hover:underline hover:underline-offset-4"
            >
              Pratinjau Interaktif
            </a>
            <a
              href="#download"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-hero-foreground hover:underline hover:underline-offset-4"
            >
              Download
            </a>
          </nav>

          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={onOpenAuth}
              className="press min-h-10 cursor-pointer whitespace-nowrap shrink-0 rounded-xl bg-hero-foreground px-4 py-2 text-sm font-bold text-primary-deep shadow-sm hover:bg-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              Masuk
            </button>
          </div>
        </div>

        {/* Hero Statement */}
        <div
          ref={hero.contentRef}
          className="stagger mx-auto max-w-6xl px-5 pb-28 pt-14 text-hero-foreground will-change-transform sm:px-8 sm:pt-20"
        >
          <p className="text-sm font-semibold tracking-wide text-gold">
            Off Screen Play · Indonesia · Inggris · Arab
          </p>
          <h1 className="mt-3 max-w-2xl text-balance font-display text-4xl font-extrabold leading-[1.12] tracking-tight sm:text-6xl">
            Fokus ibadah, kendalikan gadget.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-hero-foreground/90 sm:text-lg">
            Sholat tepat waktu, tilawah bertajwid, tanya AI Ustadz, dan hidup sehat ala sunnah —
            dalam satu aplikasi yang tenang dan mudah digunakan setiap hari.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              ref={primaryMagnetic.ref}
              type="button"
              onClick={onOpenAuth}
              onPointerMove={primaryMagnetic.onPointerMove}
              onPointerLeave={primaryMagnetic.onPointerLeave}
              className="press magnetic btn-sheen min-h-12 cursor-pointer whitespace-nowrap shrink-0 rounded-xl bg-gold px-6 py-3 text-sm font-bold text-primary-deep shadow-lg shadow-black/20 hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              Mulai Sekarang
            </button>
            <a
              ref={secondaryMagnetic.ref}
              href="#download"
              onPointerMove={secondaryMagnetic.onPointerMove}
              onPointerLeave={secondaryMagnetic.onPointerLeave}
              className="press magnetic inline-flex min-h-12 items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-hero-foreground/25 bg-hero-foreground/10 px-6 py-3 text-sm font-semibold text-hero-foreground backdrop-blur-xs hover:bg-hero-foreground/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              <Download className="size-4 shrink-0" />
              <span>Download Aplikasi</span>
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto -mt-12 max-w-6xl px-5 pb-20 sm:px-8">
        {/* 8 Interactive Feature Cards */}
        <section id="fitur" aria-label="Fitur DEVVIDU" className="scroll-mt-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature, index) => (
              <FeatureCard
                key={feature.key}
                feature={feature}
                index={index}
                isActive={activeFeature === feature.key}
                onSelect={handleSelectFeature}
              />
            ))}
          </div>
        </section>

        {/* Download & Interactive Live Preview Section */}
        <section
          id="download"
          aria-labelledby="download-title"
          className="reveal layer-3d-stage mt-16 scroll-mt-8"
        >
          <div
            ref={showcaseTilt.ref}
            onPointerMove={showcaseTilt.onPointerMove}
            onPointerLeave={showcaseTilt.onPointerLeave}
            className="layer-3d-panel grid items-center gap-10 overflow-hidden rounded-[2rem] bg-hero p-7 sm:p-12 lg:grid-cols-[minmax(0,1fr)_auto]"
          >
            <div className="layer-3d-mid min-w-0">
              <p className="text-sm font-semibold tracking-wide text-gold">
                Download & Pratinjau Langsung
              </p>
              <h2
                id="download-title"
                className="mt-2 text-balance font-display text-3xl font-extrabold leading-tight sm:text-4xl"
              >
                Pasang DEVVIDU di HP Anda
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-hero-foreground/85 sm:text-base">
                Pilih salah satu fitur di samping atau ketuk langsung layar HP untuk mencoba
                jadwal sholat, hukum tajwid, kompas kiblat, hingga target ibadah harian.
              </p>

              {/* Quick Feature Selector for Interactive Mockup */}
              <div className="mt-5 flex flex-wrap gap-1.5">
                {FEATURES.map((f) => {
                  const selected = activeFeature === f.key;
                  return (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setActiveFeature(f.key)}
                      className={`press cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        selected
                          ? "bg-gold text-primary-deep"
                          : "bg-hero-foreground/10 text-hero-foreground/85 hover:bg-hero-foreground/20"
                      }`}
                    >
                      {f.title.split(" ")[0]}
                    </button>
                  );
                })}
              </div>

              <div className="mt-6">
                <InstallApp />
              </div>

              <ul className="mt-8 grid gap-3 sm:grid-cols-3">
                {PERKS.map((perk) => (
                  <li
                    key={perk.title}
                    className="rounded-2xl border border-hero-foreground/10 bg-hero-foreground/8 p-4"
                  >
                    <perk.icon className="size-5 text-gold" />
                    <p className="mt-2 font-display text-sm font-bold">{perk.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-hero-foreground/80">
                      {perk.text}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="layer-3d-front">
              <InteractivePhoneMockup
                activeFeature={activeFeature}
                onSelectFeature={setActiveFeature}
              />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-7 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} DEVVIDU · Fokus ibadah, kendalikan gadget.
      </footer>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<DevviduUser | null>(() => {
    try {
      const saved = localStorage.getItem("devvidu_user");
      return saved ? (JSON.parse(saved) as DevviduUser) : null;
    } catch {
      return null;
    }
  });
  const [activeFeature, setActiveFeature] = useState<FeatureKey>("sholat");
  const [authOpen, setAuthOpen] = useState(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener("gmp-quota-exceeded", onQuota);
    return () => window.removeEventListener("gmp-quota-exceeded", onQuota);
  }, []);

  const handleAuthenticated = (nextUser: DevviduUser) => {
    localStorage.setItem("devvidu_user", JSON.stringify(nextUser));
    setUser(nextUser);
    setAuthOpen(false);
    window.scrollTo({ top: 0 });
  };

  const handleLogout = () => {
    localStorage.removeItem("devvidu_user");
    setUser(null);
    window.scrollTo({ top: 0 });
  };

  const quotaBanner = mapsQuotaExceeded ? (
    <div className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs text-amber-900 shadow-sm md:text-sm">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{" "}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-amber-950 underline hover:text-amber-800"
        >
          maps developer site
        </a>{" "}
        for instructions to update your account.
      </span>
    </div>
  ) : null;

  if (user) {
    return (
      <SmoothScrollProvider>
        <PreferencesProvider>
          {quotaBanner}
          <AppDashboard
            user={user}
            initialSection={activeFeature}
            onLogout={handleLogout}
          />
        </PreferencesProvider>
      </SmoothScrollProvider>
    );
  }

  return (
    <SmoothScrollProvider>
      <PreferencesProvider>
        {quotaBanner}
        <LandingView
          activeFeature={activeFeature}
          setActiveFeature={setActiveFeature}
          onOpenAuth={() => setAuthOpen(true)}
        />
        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          onAuthenticated={handleAuthenticated}
        />
      </PreferencesProvider>
    </SmoothScrollProvider>
  );
}
