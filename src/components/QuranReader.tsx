import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ListFilter,
  Pause,
  Play,
  RefreshCw,
  Search,
  Volume2,
} from "lucide-react";

type BrowseMode = "juz" | "surah";
type DisplayMode = "arti" | "full";
type ArabicSize = "md" | "lg" | "xl";

export interface SurahSummary {
  nomor: number;
  nama: string;
  namaLatin: string;
  jumlahAyat: number;
  tempatTurun: string;
  arti: string;
}

interface UnifiedAyah {
  surahNomor: number;
  surahNama: string;
  surahNamaLatin: string;
  surahArti?: string;
  nomorAyat: number;
  teksArab: string;
  teksLatin?: string;
  teksIndonesia: string;
  audioMap?: Record<string, string>;
  juz?: number;
  page?: number;
}

interface QuranBookmark {
  mode: BrowseMode;
  surahNomor: number;
  surahNamaLatin: string;
  juzNomor?: number;
  ayatNomor: number;
}

const QARIS: { id: string; name: string }[] = [
  { id: "05", name: "Syaikh Misyari Rasyid Al-Afasi" },
  { id: "03", name: "Syaikh Abdurrahman As-Sudais" },
  { id: "01", name: "Syaikh Abdullah Al-Juhany" },
  { id: "02", name: "Syaikh Abdul Muhsin Al-Qasim" },
  { id: "04", name: "Syaikh Ibrahim Al-Dossari" },
  { id: "06", name: "Syaikh Yasser Al-Dosari" },
];

const JUZ_DESCRIPTIONS: Record<number, string> = {
  1: "Al-Fatihah 1 – Al-Baqarah 141",
  2: "Al-Baqarah 142 – 252",
  3: "Al-Baqarah 253 – Ali 'Imran 92",
  4: "Ali 'Imran 93 – An-Nisa' 23",
  5: "An-Nisa' 24 – 147",
  6: "An-Nisa' 148 – Al-Ma'idah 81",
  7: "Al-Ma'idah 82 – Al-An'am 110",
  8: "Al-An'am 111 – Al-A'raf 87",
  9: "Al-A'raf 88 – Al-Anfal 40",
  10: "Al-Anfal 41 – At-Taubah 92",
  11: "At-Taubah 93 – Hud 5",
  12: "Hud 6 – Yusuf 52",
  13: "Yusuf 53 – Ibrahim 52",
  14: "Al-Hijr 1 – An-Nahl 128",
  15: "Al-Isra' 1 – Al-Kahf 74",
  16: "Al-Kahf 75 – Taha 135",
  17: "Al-Anbiya' 1 – Al-Hajj 78",
  18: "Al-Mu'minun 1 – Al-Furqan 20",
  19: "Al-Furqan 21 – An-Naml 55",
  20: "An-Naml 56 – Al-'Ankabut 45",
  21: "Al-'Ankabut 46 – Al-Ahzab 30",
  22: "Al-Ahzab 31 – Yasin 27",
  23: "Yasin 28 – Az-Zumar 31",
  24: "Az-Zumar 32 – Fussilat 46",
  25: "Fussilat 47 – Al-Jasiyah 37",
  26: "Al-Ahqaf 1 – Az-Zariyat 30",
  27: "Az-Zariyat 31 – Al-Hadid 29",
  28: "Al-Mujadilah 1 – At-Tahrim 12",
  29: "Al-Mulk 1 – Al-Mursalat 50",
  30: "An-Naba' 1 – An-Nas 6",
};

const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

function toArabicIndic(num: number): string {
  return String(num)
    .split("")
    .map((d) => ARABIC_DIGITS[Number(d)] ?? d)
    .join("");
}

function stripBom(text: string): string {
  return text.replace(/^\uFEFF/, "").trim();
}

const UTHMANI_BISMILLAH = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";

function cleanUthmaniAyah(text: string, surahNomor: number, nomorAyat: number): string {
  const cleaned = stripBom(text);
  if (surahNomor !== 1 && surahNomor !== 9 && nomorAyat === 1 && cleaned.startsWith(UTHMANI_BISMILLAH)) {
    return cleaned.slice(UTHMANI_BISMILLAH.length).trim();
  }
  return cleaned;
}

interface TajwidInfo {
  colorClass: string;
  rule: string;
}

function classifyWordTajwid(word: string): TajwidInfo {
  if (/[\u0646\u0645]\u0651/.test(word) || /[\u0646\u0645]\u064E?\u0651/.test(word)) {
    return {
      colorClass: "text-rose-700 dark:text-rose-300",
      rule: "Ghunnah Musyaddadah — Nun atau Mim bertasydid ditahan berdengung selama 2 harakat.",
    };
  }
  if (/[\u0642\u0637\u0628\u062C\u062F]\u0652/.test(word)) {
    return {
      colorClass: "text-amber-700 dark:text-amber-300",
      rule: "Qalqalah — Huruf ق ط ب ج د berharakat sukun dibaca memantul jelas.",
    };
  }
  if (/[\u0653\u0622\u0670]/.test(word)) {
    return {
      colorClass: "text-emerald-700 dark:text-emerald-300",
      rule: "Mad — Bacaan dipanjangkan 2 hingga 5/6 harakat sesuai kaidah mad thabi'i atau far'i.",
    };
  }
  if (/[\u064B\u064C\u064D]/.test(word) || /\u0646\u0652/.test(word)) {
    return {
      colorClass: "text-sky-700 dark:text-sky-300",
      rule: "Hukum Nun Sukun / Tanwin — Perhatikan kejelasan (Idzhar), peleburan (Idgham), atau dengung (Ikhfa).",
    };
  }
  if (/\u0627\u0644[\u062A\u062B\u062F\u0630\u0631\u0632\u0633\u0634\u0635\u0636\u0637\u0638\u0644\u0646]/.test(word)) {
    return {
      colorClass: "text-teal-700 dark:text-teal-300",
      rule: "Alif Lam Syamsiyah — Huruf Lam melebur langsung ke huruf Syamsiyah bertasydid.",
    };
  }
  return {
    colorClass: "text-foreground",
    rule: "Bacaan Dasar — Ucapkan sesuai makhraj dan sifat huruf dengan tartil.",
  };
}

export function QuranReader() {
  const [browseMode, setBrowseMode] = useState<BrowseMode>("surah");
  const [displayMode, setDisplayMode] = useState<DisplayMode>("arti");
  const [arabicSize, setArabicSize] = useState<ArabicSize>("lg");
  const [tajwidOn, setTajwidOn] = useState(true);
  const [showLatin, setShowLatin] = useState(false);

  const [selectedJuz, setSelectedJuz] = useState<number>(30);
  const [selectedSurahNum, setSelectedSurahNum] = useState<number>(1);
  const [surahQuery, setSurahQuery] = useState("");
  const [surahPickerOpen, setSurahPickerOpen] = useState(false);

  const [surahs, setSurahs] = useState<SurahSummary[]>(() => {
    try {
      const cached = localStorage.getItem("devvidu_surahs_index_v1");
      return cached ? (JSON.parse(cached) as SurahSummary[]) : [];
    } catch {
      return [];
    }
  });
  const [surahListLoading, setSurahListLoading] = useState(false);

  const [ayahs, setAyahs] = useState<UnifiedAyah[]>([]);
  const [contentLoading, setContentLoading] = useState(true);
  const [contentError, setContentError] = useState("");

  const [qariId, setQariId] = useState("05");
  const [playingAyahKey, setPlayingAyahKey] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [selectedRule, setSelectedRule] = useState<string>(
    "Ketuk kata Arab berwarna saat mode Tajwid aktif untuk melihat penjelasan hukum bacaannya.",
  );

  const [bookmark, setBookmark] = useState<QuranBookmark>(() => {
    try {
      const raw = localStorage.getItem("devvidu_bookmark_v2");
      if (raw) return JSON.parse(raw) as QuranBookmark;
    } catch {
      // ignore
    }
    return {
      mode: "surah",
      surahNomor: 1,
      surahNamaLatin: "Al-Fatihah",
      ayatNomor: 1,
    };
  });

  const surahCacheRef = useRef<Map<number, UnifiedAyah[]>>(new Map());
  const juzCacheRef = useRef<Map<number, UnifiedAyah[]>>(new Map());
  const surahSectionRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    localStorage.setItem("devvidu_bookmark_v2", JSON.stringify(bookmark));
  }, [bookmark]);

  // Stop audio on unmount or mode change
  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    setPlayingAyahKey(null);
  }, []);

  useEffect(() => {
    return () => stopAudio();
  }, [stopAudio]);

  // Load 114 Surahs index
  useEffect(() => {
    if (surahs.length === 114) return;
    let cancelled = false;
    setSurahListLoading(true);

    (async () => {
      try {
        const res = await fetch("https://equran.id/api/v2/surat");
        if (!res.ok) throw new Error("equran index failed");
        const json = (await res.json()) as {
          data: {
            nomor: number;
            nama: string;
            namaLatin: string;
            jumlahAyat: number;
            tempatTurun: string;
            arti: string;
          }[];
        };
        if (!cancelled && Array.isArray(json.data)) {
          const list: SurahSummary[] = json.data.map((s) => ({
            nomor: s.nomor,
            nama: s.nama,
            namaLatin: s.namaLatin,
            jumlahAyat: s.jumlahAyat,
            tempatTurun: s.tempatTurun,
            arti: s.arti,
          }));
          setSurahs(list);
          localStorage.setItem("devvidu_surahs_index_v1", JSON.stringify(list));
        }
      } catch {
        // Fallback to alquran.cloud surah list
        try {
          const res = await fetch("https://api.alquran.cloud/v1/surah");
          if (!res.ok) throw new Error("alquran.cloud index failed");
          const json = (await res.json()) as {
            data: {
              number: number;
              name: string;
              englishName: string;
              numberOfAyahs: number;
              revelationType: string;
              englishNameTranslation: string;
            }[];
          };
          if (!cancelled && Array.isArray(json.data)) {
            const list: SurahSummary[] = json.data.map((s) => ({
              nomor: s.number,
              nama: s.name,
              namaLatin: s.englishName,
              jumlahAyat: s.numberOfAyahs,
              tempatTurun: s.revelationType === "Meccan" ? "Mekah" : "Madinah",
              arti: s.englishNameTranslation,
            }));
            setSurahs(list);
          }
        } catch {
          // Handled in content error if needed
        }
      } finally {
        if (!cancelled) setSurahListLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [surahs.length]);

  const loadSurah = useCallback(
    async (nomor: number) => {
      stopAudio();
      setContentError("");

      const cached = surahCacheRef.current.get(nomor);
      if (cached) {
        setAyahs(cached);
        setContentLoading(false);
        return;
      }

      setContentLoading(true);
      try {
        const res = await fetch(`https://equran.id/api/v2/surat/${nomor}`);
        if (!res.ok) throw new Error("Gagal memuat surat dari equran.id");
        const json = (await res.json()) as {
          data: {
            nomor: number;
            nama: string;
            namaLatin: string;
            arti: string;
            ayat: {
              nomorAyat: number;
              teksArab: string;
              teksLatin: string;
              teksIndonesia: string;
              audio: Record<string, string>;
            }[];
          };
        };

        const parsed: UnifiedAyah[] = json.data.ayat.map((a) => ({
          surahNomor: json.data.nomor,
          surahNama: json.data.nama,
          surahNamaLatin: json.data.namaLatin,
          surahArti: json.data.arti,
          nomorAyat: a.nomorAyat,
          teksArab: stripBom(a.teksArab),
          teksLatin: a.teksLatin,
          teksIndonesia: a.teksIndonesia,
          audioMap: a.audio,
        }));

        surahCacheRef.current.set(nomor, parsed);
        setAyahs(parsed);
      } catch {
        // Fallback to api.alquran.cloud
        try {
          const [arRes, idRes] = await Promise.all([
            fetch(`https://api.alquran.cloud/v1/surah/${nomor}/quran-uthmani`),
            fetch(`https://api.alquran.cloud/v1/surah/${nomor}/id.indonesian`),
          ]);
          if (!arRes.ok || !idRes.ok) throw new Error("Fallback surat gagal");
          const arJson = (await arRes.json()) as {
            data: {
              number: number;
              name: string;
              englishName: string;
              ayahs: { numberInSurah: number; text: string; juz: number; page: number }[];
            };
          };
          const idJson = (await idRes.json()) as {
            data: { ayahs: { numberInSurah: number; text: string }[] };
          };

          const parsed: UnifiedAyah[] = arJson.data.ayahs.map((a, idx) => ({
            surahNomor: arJson.data.number,
            surahNama: arJson.data.name,
            surahNamaLatin: arJson.data.englishName,
            nomorAyat: a.numberInSurah,
            teksArab: cleanUthmaniAyah(a.text, arJson.data.number, a.numberInSurah),
            teksIndonesia: idJson.data.ayahs[idx]?.text ?? "",
            juz: a.juz,
            page: a.page,
          }));

          surahCacheRef.current.set(nomor, parsed);
          setAyahs(parsed);
        } catch {
          setContentError("Tidak dapat memuat teks Al-Qur'an. Periksa koneksi internet Anda lalu coba lagi.");
        }
      } finally {
        setContentLoading(false);
      }
    },
    [stopAudio],
  );

  const loadJuz = useCallback(
    async (juzNum: number) => {
      stopAudio();
      setContentError("");

      const cached = juzCacheRef.current.get(juzNum);
      if (cached) {
        setAyahs(cached);
        setContentLoading(false);
        return;
      }

      setContentLoading(true);
      try {
        const [arRes, idRes] = await Promise.all([
          fetch(`https://api.alquran.cloud/v1/juz/${juzNum}/quran-uthmani`),
          fetch(`https://api.alquran.cloud/v1/juz/${juzNum}/id.indonesian`),
        ]);
        if (!arRes.ok || !idRes.ok) throw new Error("Gagal memuat Juz");

        const arJson = (await arRes.json()) as {
          data: {
            number: number;
            ayahs: {
              numberInSurah: number;
              text: string;
              juz: number;
              page: number;
              surah: { number: number; name: string; englishName: string };
            }[];
          };
        };
        const idJson = (await idRes.json()) as {
          data: { ayahs: { text: string }[] };
        };

        const parsed: UnifiedAyah[] = arJson.data.ayahs.map((a, idx) => {
          const meta = surahs.find((s) => s.nomor === a.surah.number);
          return {
            surahNomor: a.surah.number,
            surahNama: a.surah.name,
            surahNamaLatin: meta?.namaLatin ?? a.surah.englishName,
            surahArti: meta?.arti,
            nomorAyat: a.numberInSurah,
            teksArab: cleanUthmaniAyah(a.text, a.surah.number, a.numberInSurah),
            teksIndonesia: idJson.data.ayahs[idx]?.text ?? "",
            juz: a.juz,
            page: a.page,
          };
        });

        juzCacheRef.current.set(juzNum, parsed);
        setAyahs(parsed);
      } catch {
        setContentError(`Gagal memuat Juz ${juzNum}. Periksa koneksi internet Anda lalu coba lagi.`);
      } finally {
        setContentLoading(false);
      }
    },
    [stopAudio, surahs],
  );

  useEffect(() => {
    if (browseMode === "surah") {
      loadSurah(selectedSurahNum);
    } else {
      loadJuz(selectedJuz);
    }
  }, [browseMode, selectedSurahNum, selectedJuz, loadSurah, loadJuz]);

  const currentSurahMeta = useMemo(
    () => surahs.find((s) => s.nomor === selectedSurahNum),
    [surahs, selectedSurahNum],
  );

  const filteredSurahs = useMemo(() => {
    const q = surahQuery.trim().toLowerCase();
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        s.namaLatin.toLowerCase().includes(q) ||
        s.arti.toLowerCase().includes(q) ||
        String(s.nomor) === q,
    );
  }, [surahs, surahQuery]);

  // Group ayahs by Surah so Juz view has clear Surah headers & continuous Mushaf blocks
  const groupedBySurah = useMemo(() => {
    const groups: {
      surahNomor: number;
      surahNama: string;
      surahNamaLatin: string;
      surahArti?: string;
      ayahs: UnifiedAyah[];
    }[] = [];

    for (const item of ayahs) {
      const last = groups[groups.length - 1];
      if (!last || last.surahNomor !== item.surahNomor) {
        groups.push({
          surahNomor: item.surahNomor,
          surahNama: item.surahNama,
          surahNamaLatin: item.surahNamaLatin,
          surahArti: item.surahArti,
          ayahs: [item],
        });
      } else {
        last.ayahs.push(item);
      }
    }
    return groups;
  }, [ayahs]);

  const arabicTextClass =
    arabicSize === "xl"
      ? "text-3xl sm:text-[2.15rem] leading-[2.35]"
      : arabicSize === "lg"
        ? "text-2xl sm:text-[1.75rem] leading-[2.25]"
        : "text-xl sm:text-2xl leading-[2.1]";

  const handleTogglePlayAyah = (ayah: UnifiedAyah, nextIndex: number) => {
    const key = `${ayah.surahNomor}:${ayah.nomorAyat}`;
    if (playingAyahKey === key) {
      stopAudio();
      return;
    }

    const url = ayah.audioMap?.[qariId] || ayah.audioMap?.["05"];
    if (!url) return;

    stopAudio();
    const audio = new Audio(url);
    audioRef.current = audio;
    setPlayingAyahKey(key);

    audio.onended = () => {
      const nextAyah = ayahs[nextIndex];
      if (nextAyah) {
        handleTogglePlayAyah(nextAyah, nextIndex + 1);
      } else {
        setPlayingAyahKey(null);
      }
    };
    audio.onerror = () => {
      setPlayingAyahKey(null);
    };
    audio.play().catch(() => {
      setPlayingAyahKey(null);
    });
  };

  const handleJumpBookmark = () => {
    setBrowseMode(bookmark.mode);
    if (bookmark.mode === "juz" && bookmark.juzNomor) {
      setSelectedJuz(bookmark.juzNomor);
    } else {
      setSelectedSurahNum(bookmark.surahNomor);
    }
  };

  const renderArabicTokens = (text: string) => {
    const words = text.split(/\s+/).filter(Boolean);
    if (!tajwidOn) {
      return <span>{text}</span>;
    }
    return words.map((word, idx) => {
      const info = classifyWordTajwid(word);
      return (
        <button
          key={`${idx}-${word}`}
          type="button"
          onClick={() => setSelectedRule(info.rule)}
          className={`inline cursor-pointer rounded px-0.5 transition-colors hover:bg-primary/10 ${info.colorClass}`}
        >
          {word}{" "}
        </button>
      );
    });
  };

  return (
    <div className="space-y-5">
      {/* Top Control Panel */}
      <div className="card-elegant space-y-4 p-5 sm:p-6">
        {/* Header + Bookmark Action */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">
              Terakhir Baca: <span className="font-semibold text-foreground">{bookmark.surahNamaLatin}</span>
              {" · "}Ayat {bookmark.ayatNomor}
              {bookmark.mode === "juz" && bookmark.juzNomor ? ` · Juz ${bookmark.juzNomor}` : ""}
            </p>
            <h2 className="mt-1 font-display text-xl font-extrabold sm:text-2xl">
              {browseMode === "juz"
                ? `Al-Qur'an Juz ${selectedJuz} dari 30`
                : currentSurahMeta
                  ? `${currentSurahMeta.nomor}. QS. ${currentSurahMeta.namaLatin} · ${currentSurahMeta.arti}`
                  : `Al-Qur'an 114 Surat · Surat ke-${selectedSurahNum}`}
            </h2>
            {browseMode === "juz" ? (
              <p className="mt-0.5 text-xs text-muted-foreground">{JUZ_DESCRIPTIONS[selectedJuz]}</p>
            ) : currentSurahMeta ? (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {currentSurahMeta.tempatTurun} · <span className="tabular-nums">{currentSurahMeta.jumlahAyat}</span> Ayat
              </p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={handleJumpBookmark}
            className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-muted"
          >
            <Bookmark className="size-3.5 text-primary" />
            <span>Buka Penanda</span>
          </button>
        </div>

        {/* Navigation Mode + Ayat/Arti Mode + Tajwid/Ukuran Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Browse Mode: Per Juz (1-30) vs Per Surat (1-114) */}
            <div className="flex items-center gap-1 rounded-xl bg-muted p-1" role="tablist" aria-label="Mode pilih Al-Qur'an">
              <button
                type="button"
                role="tab"
                aria-selected={browseMode === "juz"}
                onClick={() => setBrowseMode("juz")}
                className={`press cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  browseMode === "juz"
                    ? "bg-white text-primary shadow-xs dark:bg-[#0d221b] dark:text-gold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Juz 1 – 30
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={browseMode === "surah"}
                onClick={() => setBrowseMode("surah")}
                className={`press cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  browseMode === "surah"
                    ? "bg-white text-primary shadow-xs dark:bg-[#0d221b] dark:text-gold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                114 Surat
              </button>
            </div>

            {/* Display Mode: Ada Artinya vs Full Ayat */}
            <div className="flex items-center gap-1 rounded-xl bg-muted p-1" role="tablist" aria-label="Mode tampilan ayat">
              <button
                type="button"
                role="tab"
                aria-selected={displayMode === "arti"}
                onClick={() => setDisplayMode("arti")}
                className={`press cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  displayMode === "arti"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Ayat + Arti
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={displayMode === "full"}
                onClick={() => setDisplayMode("full")}
                className={`press cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  displayMode === "full"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Full Ayat (Mushaf)
              </button>
            </div>
          </div>

          {/* Tajwid, Latin & Font Size Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTajwidOn((t) => !t)}
              className={`press cursor-pointer whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                tajwidOn
                  ? "border-primary/40 bg-primary-container text-primary-container-foreground"
                  : "border-border bg-background text-foreground hover:bg-muted"
              }`}
            >
              Tajwid: {tajwidOn ? "Aktif" : "Nonaktif"}
            </button>

            {displayMode === "arti" && browseMode === "surah" && (
              <button
                type="button"
                onClick={() => setShowLatin((l) => !l)}
                className={`press cursor-pointer whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  showLatin
                    ? "border-primary/40 bg-primary-container text-primary-container-foreground"
                    : "border-border bg-background text-foreground hover:bg-muted"
                }`}
              >
                Latin: {showLatin ? "Tampil" : "Sembunyi"}
              </button>
            )}

            <select
              aria-label="Ukuran teks Arab"
              value={arabicSize}
              onChange={(e) => setArabicSize(e.target.value as ArabicSize)}
              className="cursor-pointer rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-semibold text-foreground"
            >
              <option value="md">Arab: Sedang</option>
              <option value="lg">Arab: Besar</option>
              <option value="xl">Arab: Ekstra</option>
            </select>
          </div>
        </div>

        {/* Selector Area: Juz 1-30 Grid/Dropdown OR Surah Picker */}
        {browseMode === "juz" ? (
          <div className="space-y-3 border-t border-border pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label htmlFor="juz-select" className="text-xs font-semibold text-muted-foreground">
                  Pilih Juz:
                </label>
                <select
                  id="juz-select"
                  value={selectedJuz}
                  onChange={(e) => setSelectedJuz(Number(e.target.value))}
                  className="cursor-pointer rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground"
                >
                  {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => (
                    <option key={j} value={j}>
                      Juz {j} — {JUZ_DESCRIPTIONS[j]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={selectedJuz <= 1}
                  onClick={() => setSelectedJuz((j) => Math.max(1, j - 1))}
                  className="press inline-flex cursor-pointer items-center gap-1 rounded-xl border border-border px-2.5 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="size-3.5" />
                  <span>Juz {Math.max(1, selectedJuz - 1)}</span>
                </button>
                <button
                  type="button"
                  disabled={selectedJuz >= 30}
                  onClick={() => setSelectedJuz((j) => Math.min(30, j + 1))}
                  className="press inline-flex cursor-pointer items-center gap-1 rounded-xl border border-border px-2.5 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span>Juz {Math.min(30, selectedJuz + 1)}</span>
                  <ChevronRight className="size-3.5" />
                </button>
              </div>
            </div>

            {/* Quick 1-30 Juz Strip */}
            <div className="grid grid-cols-10 gap-1.5 sm:grid-cols-15">
              {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => {
                const active = selectedJuz === j;
                return (
                  <button
                    key={j}
                    type="button"
                    onClick={() => setSelectedJuz(j)}
                    className={`press cursor-pointer rounded-lg py-1.5 text-xs font-bold tabular-nums transition-colors ${
                      active
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "border border-border bg-background text-foreground hover:bg-muted"
                    }`}
                  >
                    {j}
                  </button>
                );
              })}
            </div>

            {/* Surahs inside this Juz */}
            {groupedBySurah.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-xs">
                <span className="font-semibold text-muted-foreground">Surat di Juz {selectedJuz}:</span>
                {groupedBySurah.map((g, idx) => (
                  <button
                    key={g.surahNomor}
                    type="button"
                    onClick={() =>
                      surahSectionRefs.current[g.surahNomor]?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      })
                    }
                    className="cursor-pointer font-semibold text-primary hover:underline"
                  >
                    {g.surahNomor}. {g.surahNamaLatin}
                    {idx < groupedBySurah.length - 1 ? " ·" : ""}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3 border-t border-border pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                <select
                  aria-label="Pilih Surat Al-Qur'an"
                  value={selectedSurahNum}
                  onChange={(e) => setSelectedSurahNum(Number(e.target.value))}
                  className="min-w-56 flex-1 cursor-pointer rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground sm:max-w-xs"
                >
                  {surahs.length > 0 ? (
                    surahs.map((s) => (
                      <option key={s.nomor} value={s.nomor}>
                        {s.nomor}. {s.namaLatin} ({s.arti}) — {s.jumlahAyat} ayat
                      </option>
                    ))
                  ) : (
                    <option value={1}>1. Al-Fatihah (Pembukaan)</option>
                  )}
                </select>

                <button
                  type="button"
                  onClick={() => setSurahPickerOpen((o) => !o)}
                  className="press inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold hover:bg-muted"
                >
                  <ListFilter className="size-3.5 text-primary" />
                  <span>{surahPickerOpen ? "Tutup Daftar 114 Surat" : "Cari 114 Surat"}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Pilih Qari Murottal"
                  value={qariId}
                  onChange={(e) => {
                    setQariId(e.target.value);
                    stopAudio();
                  }}
                  className="cursor-pointer rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-semibold text-foreground"
                >
                  {QARIS.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.name}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={selectedSurahNum <= 1}
                    onClick={() => setSelectedSurahNum((n) => Math.max(1, n - 1))}
                    aria-label="Surat sebelumnya"
                    className="press inline-flex size-8 cursor-pointer items-center justify-center rounded-xl border border-border disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    disabled={selectedSurahNum >= 114}
                    onClick={() => setSelectedSurahNum((n) => Math.min(114, n + 1))}
                    aria-label="Surat selanjutnya"
                    className="press inline-flex size-8 cursor-pointer items-center justify-center rounded-xl border border-border disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Expandable Searchable 114 Surah Grid */}
            {surahPickerOpen && (
              <div className="space-y-3 rounded-2xl border border-border bg-background p-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={surahQuery}
                    onChange={(e) => setSurahQuery(e.target.value)}
                    placeholder="Cari nama surat, arti, atau nomor (1–114)..."
                    className="w-full rounded-xl border border-border bg-white py-2 pr-3 pl-9 text-xs text-foreground outline-none focus:border-primary dark:bg-[#0d221b]"
                  />
                </div>

                {surahListLoading ? (
                  <p className="py-4 text-center text-xs text-muted-foreground">Memuat daftar 114 surat...</p>
                ) : (
                  <div className="grid max-h-72 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredSurahs.map((s) => {
                      const active = s.nomor === selectedSurahNum;
                      return (
                        <button
                          key={s.nomor}
                          type="button"
                          onClick={() => {
                            setSelectedSurahNum(s.nomor);
                            setSurahPickerOpen(false);
                          }}
                          className={`press flex cursor-pointer items-center justify-between gap-2 rounded-xl border p-3 text-left transition-colors ${
                            active
                              ? "border-primary bg-primary-container/50"
                              : "border-border bg-white hover:border-primary/40 dark:bg-[#0d221b]"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-foreground">
                              <span className="tabular-nums text-primary">{s.nomor}.</span> {s.namaLatin}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {s.arti} · {s.jumlahAyat} ayat
                            </p>
                          </div>
                          <span className="font-arabic shrink-0 text-base font-bold text-primary-deep dark:text-gold">
                            {s.nama}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Tajwid Legend & Interactive Rule Bar */}
      {tajwidOn && (
        <div className="card-elegant flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs">
          <div className="min-w-0 flex-1">
            <span className="font-semibold text-primary">Hukum Tajwid: </span>
            <span className="text-foreground">{selectedRule}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
            <span className="text-rose-700 dark:text-rose-300">Ghunnah</span>
            <span aria-hidden="true" className="text-border">·</span>
            <span className="text-amber-700 dark:text-amber-300">Qalqalah</span>
            <span aria-hidden="true" className="text-border">·</span>
            <span className="text-emerald-700 dark:text-emerald-300">Mad</span>
            <span aria-hidden="true" className="text-border">·</span>
            <span className="text-sky-700 dark:text-sky-300">Nun/Tanwin</span>
            <span aria-hidden="true" className="text-border">·</span>
            <span className="text-teal-700 dark:text-teal-300">Syamsiyah</span>
          </div>
        </div>
      )}

      {/* Main Quran Content Area */}
      {contentLoading ? (
        <div className="card-elegant space-y-5 p-6">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="space-y-3 border-b border-border pb-5 last:border-none last:pb-0">
              <div className="h-3 w-24 animate-pulse rounded bg-muted" />
              <div className="ml-auto h-7 w-4/5 animate-pulse rounded bg-muted" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
            </div>
          ))}
        </div>
      ) : contentError ? (
        <div className="card-elegant flex flex-col items-center justify-center gap-3 p-8 text-center">
          <AlertCircle className="size-8 text-amber-600" />
          <p className="text-sm font-semibold text-foreground">{contentError}</p>
          <button
            type="button"
            onClick={() => (browseMode === "surah" ? loadSurah(selectedSurahNum) : loadJuz(selectedJuz))}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
          >
            <RefreshCw className="size-3.5" />
            <span>Muat Ulang</span>
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedBySurah.map((group) => (
            <div
              key={group.surahNomor}
              ref={(el) => {
                surahSectionRefs.current[group.surahNomor] = el;
              }}
              className="card-elegant overflow-hidden"
            >
              {/* Surah Banner Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-primary-container/35 px-6 py-4">
                <div>
                  <p className="text-xs font-semibold text-primary">
                    Surat ke-{group.surahNomor}
                    {group.surahArti ? ` · ${group.surahArti}` : ""}
                  </p>
                  <h3 className="font-display text-lg font-extrabold text-foreground">
                    {group.surahNamaLatin}
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-arabic text-2xl font-bold text-primary-deep dark:text-gold">
                    {group.surahNama}
                  </span>
                  {browseMode === "juz" && (
                    <button
                      type="button"
                      onClick={() => {
                        setBrowseMode("surah");
                        setSelectedSurahNum(group.surahNomor);
                      }}
                      className="press cursor-pointer whitespace-nowrap rounded-lg border border-border bg-white px-2.5 py-1 text-[11px] font-semibold text-foreground hover:bg-muted dark:bg-[#0d221b]"
                    >
                      Buka Surat Penuh
                    </button>
                  )}
                </div>
              </div>

              {/* Bismillah Divider when opening a new Surah (except Al-Fatihah & At-Taubah) */}
              {group.ayahs[0]?.nomorAyat === 1 && group.surahNomor !== 1 && group.surahNomor !== 9 && (
                <div className="border-b border-border/70 bg-white/80 py-3.5 text-center dark:bg-[#0b1d17]">
                  <p dir="rtl" className="font-arabic text-2xl font-bold text-primary-deep dark:text-gold">
                    بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
                  </p>
                </div>
              )}

              {/* Display Mode 1: Full Ayat (Pure Arabic Mushaf Flow) */}
              {displayMode === "full" ? (
                <div className="p-6 sm:p-8">
                  <div dir="rtl" className={`font-arabic text-right text-foreground ${arabicTextClass}`}>
                    {group.ayahs.map((ayah) => {
                      const isBookmarked =
                        bookmark.surahNomor === ayah.surahNomor && bookmark.ayatNomor === ayah.nomorAyat;
                      return (
                        <span key={`${ayah.surahNomor}-${ayah.nomorAyat}`} className="inline">
                          {renderArabicTokens(ayah.teksArab)}{" "}
                          <button
                            type="button"
                            onClick={() =>
                              setBookmark({
                                mode: browseMode,
                                surahNomor: ayah.surahNomor,
                                surahNamaLatin: ayah.surahNamaLatin,
                                juzNomor: browseMode === "juz" ? selectedJuz : undefined,
                                ayatNomor: ayah.nomorAyat,
                              })
                            }
                            title={`Tandai QS. ${ayah.surahNamaLatin} Ayat ${ayah.nomorAyat} sebagai terakhir baca`}
                            className={`mx-1 inline-flex cursor-pointer items-center justify-center rounded-full px-1.5 text-[0.72em] font-bold transition-colors ${
                              isBookmarked
                                ? "bg-primary text-primary-foreground"
                                : "text-primary hover:bg-primary/10"
                            }`}
                          >
                            ﴿{toArabicIndic(ayah.nomorAyat)}﴾
                          </button>{" "}
                        </span>
                      );
                    })}
                  </div>
                  <p className="mt-5 border-t border-border pt-3 text-xs text-muted-foreground">
                    Mode Full Ayat aktif · Ketuk tanda nomor ayat ﴿١﴾ untuk menandai terakhir baca.
                  </p>
                </div>
              ) : (
                /* Display Mode 2: Ayat + Arti */
                <div className="divide-y divide-border px-6">
                  {group.ayahs.map((ayah) => {
                    const globalIdx = ayahs.findIndex(
                      (item) =>
                        item.surahNomor === ayah.surahNomor && item.nomorAyat === ayah.nomorAyat,
                    );
                    const ayahKey = `${ayah.surahNomor}:${ayah.nomorAyat}`;
                    const isPlaying = playingAyahKey === ayahKey;
                    const isBookmarked =
                      bookmark.surahNomor === ayah.surahNomor && bookmark.ayatNomor === ayah.nomorAyat;

                    return (
                      <div key={ayahKey} className="py-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                            {ayah.surahNamaLatin} · Ayat {ayah.nomorAyat}
                            {ayah.juz ? ` · Juz ${ayah.juz}` : ""}
                          </span>

                          <div className="flex items-center gap-3">
                            {ayah.audioMap && (
                              <button
                                type="button"
                                onClick={() => handleTogglePlayAyah(ayah, globalIdx + 1)}
                                className={`press inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold ${
                                  isPlaying ? "text-primary-deep underline" : "text-primary hover:underline"
                                }`}
                              >
                                {isPlaying ? (
                                  <>
                                    <Pause className="size-3.5" />
                                    <span>Jeda</span>
                                  </>
                                ) : (
                                  <>
                                    <Play className="size-3.5" />
                                    <span>Putar</span>
                                  </>
                                )}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                setBookmark({
                                  mode: browseMode,
                                  surahNomor: ayah.surahNomor,
                                  surahNamaLatin: ayah.surahNamaLatin,
                                  juzNomor: browseMode === "juz" ? selectedJuz : undefined,
                                  ayatNomor: ayah.nomorAyat,
                                })
                              }
                              className={`press inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold ${
                                isBookmarked ? "text-primary-deep" : "text-primary hover:underline"
                              }`}
                            >
                              <Bookmark className={`size-3.5 ${isBookmarked ? "fill-primary" : ""}`} />
                              <span>{isBookmarked ? "Ditandai" : "Tandai Baca"}</span>
                            </button>
                          </div>
                        </div>

                        <p
                          dir="rtl"
                          className={`font-arabic mt-4 text-right font-normal text-foreground ${arabicTextClass}`}
                        >
                          {renderArabicTokens(ayah.teksArab)}{" "}
                          <span className="text-[0.78em] text-primary">
                            ﴿{toArabicIndic(ayah.nomorAyat)}﴾
                          </span>
                        </p>

                        {showLatin && ayah.teksLatin && (
                          <p className="mt-2.5 text-xs italic leading-relaxed text-primary/90">
                            {ayah.teksLatin}
                          </p>
                        )}

                        <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                          {ayah.teksIndonesia}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}

          {/* Bottom Navigation Footer */}
          <div className="card-elegant flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <BookOpen className="size-4 text-primary" />
              <span>
                {browseMode === "juz"
                  ? `Menampilkan Juz ${selectedJuz} dari 30 (${ayahs.length} ayat)`
                  : `QS. ${currentSurahMeta?.namaLatin ?? selectedSurahNum} (${ayahs.length} ayat)`}
              </span>
              {playingAyahKey && (
                <span className="inline-flex items-center gap-1 font-semibold text-primary">
                  · <Volume2 className="size-3.5" /> Murottal diputar
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {browseMode === "juz" ? (
                <>
                  <button
                    type="button"
                    disabled={selectedJuz <= 1}
                    onClick={() => setSelectedJuz((j) => Math.max(1, j - 1))}
                    className="press cursor-pointer rounded-xl border border-border px-3 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Juz Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={selectedJuz >= 30}
                    onClick={() => setSelectedJuz((j) => Math.min(30, j + 1))}
                    className="press cursor-pointer rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Juz Berikutnya
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={selectedSurahNum <= 1}
                    onClick={() => setSelectedSurahNum((n) => Math.max(1, n - 1))}
                    className="press cursor-pointer rounded-xl border border-border px-3 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Surat Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={selectedSurahNum >= 114}
                    onClick={() => setSelectedSurahNum((n) => Math.min(114, n + 1))}
                    className="press cursor-pointer rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Surat Berikutnya
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
