import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  BookMarked,
  BookOpenCheck,
  Loader2,
  MessageCircle,
  Scale,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { usePreferences } from "@/src/hooks/usePreferences";
import { SkeletonShimmerBlock } from "@/src/components/SkeletonShimmer";

interface DalilItem {
  type: string;
  source: string;
  grading: string;
  arabic: string;
  translation: string;
}

interface ScholarlySourceItem {
  sourceName: string;
  summary: string;
}

interface UstadzChatMessage {
  id: string;
  role: "user" | "ustadz";
  text: string;
  dalilList?: DalilItem[];
  scholarlySources?: ScholarlySourceItem[];
  practicalConclusion?: string;
  createdAt: number;
}

const STARTER_TOPICS = {
  id: [
    "Kapan musafir boleh menjama' dan mengqashar sholat?",
    "Apakah sah sholat jika lupa membaca doa qunut subuh menurut berbagai mazhab?",
    "Bagaimana tata cara sholat saat sakit atau di dalam kendaraan?",
    "Apa dalil dan ketentuan zakat penghasilan / profesi?",
    "Apa hukum jual beli paylater atau pinjaman berbunga dalam Islam?",
  ],
  en: [
    "When can a traveler combine and shorten prayers (Jama' & Qashar)?",
    "Is Fajr prayer valid if Qunut is forgotten according to the four mazhabs?",
    "What is the ruling and nisab of income zakat across scholars?",
    "What is the Islamic ruling on riba and buy-now-pay-later fees?",
  ],
  ar: [
    "متى يجوز للمسافر جمع الصلاة وقصرها؟",
    "ما حكم ترك القنوت في صلاة الفجر عند المذاهب الأربعة؟",
    "ما حكم زكاة الراتب والدخل الشهري عند العلماء؟",
    "ما ضوابط البيع بالتقسيط والفوائد البنكية في الفقه؟",
  ],
};

const UI_COPY = {
  id: {
    title: "Tanya AI Ustadz",
    subtitle:
      "Konsultasi fiqih ibadah, muamalah, dan tafsir yang menjawab tepat sasaran disertai teks Arab Al-Qur'an, hadits shahih, dan pandangan dari berbagai sumber kitab/mazhab.",
    clearBtn: "Mulai Ulang",
    welcome:
      "Assalamu'alaikum warahmatullah. Silakan ajukan pertanyaan seputar fiqih ibadah, muamalah, akhlak, atau kajian hadits. Setiap jawaban akan langsung membahas pertanyaan Anda dengan dalil Al-Qur'an, hadits asli, serta rujukan lintas mazhab dan kitab ulama.",
    loading: "Menelaah dalil Al-Qur'an, hadits asli, dan kitab rujukan...",
    placeholder:
      "Tulis pertanyaan Anda secara spesifik (misal: Hukum menggabungkan niat puasa qadha dan Syawal)...",
    send: "Tanya",
    dalilHeading: "Dalil Al-Qur'an & Hadits Asli",
    sourcesHeading: "Pandangan Lintas Mazhab & Berbagai Sumber",
    conclusionHeading: "Kesimpulan Praktis",
  },
  en: {
    title: "Ask AI Ustadz",
    subtitle:
      "Ask Islamic fiqh, worship, and contemporary questions—answered directly with Qur'an verses, authentic Hadith texts, and multi-scholar references.",
    clearBtn: "New Chat",
    welcome:
      "Assalamu'alaikum warahmatullah. Ask any question about daily worship, fiqh, transactions, or hadith. Answers directly address your question with authentic Qur'an & Hadith texts alongside multiple scholarly sources.",
    loading: "Reviewing Qur'an verses, authentic hadith, and scholarly sources...",
    placeholder: "Type your Islamic question specifically...",
    send: "Ask",
    dalilHeading: "Authentic Qur'an & Hadith Evidence",
    sourcesHeading: "Perspectives Across Mazhabs & Sources",
    conclusionHeading: "Practical Conclusion",
  },
  ar: {
    title: "اسأل المساعد الفقهي",
    subtitle:
      "استشارات فقهية وإسلامية تجيب عن سؤالك بدقة مع الآيات القرآنية والأحاديث الصحيحة وأقوال المذاهب والمراجع المعتمدة.",
    clearBtn: "محادثة جديدة",
    welcome:
      "السلام عليكم ورحمة الله. تفضل بطرح سؤالك في العبادات أو المعاملات أو الفقه، وستجد الإجابة مباشرة وموثقة بالقرآن والحديث الصحيح وأقوال العلماء.",
    loading: "جارٍ مراجعة الآيات والأحاديث الصحيحة والمصادر المعتمدة...",
    placeholder: "اكتب سؤالك الشرعي بوضوح...",
    send: "إرسال",
    dalilHeading: "الأدلة من القرآن والحديث الصحيح",
    sourcesHeading: "أقوال المذاهب والمصادر المعتمدة",
    conclusionHeading: "الخلاصة العملية",
  },
};

export function UstadzAiChat() {
  const { language } = usePreferences();
  const copy = UI_COPY[language];
  const starters = STARTER_TOPICS[language];

  const [messages, setMessages] = useState<UstadzChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem("devvidu_ustadz_chat_v2");
      if (saved) {
        const parsed = JSON.parse(saved) as UstadzChatMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [
      {
        id: "welcome",
        role: "ustadz",
        text: UI_COPY[language].welcome,
        createdAt: Date.now(),
      },
    ];
  });

  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [lastFailedQuestion, setLastFailedQuestion] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem("devvidu_ustadz_chat_v2", JSON.stringify(messages.slice(-20)));
    } catch {
      // ignore storage quota
    }
  }, [messages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  const submitQuestion = async (rawText: string, skipAppendUser = false) => {
    const cleaned = rawText.trim();
    if (!cleaned || loading) return;

    setErrorMsg("");
    setLastFailedQuestion("");

    const historyForApi = messages
      .filter((m) => m.id !== "welcome")
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    if (!skipAppendUser) {
      const userMsg: UstadzChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        text: cleaned,
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setQuestion("");
    }

    setLoading(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 28000);

    try {
      const res = await fetch("/api/ask-ustadz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          question: cleaned,
          history: historyForApi,
          language,
        }),
      });

      const rawText = await res.text();
      let payload: {
        directAnswer?: string;
        dalilList?: DalilItem[];
        scholarlySources?: ScholarlySourceItem[];
        practicalConclusion?: string;
        error?: string;
      } = {};

      try {
        payload = JSON.parse(rawText) as typeof payload;
      } catch {
        throw new Error(
          res.ok
            ? "Format respons AI tidak valid. Silakan coba lagi."
            : `Server sedang sibuk (${res.status}). Silakan tekan Coba Lagi.`,
        );
      }

      if (!res.ok || !payload.directAnswer) {
        throw new Error(payload.error || `Gagal memperoleh jawaban (${res.status}).`);
      }

      const replyMsg: UstadzChatMessage = {
        id: `a-${Date.now()}`,
        role: "ustadz",
        text: payload.directAnswer,
        dalilList: Array.isArray(payload.dalilList) ? payload.dalilList : [],
        scholarlySources: Array.isArray(payload.scholarlySources)
          ? payload.scholarlySources
          : [],
        practicalConclusion: payload.practicalConclusion || "",
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev, replyMsg]);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setErrorMsg("Waktu tunggu habis karena jaringan lambat. Silakan tekan Coba Lagi.");
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : "Gagal menghubungi layanan AI Ustadz.",
        );
      }
      setLastFailedQuestion(cleaned);
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  const handleClearChat = () => {
    setErrorMsg("");
    setLastFailedQuestion("");
    setMessages([
      {
        id: "welcome",
        role: "ustadz",
        text: copy.welcome,
        createdAt: Date.now(),
      },
    ]);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitQuestion(question);
  };

  return (
    <div className="card-elegant space-y-5 p-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-container text-primary">
              <MessageCircle className="size-4.5" />
            </span>
            <h2 className="font-display text-lg font-extrabold text-foreground sm:text-xl">
              {copy.title}
            </h2>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {copy.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={handleClearChat}
          disabled={loading}
          className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
        >
          <Trash2 className="size-3.5" />
          <span>{copy.clearBtn}</span>
        </button>
      </div>

      {/* Starter Fiqh Questions */}
      <div className="flex flex-wrap gap-2">
        {starters.map((topic) => (
          <button
            key={topic}
            type="button"
            disabled={loading}
            onClick={() => void submitQuestion(topic)}
            className="press cursor-pointer rounded-xl bg-muted px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:bg-primary-container disabled:opacity-50"
          >
            {topic}
          </button>
        ))}
      </div>

      {/* Messages Feed */}
      <div className="max-h-[38rem] space-y-4 overflow-y-auto rounded-2xl border border-border bg-background p-4">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`rounded-2xl p-4 sm:p-5 ${
                isUser
                  ? "ml-auto max-w-xl bg-primary text-sm text-primary-foreground shadow-sm"
                  : "max-w-3xl space-y-4 border border-border bg-white shadow-xs dark:bg-[#0d221b]"
              }`}
            >
              {isUser ? (
                <p className="leading-relaxed">{msg.text}</p>
              ) : (
                <>
                  {/* Direct Answer */}
                  <div>
                    <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
                      <Sparkles className="size-3.5" />
                      <span>AI Ustadz · Dalil & Lintas Sumber</span>
                    </div>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                      {msg.text}
                    </p>
                  </div>

                  {/* Authentic Qur'an & Hadith Dalil List */}
                  {msg.dalilList && msg.dalilList.length > 0 && (
                    <div className="space-y-2.5 border-t border-border/80 pt-3.5">
                      <h4 className="flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wide text-primary">
                        <BookOpenCheck className="size-4 shrink-0" />
                        <span>{copy.dalilHeading}</span>
                      </h4>
                      <div className="space-y-3">
                        {msg.dalilList.map((dalil, i) => (
                          <div
                            key={`${dalil.source}-${i}`}
                            className="rounded-xl border border-primary/20 bg-primary-container/20 p-3.5 dark:bg-primary/10"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-bold text-primary">
                                {dalil.type} · {dalil.source}
                              </span>
                              <span className="rounded-md bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-foreground dark:bg-[#091c16]">
                                {dalil.grading}
                              </span>
                            </div>
                            {dalil.arabic && (
                              <p
                                dir="rtl"
                                lang="ar"
                                className="mt-2.5 text-right font-arabic text-xl leading-[2.1] text-foreground"
                              >
                                {dalil.arabic}
                              </p>
                            )}
                            <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                              {dalil.translation}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Multi-Source Scholarly Perspectives */}
                  {msg.scholarlySources && msg.scholarlySources.length > 0 && (
                    <div className="space-y-2.5 border-t border-border/80 pt-3.5">
                      <h4 className="flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wide text-primary">
                        <Scale className="size-4 shrink-0" />
                        <span>{copy.sourcesHeading}</span>
                      </h4>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {msg.scholarlySources.map((src, i) => (
                          <div
                            key={`${src.sourceName}-${i}`}
                            className="rounded-xl border border-border bg-background/80 p-3 dark:bg-[#091c16]"
                          >
                            <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                              <BookMarked className="size-3.5 shrink-0 text-primary" />
                              <span>{src.sourceName}</span>
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                              {src.summary}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Practical Conclusion */}
                  {msg.practicalConclusion && (
                    <div className="rounded-xl border border-gold/40 bg-gold/10 px-3.5 py-2.5 text-xs leading-relaxed text-foreground">
                      <span className="font-bold text-primary-deep dark:text-gold">
                        {copy.conclusionHeading}:{" "}
                      </span>
                      <span>{msg.practicalConclusion}</span>
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}

        {loading && (
          <div className="space-y-3 rounded-2xl border border-border bg-white p-5 shadow-xs dark:bg-[#0d221b]">
            <div className="flex items-center gap-2.5 text-xs font-semibold text-primary">
              <Loader2 className="size-4 shrink-0 animate-spin" />
              <span>{copy.loading}</span>
            </div>
            <SkeletonShimmerBlock className="h-16 w-full" />
            <SkeletonShimmerBlock className="h-28 w-full" />
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Error Banner */}
      {errorMsg && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-900 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-200"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            <span>{errorMsg}</span>
          </span>
          {lastFailedQuestion && (
            <button
              type="button"
              onClick={() => void submitQuestion(lastFailedQuestion, true)}
              className="press cursor-pointer rounded-lg bg-red-800 px-3 py-1.5 font-semibold text-white hover:bg-red-900"
            >
              Coba Lagi
            </button>
          )}
        </div>
      )}

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={question}
          disabled={loading}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={copy.placeholder}
          className="min-w-0 flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="press btn-sheen inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          <span>{copy.send}</span>
        </button>
      </form>
    </div>
  );
}
