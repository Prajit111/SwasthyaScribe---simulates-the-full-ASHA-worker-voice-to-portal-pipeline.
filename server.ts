import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "1mb" }));

function getAiClient() {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

// Track processed idempotency keys to simulate exactly-once portal sync
const processedSyncKeys = new Map<
  string,
  { receiptId: string; syncedAt: string; patientName: string }
>();

const EXTRACTION_SCHEMA = {
  type: "object",
  properties: {
    patientName: {
      type: ["string", "null"],
      description: "Patient full or first name explicitly spoken in the note, or null if absent.",
    },
    age: {
      type: ["integer", "null"],
      description: "Patient age in years as an integer if spoken, or null if absent.",
    },
    village: {
      type: ["string", "null"],
      description: "Village or locality name explicitly spoken, or null if absent.",
    },
    gestationalWeeks: {
      type: ["integer", "null"],
      description: "Gestational age in weeks (e.g. 28) if mentioned, or null if absent.",
    },
    bloodPressure: {
      type: ["string", "null"],
      description: "Blood pressure reading in 'systolic/diastolic' format (e.g. '140/90'), or null if absent.",
    },
    hemoglobin: {
      type: ["string", "null"],
      description: "Hemoglobin level in g/dL (e.g. '9.5 g/dL'), or null if absent.",
    },
    followUpPlan: {
      type: ["string", "null"],
      description: "Spoken follow-up plan, referral, or next visit schedule, or null if absent.",
    },
    evidenceQuotes: {
      type: "object",
      properties: {
        patientName: { type: ["string", "null"] },
        age: { type: ["string", "null"] },
        village: { type: ["string", "null"] },
        gestationalWeeks: { type: ["string", "null"] },
        bloodPressure: { type: ["string", "null"] },
        hemoglobin: { type: ["string", "null"] },
        followUpPlan: { type: ["string", "null"] },
      },
      required: [
        "patientName",
        "age",
        "village",
        "gestationalWeeks",
        "bloodPressure",
        "hemoglobin",
        "followUpPlan",
      ],
    },
  },
  required: [
    "patientName",
    "age",
    "village",
    "gestationalWeeks",
    "bloodPressure",
    "hemoglobin",
    "followUpPlan",
    "evidenceQuotes",
  ],
};

app.post("/api/extract", async (req, res) => {
  try {
    const { normalizedText, language, modelLabel, simulateHallucination } = req.body ?? {};

    if (!normalizedText || typeof normalizedText !== "string" || !normalizedText.trim()) {
      return res.status(400).json({ error: "Normalized transcript text is required." });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: "GEMINI_API_KEY is not configured in the server environment.",
      });
    }

    const systemInstruction = `You are the Stage 3 Structured Scribe for SwasthyaScribe, assisting rural ASHA community health workers in India.
Extract structured antenatal clinic visit fields from the normalized multilingual transcript into strict JSON.

CRITICAL RULES:
1. Extract ONLY facts explicitly present in the transcript. NEVER guess, infer, or default missing clinical values.
2. If a field is not mentioned in the transcript, return null for both the field and its evidenceQuotes entry.
3. For each non-null field, populate evidenceQuotes.<field> with the EXACT verbatim substring from the transcript that supports it.
4. For patient age, extract the integer number of years whenever spoken (e.g., "वय 28 वर्षे", "उम्र 26 साल", "ವಯಸ್ಸು 25 ವರ್ಷ", "age 28", "28 years old").
5. Keep patientName, village, and followUpPlan readable (transliterate or preserve clearly while keeping evidenceQuotes verbatim from the transcript).
6. Convert months of pregnancy ONLY if explicitly stated as weeks or months (if months like '7 months', convert to approximate weeks only if explicit; otherwise keep exact). Prefer exact numbers in the normalized transcript.`;

    const createPayload = {
      model: "gemini-4-hydrogen",
      input: `Language: ${language || "Multilingual"}\nNormalized Transcript:\n"""${normalizedText.trim()}"""`,
      system_instruction: systemInstruction,
      store: false,
      generation_config: {
        thinking_level: "low" as const,
      },
      response_format: {
        type: "text" as const,
        mime_type: "application/json",
        schema: EXTRACTION_SCHEMA,
      },
    };

    let interaction;
    try {
      interaction = await getAiClient().interactions.create(createPayload);
    } catch (firstErr: unknown) {
      const msg = firstErr instanceof Error ? firstErr.message : "";
      if (msg.includes("503") || msg.includes("429") || msg.toLowerCase().includes("high demand")) {
        await new Promise((r) => setTimeout(r, 900));
        interaction = await getAiClient().interactions.create(createPayload);
      } else {
        throw firstErr;
      }
    }

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return res.status(502).json({ error: "Model returned an empty extraction payload." });
    }

    const extracted = JSON.parse(rawText);

    let injectedHallucination: { field: string; reason: string } | null = null;
    if (simulateHallucination) {
      // Deterministically inject an ungrounded fabrication or out-of-range value
      // so the Stage 4 Grounding Validator can demonstrate catching and dropping it.
      if (!extracted.hemoglobin) {
        extracted.hemoglobin = "11.4 g/dL";
        extracted.evidenceQuotes.hemoglobin = "hemoglobin assumed normal 11.4";
        injectedHallucination = {
          field: "hemoglobin",
          reason: "Injected ungrounded hemoglobin (11.4 g/dL) absent from transcript",
        };
      } else if (!extracted.bloodPressure) {
        extracted.bloodPressure = "120/80";
        extracted.evidenceQuotes.bloodPressure = "normal blood pressure 120/80";
        injectedHallucination = {
          field: "bloodPressure",
          reason: "Injected fabricated normal BP (120/80) absent from transcript",
        };
      } else {
        extracted.age = 9;
        extracted.evidenceQuotes.age = "age 9 years";
        injectedHallucination = {
          field: "age",
          reason: "Injected implausible antenatal age (9) not spoken in transcript",
        };
      }
    }

    return res.json({
      modelUsed: modelLabel || "Gemini 4 Hydrogen (Structured JSON)",
      extracted,
      injectedHallucination,
      extractedAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    console.error("Extraction error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to run structured extraction.";
    return res.status(500).json({ error: message });
  }
});

app.post("/api/sync", (req, res) => {
  const { idempotencyKey, record } = req.body ?? {};

  if (!idempotencyKey || typeof idempotencyKey !== "string") {
    return res.status(400).json({ error: "idempotencyKey is required for exactly-once sync." });
  }
  if (!record || typeof record !== "object") {
    return res.status(400).json({ error: "Confirmed patient record is required." });
  }

  const existing = processedSyncKeys.get(idempotencyKey);
  if (existing) {
    return res.json({
      status: "duplicate_ignored",
      idempotencyKey,
      receiptId: existing.receiptId,
      syncedAt: existing.syncedAt,
      message: "Idempotency key already committed; duplicate write safely prevented.",
    });
  }

  const receiptId = `PHC-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;
  const syncedAt = new Date().toISOString();

  processedSyncKeys.set(idempotencyKey, {
    receiptId,
    syncedAt,
    patientName: String(record.patientName || "Unknown Patient"),
  });

  return res.json({
    status: "committed",
    idempotencyKey,
    receiptId,
    syncedAt,
    message: "Committed to SwasthyaSetu PHC portal record store.",
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SwasthyaScribe server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
