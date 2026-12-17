import { useState, useRef, useEffect } from "react";
import {
  Mic,
  Square,
  ArrowRight,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  WifiOff,
  RotateCcw,
  PhoneCall,
  Send,
  Sparkles,
} from "lucide-react";
import {
  AsrBackendId,
  CrisisMatch,
  ExtractedFields,
  FollowUpPrompt,
  GroundingResult,
  LanguageOption,
  LlmBackendId,
  NormalizationResult,
  ScribeExtractionResult,
} from "../pipeline/types";
import { ASR_BACKENDS, VISIT_PRESETS } from "../pipeline/samples";
import { PipelineStageNumber } from "./PipelineStepper";

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface StageWorkbenchProps {
  activeStage: PipelineStageNumber;
  language: LanguageOption;
  asrBackend: AsrBackendId;
  llmBackend: LlmBackendId;
  airplaneMode: boolean;
  simulateHallucination: boolean;
  utterance: string;
  selectedPresetId: string | null;
  crisisMatch: CrisisMatch;
  normalization: NormalizationResult | null;
  extraction: ScribeExtractionResult | null;
  grounding: GroundingResult | null;
  followUpPrompts: FollowUpPrompt[];
  draftRecord: ExtractedFields;
  isExtracting: boolean;
  extractionError: string | null;
  onUtteranceChange: (val: string) => void;
  onSelectPreset: (presetId: string) => void;
  onRunStage2: () => void;
  onRunStage3: () => void;
  onRunStage4: () => void;
  onRunStage5: () => void;
  onRunFullPipeline: () => void;
  onUpdateDraftField: (field: keyof ExtractedFields, value: string) => void;
  onApplyCorrectionCommand: (command: string) => string | null;
  onConfirmAndSync: () => void;
  onResetEncounter: () => void;
}

export function StageWorkbench({
  activeStage,
  language,
  asrBackend,
  llmBackend,
  airplaneMode,
  simulateHallucination,
  utterance,
  selectedPresetId,
  crisisMatch,
  normalization,
  extraction,
  grounding,
  followUpPrompts,
  draftRecord,
  isExtracting,
  extractionError,
  onUtteranceChange,
  onSelectPreset,
  onRunStage2,
  onRunStage3,
  onRunStage4,
  onRunStage5,
  onRunFullPipeline,
  onUpdateDraftField,
  onApplyCorrectionCommand,
  onConfirmAndSync,
  onResetEncounter,
}: StageWorkbenchProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [correctionInput, setCorrectionInput] = useState("");
  const [correctionFeedback, setCorrectionFeedback] = useState<string | null>(null);
  const [workerConfirmedCheck, setWorkerConfirmedCheck] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    setWorkerConfirmedCheck(false);
    setCorrectionFeedback(null);
  }, [selectedPresetId, utterance]);

  const toggleMicrophone = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setSpeechNotice(
        "Web Speech API microphone capture is unavailable in this browser context. Edit the regional transcript directly or load a sample preset."
      );
      return;
    }

    setSpeechNotice(null);
    try {
      const recognition = new SpeechRec();
      recognition.lang = language.code;
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onresult = (event) => {
        const chunks: string[] = [];
        for (let i = 0; i < event.results.length; i += 1) {
          chunks.push(event.results[i][0].transcript);
        }
        onUtteranceChange(chunks.join(" ").trim());
      };

      recognition.onerror = (err) => {
        setSpeechNotice(`Microphone capture error: ${err.error}. You can edit the transcript manually.`);
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsRecording(true);
    } catch {
      setSpeechNotice("Could not start microphone stream. Check browser microphone permissions.");
      setIsRecording(false);
    }
  };

  const handleApplyCorrection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctionInput.trim()) return;
    const msg = onApplyCorrectionCommand(correctionInput);
    setCorrectionFeedback(msg);
    if (msg && !msg.startsWith("Could not")) {
      setCorrectionInput("");
    }
  };

  const selectedAsr = ASR_BACKENDS.find((b) => b.id === asrBackend) ?? ASR_BACKENDS[0];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
      {/* STAGE 1: VOICE CAPTURE */}
      {activeStage === 1 && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Stage 1: Voice Capture (ASHA Worker Input)
              </h2>
              <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                Capture a single spoken patient encounter in {language.name} ({language.nativeName}) via
                device microphone or test realistic multilingual field scenarios.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleMicrophone}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isRecording
                  ? "bg-red-600 text-white hover:bg-red-700"
                  : "bg-teal-700 text-white hover:bg-teal-800"
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="w-4 h-4" />
                  Stop Recording
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4" />
                  Speak Visit Note ({language.nativeName})
                </>
              )}
            </button>
          </div>

          {isRecording && (
            <div className="flex items-center justify-between px-4 py-3 rounded-lg bg-teal-50 border border-teal-200 text-teal-900">
              <div className="flex items-center gap-3">
                <div className="flex items-end gap-1 h-4" aria-hidden="true">
                  <span className="w-1 bg-teal-600 rounded-full animate-bounce h-2" />
                  <span className="w-1 bg-teal-600 rounded-full animate-bounce h-4 [animation-delay:120ms]" />
                  <span className="w-1 bg-teal-600 rounded-full animate-bounce h-3 [animation-delay:240ms]" />
                  <span className="w-1 bg-teal-600 rounded-full animate-bounce h-4 [animation-delay:360ms]" />
                </div>
                <span className="text-sm font-medium">
                  Listening via Web Speech API ({language.code}) — Speak patient name, age, village, weeks, BP, Hb, follow-up
                </span>
              </div>
            </div>
          )}

          {speechNotice && (
            <div className="px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
              {speechNotice}
            </div>
          )}

          {/* Field Scenario Presets */}
          <div>
            <div className="text-xs font-medium text-slate-500 mb-2">
              Load Field Encounter Preset
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
              {VISIT_PRESETS.map((preset) => {
                const isSelected = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPreset(preset.id)}
                    className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-teal-50/70 border-teal-600 text-slate-900"
                        : "bg-slate-50/70 border-slate-200 text-slate-800 hover:bg-slate-100/80"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold truncate">{preset.title}</span>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500 line-clamp-2">
                      {preset.subtitle}
                    </div>
                    <div className="mt-1.5 text-[11px] font-medium text-teal-700">
                      {preset.tag}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Utterance Editor */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="utterance-input" className="text-sm font-medium text-slate-800">
                Captured Spoken Visit Note ({language.name})
              </label>
              <span className="text-xs text-slate-500 tabular-nums">
                {utterance.trim().length} chars
              </span>
            </div>
            <textarea
              id="utterance-input"
              rows={4}
              value={utterance}
              onChange={(e) => onUtteranceChange(e.target.value)}
              placeholder="Speak or enter patient encounter details (name, age, village, gestational weeks, BP, hemoglobin, follow-up)..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 leading-relaxed focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          {/* Client-Side Crisis Bypass Banner */}
          {crisisMatch.triggered && (
            <div
              role="alert"
              className="rounded-xl border border-red-300 bg-red-50 p-4 space-y-2.5"
            >
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-red-900">
                    Emergency Bypass Triggered: {crisisMatch.category}
                  </div>
                  <p className="text-sm text-red-800">
                    Client-side deterministic keyword matcher detected{" "}
                    <span className="font-mono font-semibold">
                      {crisisMatch.matchedKeywords.join(", ")}
                    </span>
                    . AI extraction is bypassed for zero-latency emergency response.
                  </p>
                </div>
              </div>
              <div className="bg-white border border-red-200 rounded-lg p-3 text-xs text-slate-800 space-y-1">
                <div className="font-semibold text-red-900">{crisisMatch.protocolTitle}</div>
                <p className="text-slate-700">{crisisMatch.immediateAction}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-800">
                  <PhoneCall className="w-3.5 h-3.5" />
                  108 Ambulance & PHC Medical Officer Alert Ready
                </span>
                <button
                  type="button"
                  onClick={onResetEncounter}
                  className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-300 bg-white text-xs font-medium text-red-800 hover:bg-red-100 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear & Load Safe Encounter
                </button>
              </div>
            </div>
          )}

          {/* Stage 1 Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="text-xs text-slate-500">
              {selectedAsr.name} · {selectedAsr.runtime} ·{" "}
              {airplaneMode ? "Offline Edge Mode" : "Cloud-Assisted Mode"}
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={!utterance.trim() || crisisMatch.triggered}
                onClick={onRunStage2}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
              >
                Step to Normalization
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={!utterance.trim() || crisisMatch.triggered || isExtracting}
                onClick={onRunFullPipeline}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
              >
                {isExtracting ? "Running Pipeline..." : "Run Pipeline to Review"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 2: STT & NORMALIZATION */}
      {activeStage === 2 && normalization && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Stage 2: Speech-to-Text & Deterministic Normalization
              </h2>
              <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                Plain code (not the LLM) converts spoken regional numerals, blood pressure expressions,
                and decimals into standardized digits before extraction.
              </p>
            </div>
            <div className="text-xs text-slate-600 text-right">
              <div className="font-semibold text-slate-900">{normalization.asrModel}</div>
              <div>{normalization.werNote}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <div className="text-xs font-semibold text-slate-500 mb-2">
                Raw ASR Transcript ({language.name})
              </div>
              <p className="text-sm text-slate-800 leading-relaxed">
                {normalization.rawTranscript}
              </p>
            </div>
            <div className="rounded-lg border border-teal-200 bg-teal-50/40 p-4">
              <div className="text-xs font-semibold text-teal-800 mb-2">
                Normalized Clinical Text (Code-Sanitized)
              </div>
              <p className="text-sm text-slate-900 font-medium leading-relaxed">
                {normalization.normalizedText}
              </p>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-700 mb-2">
              Deterministic Token Replacements ({normalization.diffs.length})
            </div>
            {normalization.diffs.length === 0 ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                Transcript already contained standardized ASCII digits; no spoken-number conversions were required.
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                    <tr>
                      <th className="py-2.5 px-3.5 font-medium">Spoken Phrase</th>
                      <th className="py-2.5 px-3.5 font-medium">Standardized Digit</th>
                      <th className="py-2.5 px-3.5 font-medium">Field Class</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {normalization.diffs.map((d, idx) => (
                      <tr key={`${d.original}-${idx}`}>
                        <td className="py-2.5 px-3.5 text-slate-700">{d.original}</td>
                        <td className="py-2.5 px-3.5 font-mono font-semibold text-teal-800 tabular-nums">
                          {d.normalized}
                        </td>
                        <td className="py-2.5 px-3.5 text-xs text-slate-500 uppercase">
                          {d.category}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="text-xs text-slate-500">
              Next: Feed normalized text to {airplaneMode || llmBackend === "gemma-cactus-edge" ? "Gemma 4 E2B (Edge Offline)" : "Gemini 4 Hydrogen (Structured JSON)"}
            </span>
            <button
              type="button"
              disabled={isExtracting}
              onClick={onRunStage3}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {isExtracting ? "Extracting JSON..." : "Run Stage 3: Scribe Extraction"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 3: STRUCTURED EXTRACTION */}
      {activeStage === 3 && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Stage 3: Structured Extraction (LLM as the Scribe)
              </h2>
              <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                Maps unstructured speech into a strict antenatal JSON schema and cites exact verbatim
                evidence quotes for every field.
              </p>
            </div>
            {extraction && (
              <div className="text-xs text-right">
                <div className="font-semibold text-slate-900">{extraction.modelUsed}</div>
                <div className="text-slate-500">
                  {extraction.mode === "edge-offline"
                    ? "Executed on-device (0 network calls)"
                    : "Schema-constrained JSON output"}
                </div>
              </div>
            )}
          </div>

          {isExtracting && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
              Extracting structured clinical record and verbatim evidence quotes...
            </div>
          )}

          {extractionError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <div className="font-semibold">Extraction Error</div>
              <p className="mt-1">{extractionError}</p>
            </div>
          )}

          {extraction && (
            <>
              {extraction.injectedHallucination && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-900 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Hallucination Stress Test Active: </span>
                    {extraction.injectedHallucination.reason}. Proceed to Stage 4 to verify the
                    grounding safety net catches and drops it.
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-lg border border-slate-200 bg-slate-900 text-slate-100 p-4 overflow-x-auto">
                  <div className="text-xs font-medium text-slate-400 mb-2">
                    Schema-Constrained JSON Output
                  </div>
                  <pre className="text-xs font-mono leading-relaxed whitespace-pre-wrap">
                    {JSON.stringify(
                      {
                        patientName: extraction.extracted.patientName,
                        age: extraction.extracted.age,
                        village: extraction.extracted.village,
                        gestationalWeeks: extraction.extracted.gestationalWeeks,
                        bloodPressure: extraction.extracted.bloodPressure,
                        hemoglobin: extraction.extracted.hemoglobin,
                        followUpPlan: extraction.extracted.followUpPlan,
                      },
                      null,
                      2
                    )}
                  </pre>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-700">
                    Model-Cited Verbatim Evidence Quotes
                  </div>
                  <div className="divide-y divide-slate-200/80 text-xs">
                    {(
                      Object.keys(extraction.extracted.evidenceQuotes) as (keyof ExtractedFields)[]
                    ).map((key) => {
                      const quote = extraction.extracted.evidenceQuotes[key];
                      const val = extraction.extracted[key];
                      return (
                        <div key={key} className="py-2 flex items-start justify-between gap-3">
                          <span className="font-mono text-slate-600 shrink-0">{key}</span>
                          <span className="text-right text-slate-900">
                            {val !== null ? (
                              <>
                                <span className="font-semibold">{String(val)}</span>
                                {quote ? (
                                  <span className="block text-[11px] text-slate-500">
                                    &ldquo;{quote}&rdquo;
                                  </span>
                                ) : null}
                              </>
                            ) : (
                              <span className="text-slate-400">null (not spoken)</span>
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-500">
                  {simulateHallucination
                    ? "Hallucination test armed — inspect Stage 4 guardrail next"
                    : "Next: Deterministic grounding & range checks"}
                </span>
                <button
                  type="button"
                  onClick={onRunStage4}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-sm font-medium text-white hover:bg-teal-800 cursor-pointer whitespace-nowrap"
                >
                  Run Stage 4: Grounding & Validation
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* STAGE 4: GROUNDING & VALIDATION */}
      {activeStage === 4 && grounding && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Stage 4: Grounding & Validation (Hallucination Prevention)
              </h2>
              <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                Plain deterministic code verifies every extracted field against the original spoken
                transcript and clinical range bounds before any data reaches the review form.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs tabular-nums">
              <div>
                <span className="text-slate-500">Dropped: </span>
                <span className="font-semibold text-red-700">{grounding.droppedCount}</span>
              </div>
              <div>
                <span className="text-slate-500">Range Alerts: </span>
                <span className="font-semibold text-amber-700">{grounding.flaggedCount}</span>
              </div>
              <div>
                <span className="text-slate-500">Missing: </span>
                <span className="font-semibold text-slate-800">
                  {grounding.missingFields.length}
                </span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="py-2.5 px-3.5 font-medium">Form Field</th>
                  <th className="py-2.5 px-3.5 font-medium">LLM Value</th>
                  <th className="py-2.5 px-3.5 font-medium">Verification Result</th>
                  <th className="py-2.5 px-3.5 font-medium">Audit Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {grounding.audits.map((audit) => (
                  <tr key={audit.field} className="align-top">
                    <td className="py-3 px-3.5 font-medium text-slate-900 whitespace-nowrap">
                      {audit.label}
                    </td>
                    <td className="py-3 px-3.5 font-mono text-xs text-slate-700 tabular-nums">
                      {audit.rawValue !== null ? String(audit.rawValue) : "—"}
                    </td>
                    <td className="py-3 px-3.5 whitespace-nowrap">
                      {audit.status === "grounded" && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" />
                          Grounded
                        </span>
                      )}
                      {audit.status === "dropped_hallucination" && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                          <XCircle className="w-4 h-4" />
                          Dropped (Hallucination)
                        </span>
                      )}
                      {audit.status === "flagged_range" && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                          <AlertTriangle className="w-4 h-4" />
                          Flagged (Range)
                        </span>
                      )}
                      {audit.status === "missing" && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                          <HelpCircle className="w-4 h-4" />
                          Missing (Prompt Worker)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3.5 text-xs text-slate-600">{audit.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="text-xs text-slate-500">
              {grounding.missingFields.length > 0
                ? `${grounding.missingFields.length} unverified/missing fields will trigger Stage 5 follow-up prompts`
                : "All fields grounded — ready for worker confirmation"}
            </span>
            <button
              type="button"
              onClick={onRunStage5}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-sm font-medium text-white hover:bg-teal-800 cursor-pointer whitespace-nowrap"
            >
              Proceed to Stage 5: Worker Review
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 5: HUMAN-IN-THE-LOOP REVIEW & PORTAL SYNC */}
      {activeStage === 5 && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Stage 5: ASHA Worker Confirmation & Offline-First Sync
              </h2>
              <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                Nothing is saved until the ASHA worker explicitly confirms the record. Missing fields
                generate spoken follow-up prompts, and voice corrections merge directly.
              </p>
            </div>
            {airplaneMode && (
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
                <WifiOff className="w-3.5 h-3.5" />
                Airplane Mode: Queues Locally for Idempotent Sync
              </div>
            )}
          </div>

          {/* Spoken-Style Missing Field Prompts */}
          {followUpPrompts.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4 space-y-2.5">
              <div className="text-xs font-semibold text-amber-900">
                Spoken-Style Follow-Up Questions ({language.name})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {followUpPrompts.map((prompt) => (
                  <div
                    key={prompt.field}
                    className="bg-white border border-amber-200 rounded-lg p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-900">{prompt.localizedPrompt}</div>
                    <div className="text-slate-500">{prompt.englishPrompt}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Voice Correction Command Bar */}
          <form
            onSubmit={handleApplyCorrection}
            className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-2"
          >
            <div className="flex items-center justify-between">
              <label
                htmlFor="correction-cmd"
                className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-teal-700" />
                Voice / Quick Correction Merge (e.g. &ldquo;change age to 32&rdquo;, &ldquo;set weeks to 28&rdquo;, &ldquo;set bp to 130/80&rdquo;)
              </label>
            </div>
            <div className="flex items-center gap-2">
              <input
                id="correction-cmd"
                type="text"
                value={correctionInput}
                onChange={(e) => setCorrectionInput(e.target.value)}
                placeholder="Type a correction command: change age to 32"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                Apply Correction
              </button>
            </div>
            {correctionFeedback && (
              <div className="text-xs font-medium text-teal-800">{correctionFeedback}</div>
            )}
          </form>

          {/* Editable Confirmed Record Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="field-name" className="block text-xs font-medium text-slate-600 mb-1">
                Patient Name
              </label>
              <input
                id="field-name"
                type="text"
                value={draftRecord.patientName ?? ""}
                onChange={(e) => onUpdateDraftField("patientName", e.target.value)}
                placeholder="Required before sync"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="field-age" className="block text-xs font-medium text-slate-600 mb-1">
                Age (Years)
              </label>
              <input
                id="field-age"
                type="number"
                value={draftRecord.age ?? ""}
                onChange={(e) => onUpdateDraftField("age", e.target.value)}
                placeholder="14–55"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="field-village" className="block text-xs font-medium text-slate-600 mb-1">
                Village / Locality
              </label>
              <input
                id="field-village"
                type="text"
                value={draftRecord.village ?? ""}
                onChange={(e) => onUpdateDraftField("village", e.target.value)}
                placeholder="Village name"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="field-weeks" className="block text-xs font-medium text-slate-600 mb-1">
                Gestational Weeks
              </label>
              <input
                id="field-weeks"
                type="number"
                value={draftRecord.gestationalWeeks ?? ""}
                onChange={(e) => onUpdateDraftField("gestationalWeeks", e.target.value)}
                placeholder="1–42 weeks"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="field-bp" className="block text-xs font-medium text-slate-600 mb-1">
                Blood Pressure (mmHg)
              </label>
              <input
                id="field-bp"
                type="text"
                value={draftRecord.bloodPressure ?? ""}
                onChange={(e) => onUpdateDraftField("bloodPressure", e.target.value)}
                placeholder="e.g. 140/90"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="field-hb" className="block text-xs font-medium text-slate-600 mb-1">
                Hemoglobin (g/dL)
              </label>
              <input
                id="field-hb"
                type="text"
                value={draftRecord.hemoglobin ?? ""}
                onChange={(e) => onUpdateDraftField("hemoglobin", e.target.value)}
                placeholder="e.g. 9.5 g/dL"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="field-followup" className="block text-xs font-medium text-slate-600 mb-1">
                Follow-up & Referral Plan
              </label>
              <input
                id="field-followup"
                type="text"
                value={draftRecord.followUpPlan ?? ""}
                onChange={(e) => onUpdateDraftField("followUpPlan", e.target.value)}
                placeholder="Next PHC visit or home visit plan"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Explicit Confirmation Gate */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-4">
            <label className="flex items-start gap-2.5 text-sm text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={workerConfirmedCheck}
                onChange={(e) => setWorkerConfirmedCheck(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              <span>
                I confirm these patient details and vitals match my spoken assessment.
              </span>
            </label>

            <button
              type="button"
              disabled={!workerConfirmedCheck || !draftRecord.patientName?.trim()}
              onClick={onConfirmAndSync}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-700 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              {airplaneMode ? "Confirm & Queue Offline" : "Confirm & Sync to Portal"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
