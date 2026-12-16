import { useEffect, useRef, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, BellRing, BookOpen, CalendarHeart, Clock, Download, MapPin, MessageCircle, Salad, Smartphone, Timer, Zap } from "lucide-react";
import banner from "@/assets/mosque-banner.jpg.asset.json";
import { BrandLogo } from "@/components/app/brand";
import { InstallApp } from "@/components/app/install-app";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DEVVIDU — Fokus Ibadah, Kendalikan Gadget" },
      { name: "description", content: "Jadwal sholat & adzan, Al-Qur'an tajwid, AI Ustadz, scan gizi halal, peta masjid, pelacak olahraga dan kalender haid. Download dan pasang di HP Anda." },
      { property: "og:title", content: "DEVVIDU — Fokus Ibadah, Kendalikan Gadget" },
      { property: "og:description", content: "Teman ibadah harian: sholat tepat waktu, tilawah bertajwid, dan hidup sehat ala sunnah." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

/* ============================== hooks ============================== */

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Reveal-on-scroll: menambah .is-inview saat elemen masuk viewport (sekali saja). */
function useRevealAll() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>(".reveal, .stagger > *");
    if (!("IntersectionObserver" in window) || prefersReducedMotion()) {
      els.forEach((el) => el.classList.add("is-inview"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-inview");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

/** Tilt 3D mengikuti pointer — hanya transform, di-throttle via rAF. */
function useTilt<T extends HTMLElement>(maxDeg = 7) {
  const ref = useRef<T | null>(null);
  const raf = useRef(0);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const onPointerMove = (e: ReactPointerEvent<T>) => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      el.style.setProperty("--mx", `${((px + 0.5) * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${((py + 0.5) * 100).toFixed(1)}%`);
      el.style.transform = `perspective(700px) rotateX(${(-py * maxDeg).toFixed(2)}deg) rotateY(${(px * maxDeg).toFixed(2)}deg) translateZ(0)`;
    });
  };

  const onPointerLeave = () => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(raf.current);
    el.style.transform = ""; // transisi kembali lewat CSS
  };

  return { ref, onPointerMove, onPointerLeave };
}

/** Parallax halus pada hero: banner mengikuti scroll + konten mengikuti pointer. */
function useHeroParallax() {
  const headerRef = useRef<HTMLElement | null>(null);
  const bannerRef = useRef<HTMLImageElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const raf = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (prefersReducedMotion()) return;

    const header = headerRef.current;
    const bannerEl = bannerRef.current;
    const content = contentRef.current;
    if (!header || !bannerEl || !content) return;

    const update = () => {
      raf.current = 0;
      const rect = header.getBoundingClientRect();
      const progress = Math.min(Math.max(-rect.top / (rect.height || 1), 0), 1);
      bannerEl.style.transform = `translate3d(0, ${(progress * 60).toFixed(1)}px, 0) scale(1.08)`;
      content.style.transform = `translate3d(${(pointer.current.x * 10).toFixed(1)}px, ${(pointer.current.y * 8).toFixed(1)}px, 0)`;
    };
    const schedule = () => { if (!raf.current) raf.current = requestAnimationFrame(update); };
    const onScroll = () => schedule();
    const onPointer = (e: PointerEvent) => {
      pointer.current = {
        x: e.clientX / window.innerWidth - 0.5,
        y: e.clientY / window.innerHeight - 0.5,
      };
      schedule();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    header.addEventListener("pointermove", onPointer);
    update();
    return () => {
      window.removeEventListener("scroll", onScroll);
      header.removeEventListener("pointermove", onPointer);
      cancelAnimationFrame(raf.current);
    };
  }, []);

  return { headerRef, bannerRef, contentRef };
}

/* ============================== data ============================== */

const FEATURES = [
  { icon: Clock, title: "Jadwal Sholat & Adzan", text: "Waktu sholat 36 kota Indonesia dengan empat pilihan suara adzan." },
  { icon: BookOpen, title: "Al-Qur'an Tajwid", text: "114 surat & 30 juz dengan warna hukum tajwid dan penanda terakhir baca." },
  { icon: MessageCircle, title: "Tanya AI Ustadz", text: "Jawaban fiqih harian lengkap dengan dalil Al-Qur'an dan hadits." },
  { icon: Salad, title: "Gizi AI & Status Halal", text: "Foto makananmu, dapatkan nutrisi, status halal dan nasihat thibb nabawi." },
  { icon: MapPin, title: "Peta Masjid & Kiblat", text: "Masjid terdekat di peta dan arah kiblat dari lokasimu." },
  { icon: Activity, title: "Olahraga & GPS Tracker", text: "Rekam lari, jalan dan sepeda dengan rute, pace dan kalori." },
  { icon: CalendarHeart, title: "Kalender Haid & Fiqih", text: "Catatan siklus, status sholat menurut fiqih Syafi'i dan qadha puasa." },
  { icon: Timer, title: "Jadwal Ibadah & Statistik", text: "Agenda mengaji, dzikir dan sedekah serta rekap sholat tepat waktu." },
];

const PERKS = [
  { icon: Smartphone, title: "Seperti aplikasi biasa", text: "Ikon DEVVIDU muncul di layar utama dan terbuka layar penuh." },
  { icon: Zap, title: "Ringan & selalu terbaru", text: "Tidak memakan memori besar dan tidak perlu diperbarui manual." },
  { icon: BellRing, title: "Android & iPhone", text: "Satu akun untuk semua perangkat, catatanmu ikut tersimpan." },
];

/* ============================== komponen ============================== */

function FeatureCard({ f, index }: { f: (typeof FEATURES)[number]; index: number }) {
  const tilt = useTilt<HTMLDivElement>(7);
  return (
    <div
      className="reveal tilt"
      style={{ "--reveal-delay": `${index * 60}ms` } as CSSProperties}
    >
      <div
        ref={tilt.ref}
        onPointerMove={tilt.onPointerMove}
        onPointerLeave={tilt.onPointerLeave}
        className="press h-full card-elegant tilt-inner p-5"
      >
        <div className="flex size-11 items-center justify-center rounded-xl bg-primary-container text-primary-container-foreground">
          <f.icon className="size-5" />
        </div>
        <h2 className="mt-4 font-bold">{f.title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
      </div>
    </div>
  );
}

function Landing() {
  useRevealAll();
  const hero = useHeroParallax();

  return (
    <div className="min-h-screen bg-background">
      <header ref={hero.headerRef} className="relative isolate overflow-hidden">
        <img
          ref={hero.bannerRef}
          src={banner.url}
          alt=""
          width={1376}
          height={768}
          fetchPriority="high"
          className="absolute inset-0 -z-10 size-full scale-[1.08] object-cover will-change-transform"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-b from-primary-deep/80 via-primary-deep/55 to-background" />
        <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-5 text-hero-foreground">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo className="shrink-0" />
            <span className="truncate text-lg font-black tracking-wide">DEVVIDU</span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button asChild variant="glass" size="sm">
              <a href="#download">
                <Download className="size-4" /> Download
              </a>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link to="/auth">Masuk</Link>
            </Button>
          </div>
        </div>
        <div
          ref={hero.contentRef}
          className="stagger mx-auto max-w-5xl px-5 pb-28 pt-16 text-hero-foreground will-change-transform sm:pt-24"
        >
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-gold">Off Screen Play</p>
          <h1 className="mt-3 max-w-2xl text-4xl font-black leading-tight sm:text-6xl">Fokus ibadah, kendalikan gadget.</h1>
          <p className="mt-4 max-w-xl text-base opacity-90 sm:text-lg">
            Sholat tepat waktu, tilawah bertajwid, tanya AI Ustadz, dan hidup sehat ala sunnah — dalam satu aplikasi berbahasa Indonesia, Inggris dan Arab.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/auth">Mulai Sekarang</Link>
            </Button>
            <Button asChild size="lg" variant="glass">
              <a href="#download">
                <Download className="size-5" /> Download Aplikasi
              </a>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto -mt-12 max-w-5xl px-5 pb-16">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <FeatureCard key={f.title} f={f} index={i} />
          ))}
        </div>

        <section id="download" aria-labelledby="download-title" className="reveal mt-16 scroll-mt-6">
          <div className="grid items-center gap-8 overflow-hidden rounded-[2rem] bg-hero p-7 sm:p-10 md:grid-cols-[minmax(0,1fr)_auto]">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Download</p>
              <h2 id="download-title" className="mt-2 text-3xl font-black leading-tight sm:text-4xl">Pasang DEVVIDU di HP Anda</h2>
              <p className="mt-3 max-w-lg text-sm opacity-90 sm:text-base">
                Dapatkan versi aplikasi langsung dari sini. Sekali ketuk, DEVVIDU terpasang di layar utama dan siap dibuka kapan saja.
              </p>
              <div className="mt-6">
                <InstallApp />
              </div>
              <ul className="mt-7 grid gap-3 sm:grid-cols-3">
                {PERKS.map((p) => (
                  <li key={p.title} className="rounded-2xl bg-hero-foreground/10 p-4">
                    <p.icon className="size-5 text-gold" />
                    <p className="mt-2 text-sm font-bold">{p.title}</p>
                    <p className="mt-1 text-xs opacity-85">{p.text}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mx-auto animate-float" aria-hidden="true">
              <div className="rounded-[2.2rem] border-4 border-hero-foreground/25 bg-primary-deep p-3 shadow-2xl">
                <div className="flex h-64 w-36 flex-col items-center justify-center gap-3 rounded-[1.6rem] bg-hero-foreground/10">
                  <BrandLogo className="size-20 rounded-3xl shadow-lg" />
                  <span className="text-sm font-black tracking-wide">DEVVIDU</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-6 text-center text-xs text-muted-foreground">© {new Date().getFullYear()} DEVVIDU · Fokus ibadah, kendalikan gadget.</footer>
    </div>
  );
}
