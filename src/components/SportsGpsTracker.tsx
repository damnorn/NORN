/// <reference types="google.maps" />
import { useCallback, useEffect, useRef, useState } from "react";
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  Map as GoogleMap,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import {
  CheckCircle2,
  Crosshair,
  LocateFixed,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { useSpatialTilt } from "@/src/hooks/useMotion";

interface LatLngPoint {
  lat: number;
  lng: number;
  accuracy?: number;
  timestamp: number;
}

interface WorkoutRecord {
  id: string;
  sportType: "Lari" | "Jalan" | "Sepeda";
  date: string;
  durationSec: number;
  distanceKm: number;
  calories: number;
  pointsCount: number;
}

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? "";
// Fallback initial camera before browser GPS resolves (Jakarta Monas)
const FALLBACK_CENTER = { lat: -6.175392, lng: 106.827153 };

function haversineMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function formatDuration(sec: number): string {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

/**
 * Imperative Google Maps Polyline overlay stored safely in useRef.
 */
function RoutePolyline({ path }: { path: LatLngPoint[] }) {
  const map = useMap();
  const mapsLib = useMapsLibrary("maps");
  const polylineRef = useRef<google.maps.Polyline | null>(null);

  useEffect(() => {
    if (!map || !mapsLib) return;

    const polyline = new mapsLib.Polyline({
      path: [],
      geodesic: true,
      strokeColor: "#14533E",
      strokeOpacity: 0.92,
      strokeWeight: 5,
      map,
    });
    polylineRef.current = polyline;

    return () => {
      polyline.setMap(null);
      polylineRef.current = null;
    };
  }, [map, mapsLib]);

  useEffect(() => {
    if (!polylineRef.current) return;
    polylineRef.current.setPath(path.map((pt) => ({ lat: pt.lat, lng: pt.lng })));
  }, [path]);

  return null;
}

/**
 * Keeps map camera centered on user's GPS location when followMode is enabled.
 */
function CameraFollower({
  target,
  followMode,
  recenterSignal,
}: {
  target: LatLngPoint | null;
  followMode: boolean;
  recenterSignal: number;
}) {
  const map = useMap();
  const lastRecenterRef = useRef(0);

  useEffect(() => {
    if (!map || !target) return;
    const forceRecenter = recenterSignal > lastRecenterRef.current;
    if (forceRecenter) {
      lastRecenterRef.current = recenterSignal;
    }

    if (followMode || forceRecenter) {
      map.panTo({ lat: target.lat, lng: target.lng });
      if (forceRecenter) {
        const currentZoom = map.getZoom() ?? 16;
        if (currentZoom < 16) map.setZoom(17);
      }
    }
  }, [map, target, followMode, recenterSignal]);

  return null;
}

function MapStatusOverlay() {
  const status = useApiLoadingStatus();
  if (status === APILoadingStatus.LOADED) return null;
  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/90 p-6 text-center dark:bg-[#0d221b]/92">
        <p className="max-w-sm text-xs font-medium text-red-700 dark:text-red-300">
          Peta Google Maps tidak dapat dimuat. Pastikan API key aktif dan koneksi internet tersedia.
        </p>
      </div>
    );
  }
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/75 backdrop-blur-xs">
      <p className="text-xs font-semibold text-foreground">Memuat Google Maps...</p>
    </div>
  );
}

export function SportsGpsTracker() {
  const panelTilt = useSpatialTilt<HTMLDivElement>(2.5);

  const [sportType, setSportType] = useState<"Lari" | "Jalan" | "Sepeda">("Lari");
  const [trackingState, setTrackingState] = useState<"idle" | "tracking" | "paused">("idle");
  const [gpsStatus, setGpsStatus] = useState<"locating" | "ready" | "error">("locating");
  const [gpsError, setGpsError] = useState<string>("");

  const [currentPos, setCurrentPos] = useState<LatLngPoint | null>(null);
  const [routePoints, setRoutePoints] = useState<LatLngPoint[]>([]);
  const [distanceMeters, setDistanceMeters] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [followMode, setFollowMode] = useState(true);
  const [recenterSignal, setRecenterSignal] = useState(0);
  const [savedNotice, setSavedNotice] = useState("");

  const [history, setHistory] = useState<WorkoutRecord[]>(() => {
    try {
      const raw = localStorage.getItem("devvidu_workouts");
      return raw ? (JSON.parse(raw) as WorkoutRecord[]) : [];
    } catch {
      return [];
    }
  });

  const watchIdRef = useRef<number | null>(null);
  const lastRecordedRef = useRef<LatLngPoint | null>(null);

  useEffect(() => {
    localStorage.setItem("devvidu_workouts", JSON.stringify(history));
  }, [history]);

  // Locate user immediately when opening Sports tab
  const locateOnce = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setGpsStatus("error");
      setGpsError("Perangkat atau browser ini tidak mendukung Geolocation GPS.");
      return;
    }

    setGpsStatus("locating");
    setGpsError("");

    const applySuccess = (pos: GeolocationPosition) => {
      const point: LatLngPoint = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        accuracy: Math.round(pos.coords.accuracy),
        timestamp: pos.timestamp,
      };
      setCurrentPos(point);
      setGpsStatus("ready");
      setGpsError("");
      setRecenterSignal((s) => s + 1);
    };

    const applyFailure = (err: GeolocationPositionError) => {
      setGpsStatus("error");
      if (err.code === err.PERMISSION_DENIED) {
        setGpsError(
          "Izin lokasi ditolak. Aktifkan izin lokasi di browser agar posisi Anda tampil tepat di peta.",
        );
      } else if (err.code === err.TIMEOUT) {
        setGpsError("Waktu pencarian sinyal GPS habis. Coba tekan Coba Lagi di tempat terbuka.");
      } else {
        setGpsError("Sinyal GPS belum tersedia. Pastikan layanan lokasi perangkat aktif.");
      }
    };

    navigator.geolocation.getCurrentPosition(
      applySuccess,
      (err) => {
        if (err.code === err.TIMEOUT) {
          // Fallback to network/Wi-Fi location when high-accuracy GPS times out indoors
          navigator.geolocation.getCurrentPosition(applySuccess, applyFailure, {
            enableHighAccuracy: false,
            timeout: 10000,
            maximumAge: 30000,
          });
          return;
        }
        applyFailure(err);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 3000 },
    );
  }, []);

  useEffect(() => {
    locateOnce();
    return () => {
      if (watchIdRef.current !== null && "geolocation" in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [locateOnce]);

  // Stopwatch timer during active tracking
  useEffect(() => {
    if (trackingState !== "tracking") return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [trackingState]);

  // Live GPS watchPosition when tracking
  useEffect(() => {
    if (trackingState !== "tracking" || !("geolocation" in navigator)) {
      if (watchIdRef.current !== null && "geolocation" in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const nextPoint: LatLngPoint = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy),
          timestamp: pos.timestamp,
        };
        setCurrentPos(nextPoint);
        setGpsStatus("ready");
        setGpsError("");

        const prev = lastRecordedRef.current;
        if (!prev) {
          lastRecordedRef.current = nextPoint;
          setRoutePoints([nextPoint]);
          return;
        }

        const delta = haversineMeters(prev, nextPoint);
        // Filter stationary GPS drift (< 3m) or wild jumps
        if (delta >= 3 && delta <= 250) {
          lastRecordedRef.current = nextPoint;
          setDistanceMeters((d) => d + delta);
          setRoutePoints((pts) => [...pts, nextPoint]);
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGpsStatus("error");
          setGpsError("Izin GPS dicabut saat pelacakan berlangsung.");
          setTrackingState("paused");
        }
      },
      { enableHighAccuracy: true, maximumAge: 1500, timeout: 10000 },
    );

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [trackingState]);

  const handleToggleTracking = () => {
    if (trackingState === "tracking") {
      setTrackingState("paused");
      return;
    }

    if (trackingState === "idle" && currentPos) {
      lastRecordedRef.current = currentPos;
      setRoutePoints([currentPos]);
    }
    setSavedNotice("");
    setTrackingState("tracking");
  };

  const handleReset = () => {
    setTrackingState("idle");
    setElapsedSec(0);
    setDistanceMeters(0);
    setRoutePoints([]);
    lastRecordedRef.current = null;
    setSavedNotice("");
  };

  const handleSaveWorkout = () => {
    const distanceKm = Number((distanceMeters / 1000).toFixed(2));
    const calFactor = sportType === "Lari" ? 62 : sportType === "Sepeda" ? 34 : 45;
    const estimatedCal = Math.max(
      Math.round(distanceKm * calFactor),
      Math.round(elapsedSec * (sportType === "Lari" ? 0.16 : 0.09)),
    );

    const record: WorkoutRecord = {
      id: `run-${Date.now()}`,
      sportType,
      date: new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }),
      durationSec: elapsedSec,
      distanceKm,
      calories: estimatedCal,
      pointsCount: routePoints.length,
    };

    setHistory((prev) => [record, ...prev]);
    handleReset();
    setSavedNotice(`Sesi ${record.sportType} (${record.distanceKm} km) tersimpan.`);
  };

  const distanceKm = distanceMeters / 1000;
  const calFactor = sportType === "Lari" ? 62 : sportType === "Sepeda" ? 34 : 45;
  const liveCalories = Math.max(
    Math.round(distanceKm * calFactor),
    Math.round(elapsedSec * (sportType === "Lari" ? 0.16 : 0.09)),
  );
  const paceMinPerKm =
    distanceKm >= 0.02 && elapsedSec > 0 ? elapsedSec / 60 / distanceKm : 0;
  const paceLabel =
    paceMinPerKm > 0 && paceMinPerKm < 60
      ? `${Math.floor(paceMinPerKm)}:${String(Math.round((paceMinPerKm % 1) * 60)).padStart(2, "0")} /km`
      : "--:-- /km";

  const mapCenter = currentPos ? { lat: currentPos.lat, lng: currentPos.lng } : FALLBACK_CENTER;

  return (
    <div className="space-y-6">
      {/* Main 3D Layered GPS & Map Card */}
      <div className="layer-3d-stage">
        <div
          ref={panelTilt.ref}
          onPointerMove={panelTilt.onPointerMove}
          onPointerLeave={panelTilt.onPointerLeave}
          className="card-elegant layer-3d-panel space-y-5 p-5 sm:p-6"
        >
          {/* Header & Sport Switcher */}
          <div className="layer-3d-mid flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold">Olahraga & Pelacak GPS Real-Time</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {gpsStatus === "ready" && currentPos
                  ? `Posisi GPS aktif (${currentPos.lat.toFixed(5)}, ${currentPos.lng.toFixed(5)}) · Akurasi ±${currentPos.accuracy ?? "?"} m`
                  : gpsStatus === "locating"
                    ? "Mendeteksi koordinat GPS perangkat Anda..."
                    : "Menunggu izin akses GPS perangkat"}
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-muted p-1">
              {(["Lari", "Jalan", "Sepeda"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setSportType(mode)}
                  className={`press cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    sportType === mode ? "bg-white text-foreground shadow-xs dark:bg-[#0d221b]" : "text-muted-foreground"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {gpsError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200"
            >
              <span>{gpsError}</span>
              <button
                type="button"
                onClick={locateOnce}
                className="press cursor-pointer rounded-lg bg-amber-900 px-3 py-1.5 font-semibold text-white"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {/* Google Maps Live Container (explicit height per CF2) */}
          <div className="layer-3d-front relative h-[360px] w-full overflow-hidden rounded-2xl border border-border bg-muted sm:h-[420px]">
            {MAPS_API_KEY ? (
              <APIProvider apiKey={MAPS_API_KEY} language="id" region="ID" libraries={["marker"]}>
                <MapStatusOverlay />
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  defaultCenter={mapCenter}
                  defaultZoom={16}
                  gestureHandling="greedy"
                  disableDefaultUI={false}
                  mapTypeControl={false}
                  streetViewControl={false}
                  internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
                  style={{ width: "100%", height: "100%" }}
                  onDragstart={() => setFollowMode(false)}
                >
                  <CameraFollower
                    target={currentPos}
                    followMode={followMode}
                    recenterSignal={recenterSignal}
                  />
                  <RoutePolyline path={routePoints} />

                  {/* Start Point Marker */}
                  {routePoints.length > 0 && (
                    <AdvancedMarker
                      position={{ lat: routePoints[0].lat, lng: routePoints[0].lng }}
                      title="Titik Awal"
                    >
                      <div className="flex size-7 items-center justify-center rounded-full border-2 border-white bg-primary-deep text-[10px] font-bold text-gold shadow-md">
                        S
                      </div>
                    </AdvancedMarker>
                  )}

                  {/* Real-time User Location Marker */}
                  {currentPos && (
                    <AdvancedMarker
                      position={{ lat: currentPos.lat, lng: currentPos.lng }}
                      title="Posisi Anda Saat Ini"
                    >
                      <div className="relative flex size-8 items-center justify-center">
                        <span className="absolute inset-0 rounded-full bg-primary/25 ring-2 ring-gold/70" />
                        <span className="relative size-4 rounded-full border-2 border-white bg-primary shadow-md" />
                      </div>
                    </AdvancedMarker>
                  )}
                </GoogleMap>
              </APIProvider>
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                <MapPin className="size-8 text-primary" />
                <p className="mt-2 font-display text-sm font-bold">Google Maps API Key belum tersedia</p>
                <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                  Tambahkan kunci Google Maps pada pengaturan rahasia untuk menampilkan peta GPS langsung.
                </p>
              </div>
            )}

            {/* Floating Map Control Overlay */}
            <div className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setFollowMode(true);
                  locateOnce();
                }}
                className="press inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-white/95 px-3 py-2 text-xs font-semibold text-foreground shadow-md backdrop-blur-xs hover:bg-white dark:bg-[#0d221b]/95 dark:hover:bg-[#0d221b]"
              >
                <LocateFixed className="size-4 text-primary" />
                <span>Pusatkan Posisi Saya</span>
              </button>
              <button
                type="button"
                onClick={() => setFollowMode((f) => !f)}
                className={`press inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold shadow-md backdrop-blur-xs ${
                  followMode
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-white/95 text-foreground dark:bg-[#0d221b]/95"
                }`}
              >
                <Crosshair className="size-3.5" />
                <span>{followMode ? "Kamera Mengikuti" : "Kamera Bebas"}</span>
              </button>
            </div>
          </div>

          {/* 3D Elevated Live Metrics */}
          <div className="layer-3d-front grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-border bg-background p-4">
              <p className="text-xs text-muted-foreground">Durasi</p>
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                {formatDuration(elapsedSec)}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-background p-4">
              <p className="text-xs text-muted-foreground">Jarak GPS</p>
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-primary">
                {distanceKm.toFixed(2)} km
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-background p-4">
              <p className="text-xs text-muted-foreground">Pace</p>
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">{paceLabel}</p>
            </div>
            <div className="rounded-2xl border border-border bg-background p-4">
              <p className="text-xs text-muted-foreground">Kalori</p>
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                {liveCalories} kkal
              </p>
            </div>
          </div>

          {/* Action Controls */}
          <div className="layer-3d-front flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleToggleTracking}
              className="press btn-sheen inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary-deep"
            >
              {trackingState === "tracking" ? <Pause className="size-4" /> : <Play className="size-4" />}
              <span>
                {trackingState === "tracking"
                  ? "Jeda Pelacakan"
                  : trackingState === "paused"
                    ? "Lanjutkan"
                    : "Mulai Lacak GPS"}
              </span>
            </button>

            {(elapsedSec > 0 || routePoints.length > 0) && (
              <>
                <button
                  type="button"
                  onClick={handleSaveWorkout}
                  className="press inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-gold px-4 py-2.5 text-sm font-bold text-primary-deep hover:brightness-105"
                >
                  <CheckCircle2 className="size-4" />
                  <span>Simpan Rute</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="press inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold hover:bg-muted"
                >
                  <RotateCcw className="size-4" />
                  <span>Reset</span>
                </button>
              </>
            )}

            {savedNotice && (
              <span className="text-xs font-semibold text-primary">{savedNotice}</span>
            )}
          </div>
        </div>
      </div>

      {/* Saved GPS Workout History */}
      <div className="card-elegant p-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-bold">Riwayat Aktivitas GPS</h3>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setHistory([])}
              className="press inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              <Trash2 className="size-3.5" />
              <span>Bersihkan</span>
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Belum ada rute tersimpan. Tekan <strong>Mulai Lacak GPS</strong> untuk merekam aktivitas Anda secara langsung.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {history.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="text-sm font-bold">
                    {item.sportType} · {item.date}
                  </p>
                  <p className="text-xs tabular-nums text-muted-foreground">
                    Durasi {formatDuration(item.durationSec)} · {item.pointsCount} titik GPS
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-sm font-bold text-primary">{item.distanceKm.toFixed(2)} km</p>
                  <p className="text-xs text-muted-foreground">{item.calories} kkal</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
