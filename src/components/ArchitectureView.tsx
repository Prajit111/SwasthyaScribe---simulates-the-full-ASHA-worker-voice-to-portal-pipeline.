import { SUPPORTED_LANGUAGES } from "../pipeline/samples";

export function ArchitectureView() {
  const stages = [
    {
      index: "01",
      title: "Voice Capture & Red-Flag Bypass",
      detail:
        "Voice-first single-utterance capture for low-literacy workflows in 13+ Indian languages. Before any AI runs, a client-side deterministic keyword matcher screens for red-flag symptoms (seizures, heavy bleeding, unconsciousness, self-harm) to trigger immediate 108/PHC emergency escalation.",
    },
    {
      index: "02",
      title: "Edge ASR & Deterministic Normalization",
      detail:
        "Addresses high clinical rural WER (27–70%) using offline-capable models (AI4Bharat IndicConformer, fine-tuned Whisper, or lightweight Vosk). Plain deterministic code—never an LLM—normalizes regional spoken numbers, BP fractions, and decimals (e.g. 'एकशे चाळीस बाय नव्वद' -> '140/90').",
    },
    {
      index: "03",
      title: "Schema-Constrained Scribe Extraction",
      detail:
        "The normalized text is mapped into a strict antenatal JSON schema alongside verbatim evidence quotes. Runs via Gemini 4 Hydrogen when connected or simulated on-device with Gemma 4 E2B on the Cactus SDK in Airplane Mode.",
    },
    {
      index: "04",
      title: "Grounding & Clinical Range Safety Net",
      detail:
        "Plain TypeScript code verifies every extracted field against the original spoken transcript and physiological bounds (e.g. flagging an antenatal age of 9 or dropping a fabricated BP reading not present in speech).",
    },
    {
      index: "05",
      title: "Human-in-the-Loop & Offline-First Sync",
      detail:
        "Missing fields generate spoken-style regional follow-up prompts and voice correction commands merge into the draft. Nothing saves until explicitly confirmed, then writes locally first and syncs with idempotency keys for exactly-once delivery.",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-xl font-semibold text-slate-900">
          SwasthyaScribe Five-Stage Pipeline Architecture
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 max-w-3xl">
          Designed to replace error-prone paper registers in rural primary health workflows while
          remaining resilient to intermittent connectivity, regional dialects, and LLM hallucinations.
        </p>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {stages.map((s) => (
            <div key={s.index} className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <div className="text-xs font-mono font-semibold text-teal-800">{s.index}</div>
              <h3 className="mt-1 text-sm font-semibold text-slate-900">{s.title}</h3>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{s.detail}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="text-base font-semibold text-slate-900">
          Supported Multilingual Acoustic & Normalization Coverage ({SUPPORTED_LANGUAGES.length} Languages)
        </h3>
        <div className="mt-4 overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-2.5 px-3.5 font-medium">Language</th>
                <th className="py-2.5 px-3.5 font-medium">Native Script</th>
                <th className="py-2.5 px-3.5 font-medium">BCP-47 Code</th>
                <th className="py-2.5 px-3.5 font-medium">Recommended ASR Backends</th>
                <th className="py-2.5 px-3.5 font-medium">Rural Clinical WER Range</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {SUPPORTED_LANGUAGES.map((lang) => (
                <tr key={lang.code}>
                  <td className="py-2.5 px-3.5 font-medium text-slate-900">{lang.name}</td>
                  <td className="py-2.5 px-3.5 text-slate-800">{lang.nativeName}</td>
                  <td className="py-2.5 px-3.5 font-mono text-xs text-slate-600">{lang.code}</td>
                  <td className="py-2.5 px-3.5 text-xs text-slate-700">{lang.asrSupport}</td>
                  <td className="py-2.5 px-3.5 font-mono text-xs text-slate-700 tabular-nums">
                    {lang.typicalWerRange}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
