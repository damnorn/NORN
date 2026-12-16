import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BASE64_LENGTH = 6_500_000;

interface AnalyzeFoodBody {
  imageBase64?: unknown;
  mimeType?: unknown;
  description?: unknown;
  language?: unknown;
}

function getGeminiClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: "8mb" }));

  app.post("/api/analyze-food", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
        res.status(503).json({
          error:
            "Layanan analisis Gizi AI belum aktif karena GEMINI_API_KEY belum terpasang di Settings > Secrets.",
        });
        return;
      }

      const body = (req.body ?? {}) as AnalyzeFoodBody;
      const rawDescription =
        typeof body.description === "string" ? body.description.trim().slice(0, 400) : "";
      const rawBase64 =
        typeof body.imageBase64 === "string" ? body.imageBase64.trim() : "";
      const rawMime = typeof body.mimeType === "string" ? body.mimeType.trim() : "";
      const lang =
        body.language === "en" || body.language === "ar" ? body.language : "id";

      const hasImage = rawBase64.length > 0;
      if (!hasImage && !rawDescription) {
        res.status(400).json({
          error: "Unggah foto makanan atau tulis nama makanan terlebih dahulu.",
        });
        return;
      }

      if (hasImage) {
        if (!ALLOWED_IMAGE_MIMES.has(rawMime)) {
          res.status(400).json({
            error: "Format gambar harus JPEG, PNG, atau WebP.",
          });
          return;
        }
        if (rawBase64.length > MAX_BASE64_LENGTH) {
          res.status(413).json({
            error: "Ukuran gambar terlalu besar. Gunakan foto di bawah 4 MB.",
          });
          return;
        }
      }

      const languageInstruction =
        lang === "en"
          ? "Respond strictly in natural English."
          : lang === "ar"
            ? "Respond strictly in natural Arabic (العربية الفصحى)."
            : "Respond strictly in natural Indonesian (Bahasa Indonesia).";

      const systemInstruction = `You are a certified nutritionist and halal food auditor for DEVVIDU, an Islamic healthy lifestyle app.
Analyze the provided food photo and/or text description accurately and concisely.
${languageInstruction}
Rules:
- Estimate calories (kcal), protein (g), carbs (g), and fat (g) realistically for a typical single serving visible or described.
- Assess halalStatus using one of: "Halal Toyyib", "Perlu Cek Bahan", or "Syubhat / Hindari" (translated if non-Indonesian, or keep the clearest status label in the selected language).
- Explain visible or likely ingredients and note any critical halal checkpoints (e.g., meat slaughter source, mirin/sake/gelatin in sauces, lard/pork risk).
- Provide practical, concise sunnah-aligned eating guidance (moderation, 1/3 food 1/3 water 1/3 breath, balancing fiber/protein).`;

      const inputBlocks: Array<
        | { type: "image"; mime_type: string; data: string }
        | { type: "text"; text: string }
      > = [];

      if (hasImage) {
        inputBlocks.push({
          type: "image",
          mime_type: rawMime,
          data: rawBase64,
        });
      }

      const promptText = rawDescription
        ? `Analyze the nutrition and halal status of this food. Additional user note: "${rawDescription}".`
        : "Analyze the food shown in this photo: identify the dish, estimate calories and macros per serving, list detected ingredients, assess halal checkpoints, and give brief sunnah nutrition advice.";

      inputBlocks.push({ type: "text", text: promptText });

      const ai = getGeminiClient();
      const interaction = await Promise.race([
        ai.interactions.create({
          model: "gemini-3.5-flash-lite",
          input: inputBlocks,
          system_instruction: systemInstruction,
          generation_config: { thinking_level: "minimal" },
          store: false,
          response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              foodName: { type: "string" },
              estimatedKcal: { type: "number" },
              proteinGrams: { type: "number" },
              carbsGrams: { type: "number" },
              fatGrams: { type: "number" },
              halalStatus: { type: "string" },
              halalReason: { type: "string" },
              sunnahAdvice: { type: "string" },
              detectedIngredients: {
                type: "array",
                items: { type: "string" },
              },
            },
              required: [
                "foodName",
                "estimatedKcal",
                "proteinGrams",
                "carbsGrams",
                "fatGrams",
                "halalStatus",
                "halalReason",
                "sunnahAdvice",
                "detectedIngredients",
              ],
            },
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("TIMEOUT: Layanan Gizi AI membutuhkan waktu terlalu lama. Silakan coba lagi.")), 25000),
        ),
      ]);

      const outputText = interaction.output_text?.trim();
      if (!outputText) {
        res.status(502).json({
          error: "Model AI tidak mengembalikan hasil analisis. Silakan coba foto yang lebih jelas.",
        });
        return;
      }

      const parsed = JSON.parse(outputText) as {
        foodName: string;
        estimatedKcal: number;
        proteinGrams: number;
        carbsGrams: number;
        fatGrams: number;
        halalStatus: string;
        halalReason: string;
        sunnahAdvice: string;
        detectedIngredients: string[];
      };

      res.json(parsed);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Terjadi kesalahan saat menganalisis makanan.";
      const status =
        typeof (err as { status?: unknown })?.status === "number"
          ? ((err as { status: number }).status)
          : 500;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: message,
      });
    }
  });

  app.post("/api/ask-ustadz", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
        res.status(503).json({
          error:
            "Layanan Tanya AI Ustadz belum aktif karena GEMINI_API_KEY belum terpasang di Settings > Secrets.",
        });
        return;
      }

      const body = (req.body ?? {}) as {
        question?: unknown;
        history?: unknown;
        language?: unknown;
      };

      const question =
        typeof body.question === "string" ? body.question.trim().slice(0, 1000) : "";
      if (!question) {
        res.status(400).json({
          error: "Tulis pertanyaan fiqih atau keislaman terlebih dahulu.",
        });
        return;
      }

      const lang =
        body.language === "en" || body.language === "ar" ? body.language : "id";

      const rawHistory = Array.isArray(body.history) ? body.history.slice(-6) : [];
      const historyLines = rawHistory
        .filter(
          (item): item is { role: string; text: string } =>
            Boolean(item) &&
            typeof item === "object" &&
            typeof (item as { role?: unknown }).role === "string" &&
            typeof (item as { text?: unknown }).text === "string",
        )
        .map((item) => {
          const speaker = item.role === "user" ? "Penanya" : "AI Ustadz";
          return `${speaker}: ${item.text.slice(0, 600)}`;
        });

      const languageRule =
        lang === "en"
          ? "Answer clearly in natural English (while keeping original Arabic text for Qur'an verses and Hadith)."
          : lang === "ar"
            ? "Answer clearly in eloquent Modern Standard Arabic (العربية الفصحى)."
            : "Jawab dengan bahasa Indonesia yang jelas, santun, terstruktur, dan mudah dipahami (sambil tetap menyertakan teks Arab asli ayat Al-Qur'an dan Hadits).";

      const systemInstruction = `You are a knowledgeable Islamic scholar assistant (AI Ustadz) for DEVVIDU.
${languageRule}

MANDATORY RULES:
1. DIRECT RELEVANCE ("directAnswer"): Answer the exact question directly in 2-4 clear sentences. Use conversation history for follow-ups. No generic filler.
2. AUTHENTIC QUR'AN & HADITH DALIL ("dalilList" - exactly 2 authentic evidences):
   - Provide 2 primary authentic evidences (Al-Qur'an with exact Surah:Ayat and/or Hadits Shahih/Hasan with Kitab & Rawi, e.g. HR. Bukhari, HR. Muslim, HR. Abu Dawud, HR. Tirmidzi).
   - Include authentic Arabic text ("arabic"), accurate translation ("translation"), exact source ("source"), and grading ("grading": "Ayat Al-Qur'an", "Muttafaqun 'Alaih (Shahih)", "Shahih", or "Hasan").
   - STRICT ANTI-HALLUCINATION: Only cite verses, Arabic matan, and hadith numbers you are certain are authentic; if unsure of the exact number, state the Kitab without guessing.
3. MULTIPLE SCHOLARLY SOURCES ("scholarlySources" - 2 to 3 concise sources, 1-2 sentences each):
   - Compare perspectives across major Sunni mazhabs (Syafi'i, Hanafi, Maliki, Hanbali), classic works (Tafsir Ibn Katsir, Fathul Bari, Al-Majmu', Al-Mughni), or Indonesian fatwa bodies (MUI / NU / Muhammadiyah).
4. PRACTICAL CONCLUSION ("practicalConclusion"): 1-2 sentences of clear practical guidance.`;

      const contextualPrompt =
        historyLines.length > 0
          ? `Conversation history:\n${historyLines.join("\n")}\n\nLatest question to answer thoroughly:\n${question}`
          : question;

      const ai = getGeminiClient();
      const interaction = await Promise.race([
        ai.interactions.create({
          model: "gemini-3.5-flash-lite",
          input: contextualPrompt,
          system_instruction: systemInstruction,
          generation_config: { thinking_level: "minimal" },
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                directAnswer: { type: "string" },
                dalilList: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      type: { type: "string" },
                      source: { type: "string" },
                      grading: { type: "string" },
                      arabic: { type: "string" },
                      translation: { type: "string" },
                    },
                    required: ["type", "source", "grading", "arabic", "translation"],
                  },
                },
                scholarlySources: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      sourceName: { type: "string" },
                      summary: { type: "string" },
                    },
                    required: ["sourceName", "summary"],
                  },
                },
                practicalConclusion: { type: "string" },
              },
              required: ["directAnswer", "dalilList", "scholarlySources", "practicalConclusion"],
            },
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("TIMEOUT: AI Ustadz membutuhkan waktu terlalu lama merespons. Silakan coba lagi.")), 25000),
        ),
      ]);

      const outputText = interaction.output_text?.trim();
      if (!outputText) {
        res.status(502).json({
          error: "AI Ustadz tidak mengembalikan jawaban. Silakan coba ulangi pertanyaan Anda.",
        });
        return;
      }

      const parsed = JSON.parse(outputText) as {
        directAnswer: string;
        dalilList: Array<{
          type: string;
          source: string;
          grading: string;
          arabic: string;
          translation: string;
        }>;
        scholarlySources: Array<{
          sourceName: string;
          summary: string;
        }>;
        practicalConclusion: string;
      };

      res.json(parsed);
    } catch (err: unknown) {
      const rawMessage =
        err instanceof Error ? err.message : "Terjadi kesalahan saat memproses pertanyaan.";
      const status =
        typeof (err as { status?: unknown })?.status === "number"
          ? ((err as { status: number }).status)
          : 500;
      const friendlyMessage =
        status === 429 || rawMessage.includes("429") || rawMessage.includes("RESOURCE_EXHAUSTED")
          ? "Batas kuota permintaan Gemini API sedang tercapai sementara. Silakan tunggu sebentar atau periksa kuota API key di Settings > Secrets."
          : rawMessage;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: friendlyMessage,
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (req, res, next) => {
        if (req.path.startsWith("/api/")) {
          next();
          return;
        }
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(port, "0.0.0.0", () => {
    console.log(`DEVVIDU server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
