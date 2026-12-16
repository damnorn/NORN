import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Salad,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { usePreferences } from "@/src/hooks/usePreferences";
import { SkeletonShimmerBlock } from "@/src/components/SkeletonShimmer";

export interface AnalyzedMealEntry {
  id: string;
  name: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  halal: string;
  halalReason: string;
  note: string;
  ingredients: string[];
  imagePreview?: string;
  createdAt: number;
}

const DEFAULT_MEALS: AnalyzedMealEntry[] = [
  {
    id: "seed-1",
    name: "Nasi Kebuli Ayam",
    kcal: 540,
    protein: 28,
    carbs: 62,
    fat: 18,
    halal: "Halal Toyyib",
    halalReason: "Bahan utama ayam, beras basmati, dan rempah alami tanpa campuran non-halal.",
    note: "Seimbangkan dengan lalapan segar dan air putih.",
    ingredients: ["Beras Basmati", "Daging Ayam", "Minyak Samin", "Rempah"],
    createdAt: Date.now() - 3600_000,
  },
  {
    id: "seed-2",
    name: "Kurma Ajwa & Susu",
    kcal: 245,
    protein: 9,
    carbs: 44,
    fat: 4,
    halal: "Halal Toyyib",
    halalReason: "Buah kurma murni dan susu segar halal alami.",
    note: "Sesuai sunnah berbuka atau sarapan ringan berenergi.",
    ingredients: ["Kurma Ajwa", "Susu Segar"],
    createdAt: Date.now() - 7200_000,
  },
];

async function compressImageToBase64(
  source: File | HTMLVideoElement,
): Promise<{ dataUrl: string; base64: string; mimeType: "image/jpeg" }> {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak didukung peramban.");

  let srcW = 0;
  let srcH = 0;
  let drawTarget: CanvasImageSource;

  if (source instanceof HTMLVideoElement) {
    srcW = source.videoWidth || 1280;
    srcH = source.videoHeight || 720;
    drawTarget = source;
  } else {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const url = URL.createObjectURL(source);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(url);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Gagal membaca file gambar."));
      };
      image.src = url;
    });
    srcW = img.naturalWidth || 1024;
    srcH = img.naturalHeight || 768;
    drawTarget = img;
  }

  const maxSide = 1024;
  const scale = Math.min(1, maxSide / Math.max(srcW, srcH));
  canvas.width = Math.max(1, Math.round(srcW * scale));
  canvas.height = Math.max(1, Math.round(srcH * scale));
  ctx.drawImage(drawTarget, 0, 0, canvas.width, canvas.height);

  const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
  const base64 = dataUrl.split(",")[1] || "";
  return { dataUrl, base64, mimeType: "image/jpeg" };
}

export function GiziAiAnalyzer() {
  const { language, t } = usePreferences();

  const [meals, setMeals] = useState<AnalyzedMealEntry[]>(() => {
    try {
      const saved = localStorage.getItem("devvidu_meals_v1");
      return saved ? (JSON.parse(saved) as AnalyzedMealEntry[]) : DEFAULT_MEALS;
    } catch {
      return DEFAULT_MEALS;
    }
  });

  const [foodQuery, setFoodQuery] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [pendingPhoto, setPendingPhoto] = useState<{
    dataUrl: string;
    base64: string;
    mimeType: "image/jpeg";
  } | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState("");

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      // Strip inline preview thumbnails if list grows large to avoid localStorage quota pressure
      const trimmed = meals.slice(0, 12).map((m, idx) => ({
        ...m,
        imagePreview: idx < 4 ? m.imagePreview : undefined,
      }));
      localStorage.setItem("devvidu_meals_v1", JSON.stringify(trimmed));
      window.dispatchEvent(new Event("devvidu-data-updated"));
    } catch {
      // Ignore storage quota errors
    }
  }, [meals]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleOpenCamera = async () => {
    setCameraError("");
    setAnalyzeError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(t.gizi.cameraDenied);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCameraError(t.gizi.cameraDenied);
      setCameraOpen(false);
    }
  };

  const handleCaptureFromCamera = async () => {
    if (!videoRef.current) return;
    try {
      const compressed = await compressImageToBase64(videoRef.current);
      setPendingPhoto(compressed);
      stopCamera();
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : t.gizi.cameraDenied);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setAnalyzeError("");
    setCameraError("");
    try {
      const compressed = await compressImageToBase64(file);
      setPendingPhoto(compressed);
      stopCamera();
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : "Gagal memproses foto.");
    }
  };

  const runAnalysis = async (opts: { withPhoto: boolean }) => {
    setAnalyzeError("");
    const description = foodQuery.trim();
    if (!opts.withPhoto && !description) return;
    if (opts.withPhoto && !pendingPhoto) return;

    setAnalyzing(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 28000);

    try {
      const res = await fetch("/api/analyze-food", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          imageBase64: opts.withPhoto ? pendingPhoto?.base64 : undefined,
          mimeType: opts.withPhoto ? pendingPhoto?.mimeType : undefined,
          description: description || undefined,
          language,
        }),
      });

      const rawText = await res.text();
      let payload: {
        error?: string;
        foodName?: string;
        estimatedKcal?: number;
        proteinGrams?: number;
        carbsGrams?: number;
        fatGrams?: number;
        halalStatus?: string;
        halalReason?: string;
        sunnahAdvice?: string;
        detectedIngredients?: string[];
      } = {};

      try {
        payload = JSON.parse(rawText) as typeof payload;
      } catch {
        throw new Error(
          res.ok
            ? "Format respons AI tidak valid. Silakan coba lagi."
            : `Server sedang sibuk (${res.status}). Silakan coba lagi.`,
        );
      }

      if (!res.ok) {
        throw new Error(payload.error || `Gagal menganalisis (${res.status}).`);
      }

      const newEntry: AnalyzedMealEntry = {
        id: `${Date.now()}`,
        name: payload.foodName || description || "Hidangan Terpindai",
        kcal: Math.round(Number(payload.estimatedKcal) || 0),
        protein: Math.round(Number(payload.proteinGrams) || 0),
        carbs: Math.round(Number(payload.carbsGrams) || 0),
        fat: Math.round(Number(payload.fatGrams) || 0),
        halal: payload.halalStatus || "Perlu Cek Bahan",
        halalReason: payload.halalReason || "",
        note: payload.sunnahAdvice || "",
        ingredients: Array.isArray(payload.detectedIngredients)
          ? payload.detectedIngredients.slice(0, 6)
          : [],
        imagePreview: opts.withPhoto ? pendingPhoto?.dataUrl : undefined,
        createdAt: Date.now(),
      };

      setMeals((prev) => [newEntry, ...prev]);
      setFoodQuery("");
      if (opts.withPhoto) {
        setPendingPhoto(null);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setAnalyzeError("Waktu tunggu analisis habis. Silakan coba lagi.");
      } else {
        setAnalyzeError(
          err instanceof Error ? err.message : "Gagal menghubungkan ke layanan Gizi AI.",
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setAnalyzing(false);
    }
  };

  const handleTextSubmit = (e: FormEvent) => {
    e.preventDefault();
    runAnalysis({ withPhoto: !!pendingPhoto });
  };

  return (
    <div className="space-y-6">
      {/* Scanner & Camera Card */}
      <div className="card-elegant space-y-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-extrabold text-foreground sm:text-xl">
              {t.gizi.title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {t.gizi.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!cameraOpen ? (
              <button
                type="button"
                onClick={handleOpenCamera}
                className="press btn-sheen inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground hover:bg-primary-deep"
              >
                <Camera className="size-4 shrink-0" />
                <span>{t.gizi.openCamera}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="press inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-border bg-background px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-muted"
              >
                <X className="size-4 shrink-0" />
                <span>{t.gizi.closeCamera}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="press inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-border bg-background px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-muted"
            >
              <ImagePlus className="size-4 shrink-0 text-primary" />
              <span>{t.gizi.uploadPhoto}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        </div>

        {/* Camera Error Notice */}
        {cameraError && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-200">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <p>{cameraError}</p>
          </div>
        )}

        {/* Live Camera Viewfinder */}
        {cameraOpen && (
          <div className="relative overflow-hidden rounded-2xl border border-border bg-black">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="max-h-80 w-full object-cover"
            />
            <div className="flex items-center justify-center gap-3 bg-black/70 p-3 backdrop-blur-xs">
              <button
                type="button"
                onClick={handleCaptureFromCamera}
                className="press inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-xs font-extrabold text-primary-deep shadow-lg"
              >
                <Camera className="size-4" />
                <span>{t.gizi.capturePhoto}</span>
              </button>
            </div>
          </div>
        )}

        {/* Captured / Uploaded Photo Preview */}
        {pendingPhoto && (
          <div className="flex flex-col gap-4 rounded-2xl border border-border bg-background p-4 sm:flex-row sm:items-center">
            <img
              src={pendingPhoto.dataUrl}
              alt={t.gizi.photoPreviewTitle}
              referrerPolicy="no-referrer"
              className="h-36 w-full rounded-xl object-cover sm:w-48"
            />
            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-sm font-bold text-foreground">
                  {t.gizi.photoPreviewTitle}
                </p>
                <button
                  type="button"
                  onClick={() => setPendingPhoto(null)}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  <Trash2 className="size-3.5" />
                  <span>{t.gizi.removePhoto}</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={() => runAnalysis({ withPhoto: true })}
                  className="press btn-sheen inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground hover:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      <span>{t.gizi.analyzing}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="size-4" />
                      <span>{t.gizi.analyzePhoto}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Text / Optional Note Analysis Form */}
        <form onSubmit={handleTextSubmit} className="flex flex-wrap gap-3">
          <input
            type="text"
            value={foodQuery}
            onChange={(e) => setFoodQuery(e.target.value)}
            placeholder={t.gizi.foodPlaceholder}
            className="min-w-52 flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary"
          />
          <button
            type="submit"
            disabled={analyzing || (!foodQuery.trim() && !pendingPhoto)}
            className="press inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-50"
          >
            {analyzing ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>{t.gizi.analyzing}</span>
              </>
            ) : (
              <>
                <Salad className="size-4" />
                <span>{pendingPhoto ? t.gizi.analyzePhoto : t.gizi.analyzeTextBtn}</span>
              </>
            )}
          </button>
        </form>

        {/* AI Error Feedback */}
        {analyzeError && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <p>{analyzeError}</p>
          </div>
        )}

        {analyzing && (
          <div className="space-y-3 rounded-2xl border border-border bg-white p-5 shadow-xs dark:bg-[#0d221b]">
            <div className="flex items-center gap-2.5 text-xs font-semibold text-primary">
              <Loader2 className="size-4 shrink-0 animate-spin" />
              <span>{t.gizi.analyzing}</span>
            </div>
            <SkeletonShimmerBlock className="h-16 w-full" />
            <SkeletonShimmerBlock className="h-24 w-full" />
          </div>
        )}
      </div>

      {/* Meal Analysis Cards */}
      {meals.length === 0 ? (
        <div className="card-elegant p-8 text-center text-sm text-muted-foreground">
          {t.gizi.emptyHistory}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {meals.map((meal) => {
            const isCaution = /syubhat|hindari|perlu|check|avoid/i.test(meal.halal);
            return (
              <div key={meal.id} className="card-elegant flex flex-col justify-between gap-4 p-5">
                <div className="space-y-3">
                  {meal.imagePreview && (
                    <img
                      src={meal.imagePreview}
                      alt={meal.name}
                      referrerPolicy="no-referrer"
                      className="h-40 w-full rounded-xl object-cover"
                    />
                  )}

                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-foreground">{meal.name}</h3>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 text-xs font-bold ${
                        isCaution
                          ? "text-amber-700 dark:text-amber-300"
                          : "text-emerald-700 dark:text-emerald-300"
                      }`}
                    >
                      {isCaution ? (
                        <ShieldAlert className="size-3.5" />
                      ) : (
                        <CheckCircle2 className="size-3.5" />
                      )}
                      <span>{meal.halal}</span>
                    </span>
                  </div>

                  {/* Clean tabular nutrition row */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums text-muted-foreground">
                    <span>
                      <strong className="text-foreground">{meal.kcal}</strong> kkal
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.gizi.protein} <strong className="text-foreground">{meal.protein}g</strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.gizi.carbs} <strong className="text-foreground">{meal.carbs}g</strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.gizi.fat} <strong className="text-foreground">{meal.fat}g</strong>
                    </span>
                  </div>

                  {meal.ingredients.length > 0 && (
                    <p className="text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">{t.gizi.ingredients}: </span>
                      {meal.ingredients.join(" · ")}
                    </p>
                  )}

                  {meal.halalReason && (
                    <p className="text-xs leading-relaxed text-foreground/90">{meal.halalReason}</p>
                  )}
                </div>

                {meal.note && (
                  <p className="border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
                    <span className="font-semibold text-primary">{t.gizi.sunnahTip}: </span>
                    {meal.note}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
