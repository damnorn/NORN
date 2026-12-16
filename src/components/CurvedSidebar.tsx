import { useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowRight,
  BookOpen,
  CalendarHeart,
  ChevronDown,
  ChevronRight,
  Clock,
  LogOut,
  MapPin,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Salad,
  Settings,
  Sparkles,
  Timer,
  X,
} from "lucide-react";
import { BrandLogo } from "@/src/components/BrandLogo";
import type { DevviduUser } from "@/src/components/AuthModal";
import type { FeatureKey } from "@/src/components/InteractivePhoneMockup";
import { useSpatialTilt } from "@/src/hooks/useMotion";
import { usePreferences } from "@/src/hooks/usePreferences";

export type DashboardSection = FeatureKey | "settings";

interface CurvedSidebarProps {
  user: DevviduUser;
  activeSection: DashboardSection;
  onSelectSection: (key: DashboardSection) => void;
  onOpenFocusMode: () => void;
  onLogout: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

function PrismCrystalIcon({ className = "size-11" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <ellipse
        cx="32"
        cy="34"
        rx="25"
        ry="10.5"
        stroke="#E4B962"
        strokeOpacity="0.38"
        strokeWidth="1.2"
        transform="rotate(-18 32 34)"
      />
      <polygon
        points="32,6 50,32 32,58 14,32"
        fill="#14533E"
        stroke="#E4B962"
        strokeOpacity="0.75"
        strokeWidth="1.4"
      />
      <polygon points="32,6 50,32 32,34" fill="#E4B962" fillOpacity="0.58" />
      <polygon points="32,58 14,32 32,34" fill="#071B14" fillOpacity="0.65" />
    </svg>
  );
}

export function CurvedSidebar({
  user,
  activeSection,
  onSelectSection,
  onOpenFocusMode,
  onLogout,
  mobileOpen = false,
  onCloseMobile,
}: CurvedSidebarProps) {
  const { t } = usePreferences();

  const IBADAH_GROUP: { key: FeatureKey; label: string; icon: typeof Clock }[] = [
    { key: "sholat", label: t.nav.sholat, icon: Clock },
    { key: "quran", label: t.nav.quran, icon: BookOpen },
    { key: "ibadah", label: t.nav.ibadah, icon: Timer },
  ];

  const AI_GROUP: { key: FeatureKey; label: string; icon: typeof MessageCircle }[] = [
    { key: "ustadz", label: t.nav.ustadz, icon: MessageCircle },
    { key: "gizi", label: t.nav.gizi, icon: Salad },
  ];

  const DIRECT_ITEMS: { key: FeatureKey; label: string; icon: typeof MapPin }[] = [
    { key: "kiblat", label: t.nav.kiblat, icon: MapPin },
    { key: "olahraga", label: t.nav.olahraga, icon: Activity },
    { key: "haid", label: t.nav.haid, icon: CalendarHeart },
  ];

  const ALL_QUICK_ICONS: { key: FeatureKey; label: string; icon: typeof Clock }[] = [
    ...IBADAH_GROUP,
    ...AI_GROUP,
    ...DIRECT_ITEMS,
  ];

  // Compact icon-rail by default like reference; expands smoothly on hover (desktop) or tap (mobile/pin)
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const [hoverExpanded, setHoverExpanded] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [ibadahOpen, setIbadahOpen] = useState(true);
  const [aiOpen, setAiOpen] = useState(false);
  const leaveTimerRef = useRef<number | null>(null);

  const tilt = useSpatialTilt<HTMLElement>(2.5);

  useEffect(() => {
    return () => {
      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current);
      }
    };
  }, []);

  const handleDesktopEnter = () => {
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    setHoverExpanded(true);
  };

  const handleDesktopLeave = () => {
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
    }
    leaveTimerRef.current = window.setTimeout(() => {
      setHoverExpanded(false);
    }, 130);
  };

  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  const ibadahGroupActive = IBADAH_GROUP.some((i) => i.key === activeSection);
  const aiGroupActive = AI_GROUP.some((i) => i.key === activeSection);

  const handleSelect = (key: DashboardSection) => {
    onSelectSection(key);
    onCloseMobile?.();
  };

  const desktopExpanded = pinnedOpen || hoverExpanded;

  const sidebarBody = (isMobileDrawer: boolean) => {
    const expanded = isMobileDrawer ? mobileExpanded : desktopExpanded;
    const compact = !expanded;

    return (
      <aside
        ref={!isMobileDrawer ? tilt.ref : undefined}
        onPointerMove={!isMobileDrawer ? tilt.onPointerMove : undefined}
        onPointerLeave={!isMobileDrawer ? tilt.onPointerLeave : undefined}
        onClick={
          isMobileDrawer && compact
            ? () => setMobileExpanded(true)
            : undefined
        }
        aria-label="Navigasi utama DEVVIDU"
        className={`curved-sidebar-glass flex h-full flex-col justify-between overflow-hidden rounded-[2.15rem] text-hero-foreground ${
          compact ? "w-[78px] px-2.5 py-4" : "w-[276px] px-4 py-5"
        }`}
      >
        {/* Sculpted Curved Rim Light Highlight (SVG inner contour) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 280 760"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 size-full opacity-50"
        >
          <path
            d="M 18 2 Q 2 380 18 758"
            fill="none"
            stroke="rgba(255,255,255,0.3)"
            strokeWidth="1.5"
          />
          <path
            d="M 262 2 Q 278 380 262 758"
            fill="none"
            stroke="rgba(228,185,98,0.3)"
            strokeWidth="1.5"
          />
        </svg>

        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          {/* Top Brand + Expand/Pin/Close Controls */}
          <div
            className={`flex items-center ${
              compact ? "justify-center" : "justify-between"
            } gap-2 pb-4`}
          >
            {!compact && (
              <div className="flex min-w-0 items-center gap-2.5">
                <BrandLogo className="size-8 shrink-0" />
                <span className="truncate font-display text-sm font-extrabold tracking-[0.14em] text-hero-foreground">
                  DEVVIDU
                </span>
              </div>
            )}

            {isMobileDrawer ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMobileExpanded((m) => !m);
                  }}
                  aria-label={compact ? "Perbesar sidebar" : "Perkecil sidebar"}
                  className="press flex size-9 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/10 text-hero-foreground hover:bg-white/20"
                >
                  {compact ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
                </button>
                {!compact && (
                  <button
                    type="button"
                    onClick={onCloseMobile}
                    aria-label="Tutup menu"
                    className="press flex size-9 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/10 text-hero-foreground hover:bg-white/20"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (pinnedOpen) {
                    setPinnedOpen(false);
                    setHoverExpanded(false);
                  } else {
                    setPinnedOpen(true);
                  }
                }}
                aria-label={pinnedOpen ? "Lepas pin sidebar" : "Sematkan sidebar tetap terbuka"}
                title={pinnedOpen ? "Kecilkan otomatis" : "Tahan sidebar terbuka"}
                className={`press flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-colors ${
                  pinnedOpen
                    ? "border-gold/55 bg-gold/20 text-gold"
                    : "border-white/18 bg-white/10 text-hero-foreground/90 hover:bg-white/20 hover:text-hero-foreground"
                }`}
              >
                {desktopExpanded ? <PanelLeftClose className="size-4" /> : <PanelLeftOpen className="size-4" />}
              </button>
            )}
          </div>

          {/* User Profile Avatar */}
          <div
            className={`flex items-center border-b border-white/12 pb-3.5 ${
              compact ? "justify-center" : "gap-3"
            }`}
          >
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-gold/60 bg-gradient-to-br from-gold/35 to-primary/60 font-display text-xs font-extrabold text-hero-foreground shadow-inner">
              {initials || "DV"}
            </div>
            {!compact && (
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-hero-foreground">
                  {user.name}
                </p>
                <p className="truncate text-[11px] text-hero-foreground/65">{user.email}</p>
              </div>
            )}
          </div>

          {/* Scrollable Menu Items */}
          <div className="scrollbar-none mt-3.5 flex-1 space-y-1.5 overflow-y-auto pr-0.5">
            {!compact && (
              <p className="px-2 pb-1 text-[10px] font-semibold tracking-[0.18em] text-hero-foreground/50">
                {t.nav.menuLabel}
              </p>
            )}

            {compact ? (
              <div className="flex flex-col items-center gap-1.5">
                {ALL_QUICK_ICONS.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      title={item.label}
                      aria-label={item.label}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelect(item.key);
                      }}
                      className={`press flex size-10 cursor-pointer items-center justify-center rounded-xl transition-all duration-200 ${
                        active
                          ? "bg-white text-primary-deep shadow-[0_6px_18px_rgba(255,255,255,0.28)]"
                          : "text-hero-foreground/75 hover:bg-white/12 hover:text-white"
                      }`}
                    >
                      <Icon className="size-4" />
                    </button>
                  );
                })}
              </div>
            ) : (
              <>
                {/* Group 1: Ibadah Utama */}
                <div>
                  <button
                    type="button"
                    onClick={() => setIbadahOpen((o) => !o)}
                    className={`press flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl px-2.5 py-2 text-left text-xs font-semibold transition-colors ${
                      ibadahGroupActive
                        ? "text-hero-foreground"
                        : "text-hero-foreground/80 hover:bg-white/8"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex size-8 shrink-0 items-center justify-center rounded-xl shadow-xs transition-colors ${
                          ibadahGroupActive
                            ? "bg-white text-primary-deep"
                            : "bg-white/12 text-hero-foreground"
                        }`}
                      >
                        <Clock className="size-4" />
                      </span>
                      <span className="truncate">{t.nav.ibadahGroup}</span>
                    </span>
                    <ChevronDown
                      className={`size-4 shrink-0 text-hero-foreground/65 transition-transform duration-200 ${
                        ibadahOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {ibadahOpen && (
                    <div className="ml-6 mt-1 space-y-1 border-l border-white/15 pl-3">
                      {IBADAH_GROUP.map((item) => {
                        const active = activeSection === item.key;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => handleSelect(item.key)}
                            className={`press flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-all ${
                              active
                                ? "curved-active-item font-bold text-hero-foreground"
                                : "text-hero-foreground/70 hover:bg-white/8 hover:text-hero-foreground"
                            }`}
                          >
                            <span className="truncate">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Group 2: Pendamping Cerdas */}
                <div>
                  <button
                    type="button"
                    onClick={() => setAiOpen((o) => !o)}
                    className={`press flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl px-2.5 py-2 text-left text-xs font-semibold transition-colors ${
                      aiGroupActive
                        ? "text-hero-foreground"
                        : "text-hero-foreground/80 hover:bg-white/8"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex size-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
                          aiGroupActive
                            ? "bg-white text-primary-deep"
                            : "bg-white/12 text-hero-foreground"
                        }`}
                      >
                        <Sparkles className="size-4" />
                      </span>
                      <span className="truncate">{t.nav.aiGroup}</span>
                    </span>
                    <ChevronDown
                      className={`size-4 shrink-0 text-hero-foreground/65 transition-transform duration-200 ${
                        aiOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {aiOpen && (
                    <div className="ml-6 mt-1 space-y-1 border-l border-white/15 pl-3">
                      {AI_GROUP.map((item) => {
                        const active = activeSection === item.key;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => handleSelect(item.key)}
                            className={`press flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-all ${
                              active
                                ? "curved-active-item font-bold text-hero-foreground"
                                : "text-hero-foreground/70 hover:bg-white/8 hover:text-hero-foreground"
                            }`}
                          >
                            <span className="truncate">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Direct Items */}
                <div className="space-y-1 pt-1">
                  {DIRECT_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handleSelect(item.key)}
                        className={`press flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl px-2.5 py-2 text-left text-xs font-medium transition-all ${
                          active
                            ? "curved-active-item font-bold text-hero-foreground"
                            : "text-hero-foreground/78 hover:bg-white/8 hover:text-hero-foreground"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex size-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
                              active
                                ? "bg-white text-primary-deep"
                                : "bg-white/10 text-hero-foreground/85"
                            }`}
                          >
                            <Icon className="size-4" />
                          </span>
                          <span className="truncate">{item.label}</span>
                        </span>
                        <ChevronRight className="size-3.5 shrink-0 text-hero-foreground/50" />
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Bottom Spotlight Card + Utilities */}
        <div className="relative z-10 mt-3 space-y-2.5 border-t border-white/12 pt-3.5">
          {!compact ? (
            <button
              type="button"
              onClick={() => {
                onCloseMobile?.();
                onOpenFocusMode();
              }}
              className="press group relative flex w-full cursor-pointer items-center justify-between overflow-hidden rounded-2xl border border-white/20 bg-gradient-to-br from-[#0E372A]/95 via-[#0A261D]/95 to-[#061812] p-3.5 text-left shadow-lg hover:border-gold/45"
            >
              <div className="min-w-0 pr-2">
                <p className="text-[10px] font-semibold tracking-[0.16em] text-gold">
                  {t.nav.focusTitle}
                </p>
                <p className="mt-1 font-display text-sm font-extrabold leading-tight text-hero-foreground">
                  {t.nav.focusHeading}
                </p>
                <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-hero-foreground/85 group-hover:text-gold">
                  <span>{t.nav.focusAction}</span>
                  <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
                </p>
              </div>
              <PrismCrystalIcon className="size-14 shrink-0 transition-transform duration-300 group-hover:scale-105" />
            </button>
          ) : (
            <button
              type="button"
              title={t.nav.focusHeading}
              aria-label={t.nav.focusHeading}
              onClick={(e) => {
                e.stopPropagation();
                onCloseMobile?.();
                onOpenFocusMode();
              }}
              className="press mx-auto flex size-12 cursor-pointer items-center justify-center rounded-2xl border border-white/18 bg-white/8 transition-transform duration-200 hover:scale-105 hover:border-gold/55 hover:bg-white/14"
            >
              <PrismCrystalIcon className="size-10" />
            </button>
          )}

          {/* Settings Link */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleSelect("settings");
            }}
            title={t.nav.settings}
            aria-label={t.nav.settings}
            className={`press flex cursor-pointer items-center rounded-xl transition-all ${
              activeSection === "settings"
                ? compact
                  ? "mx-auto size-10 justify-center bg-white text-primary-deep shadow-md"
                  : "curved-active-item w-full justify-between px-3 py-2.5 text-xs font-bold text-hero-foreground"
                : compact
                  ? "mx-auto size-10 justify-center text-hero-foreground/80 hover:bg-white/12 hover:text-white"
                  : "w-full justify-between px-3 py-2.5 text-xs font-semibold text-hero-foreground/82 hover:bg-white/10 hover:text-hero-foreground"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Settings className="size-4 shrink-0" />
              {!compact && <span className="truncate">{t.nav.settings}</span>}
            </span>
            {!compact && <ChevronRight className="size-3.5 shrink-0 text-hero-foreground/50" />}
          </button>

          {/* Logout */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onLogout();
            }}
            title={t.nav.logout}
            aria-label={t.nav.logout}
            className={`press flex cursor-pointer items-center rounded-xl border border-white/15 bg-white/6 text-xs font-semibold text-hero-foreground/90 hover:bg-white/14 ${
              compact ? "mx-auto size-10 justify-center" : "w-full justify-center gap-2 px-3 py-2.5"
            }`}
          >
            <LogOut className="size-4 shrink-0" />
            {!compact && <span className="truncate">{t.nav.logout}</span>}
          </button>
        </div>
      </aside>
    );
  };

  return (
    <>
      {/* Desktop Floating Curved Glass Sidebar (reserves compact width unless pinned; expands smoothly on hover without reflowing dashboard) */}
      <div
        onMouseEnter={handleDesktopEnter}
        onMouseLeave={handleDesktopLeave}
        onFocus={handleDesktopEnter}
        className={`curved-sidebar-shell hidden py-4 pl-4 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:sticky lg:top-0 lg:z-30 lg:block lg:h-screen ${
          pinnedOpen ? "lg:w-[292px]" : "lg:w-[94px]"
        }`}
      >
        <div className="h-full">{sidebarBody(false)}</div>
      </div>

      {/* Mobile Slide-Over Interactive Curved Glass Drawer */}
      {mobileOpen && (
        <div
          className="modal-backdrop fixed inset-0 z-50 flex bg-black/65 p-3 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        >
          <div className="sidebar-slide-in h-full" onClick={(e) => e.stopPropagation()}>
            {sidebarBody(true)}
          </div>
        </div>
      )}
    </>
  );
}
