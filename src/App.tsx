import { useState, useEffect, useMemo } from "react";
import { Wifi, WifiOff, ShieldAlert, Plus } from "lucide-react";
import {
  AsrBackendId,
  ExtractedFields,
  GroundingResult,
  LlmBackendId,
  NormalizationResult,
  PortalPatientRecord,
  ScribeExtractionResult,
  SupportedLanguageCode,
  SyncQueueItem,
} from "./pipeline/types";
import {
  ASR_BACKENDS,
  INITIAL_PORTAL_RECORDS,
  SUPPORTED_LANGUAGES,
  VISIT_PRESETS,
  assessClinicalRisk,
  getFollowUpPrompts,
  runOfflineEdgeExtraction,
} from "./pipeline/samples";
import { detectCrisisRedFlags } from "./pipeline/crisisDetector";
import { runDeterministicNormalization } from "./pipeline/normalizer";
import { validateAndGroundExtraction } from "./pipeline/groundingValidator";
import { PipelineStepper, PipelineStageNumber } from "./components/PipelineStepper";
import { StageWorkbench } from "./components/StageWorkbench";
import { PipelineInspector } from "./components/PipelineInspector";
import { SwasthyaSetuPortal } from "./components/SwasthyaSetuPortal";
import { SyncQueueView } from "./components/SyncQueueView";
import { ArchitectureView } from "./components/ArchitectureView";

type AppTab = "pipeline" | "portal" | "queue" | "architecture";

const STORAGE_PORTAL_KEY = "swasthya_scribe_portal_records_v1";
const STORAGE_QUEUE_KEY = "swasthya_scribe_sync_queue_v1";

const EMPTY_DRAFT: ExtractedFields = {
  patientName: null,
  age: null,
  village: null,
  gestationalWeeks: null,
  bloodPressure: null,
  hemoglobin: null,
  followUpPlan: null,
};

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>("pipeline");

  // Configuration toolbar state
  const [languageCode, setLanguageCode] = useState<SupportedLanguageCode>("mr-IN");
  const [asrBackend, setAsrBackend] = useState<AsrBackendId>("indic-conformer");
  const [llmBackend, setLlmBackend] = useState<LlmBackendId>("gemini-cloud");
  const [airplaneMode, setAirplaneMode] = useState(false);
  const [simulateHallucination, setSimulateHallucination] = useState(false);

  // Pipeline execution state
  const [activeStage, setActiveStage] = useState<PipelineStageNumber>(1);
  const [maxReachedStage, setMaxReachedStage] = useState<PipelineStageNumber>(1);
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(VISIT_PRESETS[0].id);
  const [utterance, setUtterance] = useState<string>(VISIT_PRESETS[0].rawUtterance);

  const [normalization, setNormalization] = useState<NormalizationResult | null>(null);
  const [extraction, setExtraction] = useState<ScribeExtractionResult | null>(null);
  const [grounding, setGrounding] = useState<GroundingResult | null>(null);
  const [draftRecord, setDraftRecord] = useState<ExtractedFields>(EMPTY_DRAFT);

  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionError, setExtractionError] = useState<string | null>(null);
  const [syncBanner, setSyncBanner] = useState<string | null>(null);
  const [isSyncingQueue, setIsSyncingQueue] = useState(false);

  // Persistent Portal & Offline Queue
  const [portalRecords, setPortalRecords] = useState<PortalPatientRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PORTAL_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage parse failure
    }
    return INITIAL_PORTAL_RECORDS;
  });

  const [syncQueue, setSyncQueue] = useState<SyncQueueItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_QUEUE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage parse failure
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PORTAL_KEY, JSON.stringify(portalRecords));
    } catch {
      // ignore storage quota failure
    }
  }, [portalRecords]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_QUEUE_KEY, JSON.stringify(syncQueue));
    } catch {
      // ignore storage quota failure
    }
  }, [syncQueue]);

  const currentLanguage = useMemo(
    () => SUPPORTED_LANGUAGES.find((l) => l.code === languageCode) ?? SUPPORTED_LANGUAGES[0],
    [languageCode]
  );

  // Stage 1 deterministic crisis detector runs live on every utterance update
  const crisisMatch = useMemo(() => detectCrisisRedFlags(utterance), [utterance]);

  const followUpPrompts = useMemo(() => {
    if (!grounding) return [];
    const stillMissing = (Object.keys(draftRecord) as (keyof ExtractedFields)[]).filter(
      (k) => draftRecord[k] === null || String(draftRecord[k]).trim() === ""
    );
    return getFollowUpPrompts(stillMissing, languageCode);
  }, [grounding, draftRecord, languageCode]);

  const resetDownstream = () => {
    setNormalization(null);
    setExtraction(null);
    setGrounding(null);
    setDraftRecord(EMPTY_DRAFT);
    setExtractionError(null);
    setActiveStage(1);
    setMaxReachedStage(1);
  };

  const handleUtteranceChange = (val: string) => {
    setUtterance(val);
    setSelectedPresetId(null);
    setSyncBanner(null);
    if (maxReachedStage > 1) {
      setNormalization(null);
      setExtraction(null);
      setGrounding(null);
      setDraftRecord(EMPTY_DRAFT);
      setMaxReachedStage(1);
      setActiveStage(1);
    }
  };

  const handleSelectPreset = (presetId: string) => {
    const preset = VISIT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setLanguageCode(preset.languageCode);
    setUtterance(preset.rawUtterance);
    setSimulateHallucination(Boolean(preset.defaultHallucinationTest));
    setSyncBanner(null);
    resetDownstream();
  };

  const handleStartNewVisit = () => {
    setActiveTab("pipeline");
    setSelectedPresetId(null);
    setUtterance("");
    setSimulateHallucination(false);
    setSyncBanner(null);
    resetDownstream();
  };

  const executeStage2 = (): NormalizationResult => {
    const selectedAsr = ASR_BACKENDS.find((b) => b.id === asrBackend) ?? ASR_BACKENDS[0];
    const norm = runDeterministicNormalization(
      utterance,
      selectedAsr.name,
      `Typical rural ${currentLanguage.name} WER: ${currentLanguage.typicalWerRange}`
    );
    setNormalization(norm);
    return norm;
  };

  const executeStage3 = async (norm: NormalizationResult): Promise<ScribeExtractionResult | null> => {
    setIsExtracting(true);
    setExtractionError(null);

    const useEdgeOffline = airplaneMode || llmBackend === "gemma-cactus-edge";

    if (useEdgeOffline) {
      // Simulate tiny edge inference delay for clarity
      await new Promise((r) => setTimeout(r, 240));
      const { extracted, injectedHallucination } = runOfflineEdgeExtraction(
        norm.normalizedText,
        simulateHallucination
      );
      const res: ScribeExtractionResult = {
        modelUsed: "Gemma 4 E2B (Cactus SDK · On-Device)",
        mode: "edge-offline",
        extracted,
        injectedHallucination,
        extractedAt: new Date().toISOString(),
      };
      setExtraction(res);
      setIsExtracting(false);
      return res;
    }

    try {
      const response = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          normalizedText: norm.normalizedText,
          language: currentLanguage.name,
          modelLabel: "Gemini 4 Hydrogen (Structured JSON)",
          simulateHallucination,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Extraction request failed.");
      }

      const res: ScribeExtractionResult = {
        modelUsed: data.modelUsed,
        mode: "cloud",
        extracted: data.extracted,
        injectedHallucination: data.injectedHallucination ?? null,
        extractedAt: data.extractedAt,
      };
      setExtraction(res);
      setIsExtracting(false);
      return res;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to run Scribe extraction.";
      setExtractionError(msg);
      setIsExtracting(false);
      return null;
    }
  };

  const executeStage4 = (
    ext: ScribeExtractionResult,
    norm: NormalizationResult
  ): GroundingResult => {
    const res = validateAndGroundExtraction(
      ext.extracted,
      norm.rawTranscript,
      norm.normalizedText
    );
    setGrounding(res);
    setDraftRecord({ ...res.sanitizedRecord });
    return res;
  };

  const handleRunStage2 = () => {
    if (crisisMatch.triggered || !utterance.trim()) return;
    executeStage2();
    setActiveStage(2);
    setMaxReachedStage((prev) => (prev < 2 ? 2 : prev));
  };

  const handleRunStage3 = async () => {
    const norm = normalization ?? executeStage2();
    setActiveStage(3);
    setMaxReachedStage((prev) => (prev < 3 ? 3 : prev));
    await executeStage3(norm);
  };

  const handleRunStage4 = () => {
    if (!extraction || !normalization) return;
    executeStage4(extraction, normalization);
    setActiveStage(4);
    setMaxReachedStage((prev) => (prev < 4 ? 4 : prev));
  };

  const handleRunStage5 = () => {
    setActiveStage(5);
    setMaxReachedStage(5);
  };

  const handleRunFullPipeline = async () => {
    if (crisisMatch.triggered || !utterance.trim()) return;
    const norm = executeStage2();
    setActiveStage(3);
    setMaxReachedStage(3);

    const ext = await executeStage3(norm);
    if (!ext) return;

    executeStage4(ext, norm);
    setMaxReachedStage(5);
    setActiveStage(5);
  };

  const handleUpdateDraftField = (field: keyof ExtractedFields, value: string) => {
    setDraftRecord((prev) => {
      if (field === "age" || field === "gestationalWeeks") {
        const parsed = value.trim() === "" ? null : Number(value);
        return { ...prev, [field]: Number.isFinite(parsed) ? parsed : null };
      }
      return { ...prev, [field]: value };
    });
  };

  const handleApplyCorrectionCommand = (command: string): string | null => {
    const cmd = command.trim();

    const ageMatch = cmd.match(/(?:age|वय|उम्र)\s*(?:to|=|:)?\s*(\d{1,3})/i);
    if (ageMatch) {
      const val = Number(ageMatch[1]);
      if (val < 14 || val > 55) {
        return `Rejected age ${val}: outside antenatal range (14–55 yrs).`;
      }
      setDraftRecord((p) => ({ ...p, age: val }));
      return `Merged correction: age updated to ${val} years.`;
    }

    const weeksMatch = cmd.match(/(?:weeks?|gestation|आठवडे|सप्ताह)\s*(?:to|=|:)?\s*(\d{1,2})/i);
    if (weeksMatch) {
      const val = Number(weeksMatch[1]);
      if (val < 1 || val > 42) {
        return `Rejected ${val} weeks: must be between 1 and 42.`;
      }
      setDraftRecord((p) => ({ ...p, gestationalWeeks: val }));
      return `Merged correction: gestational weeks updated to ${val}.`;
    }

    const bpMatch = cmd.match(/(?:bp|blood pressure|बीपी)\s*(?:to|=|:)?\s*(\d{2,3}\s*\/\s*\d{2,3})/i);
    if (bpMatch) {
      const cleanBp = bpMatch[1].replace(/\s+/g, "");
      setDraftRecord((p) => ({ ...p, bloodPressure: cleanBp }));
      return `Merged correction: blood pressure updated to ${cleanBp} mmHg.`;
    }

    const hbMatch = cmd.match(/(?:hb|hemoglobin|हिमोग्लोबिन)\s*(?:to|=|:)?\s*(\d{1,2}(?:\.\d+)?)/i);
    if (hbMatch) {
      const cleanHb = `${hbMatch[1]} g/dL`;
      setDraftRecord((p) => ({ ...p, hemoglobin: cleanHb }));
      return `Merged correction: hemoglobin updated to ${cleanHb}.`;
    }

    const villageMatch = cmd.match(/(?:village|गाव|गांव)\s*(?:to|=|:)?\s*(.+)/i);
    if (villageMatch) {
      const v = villageMatch[1].trim();
      setDraftRecord((p) => ({ ...p, village: v }));
      return `Merged correction: village updated to ${v}.`;
    }

    return 'Could not parse correction. Try "change age to 32", "set weeks to 28", or "set bp to 130/80".';
  };

  const commitQueueItemToServer = async (item: SyncQueueItem): Promise<SyncQueueItem> => {
    const response = await fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idempotencyKey: item.idempotencyKey,
        record: item.payload,
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Sync failed");
    }

    return {
      ...item,
      attempts: item.attempts + 1,
      status: data.status === "duplicate_ignored" ? "duplicate_ignored" : "committed",
      lastAttemptAt: new Date().toISOString(),
      receiptId: data.receiptId,
      message: data.message,
      payload: {
        ...item.payload,
        receiptId: data.receiptId,
        syncedAt: data.syncedAt,
        syncStatus: "synced",
      },
    };
  };

  const handleConfirmAndSync = async () => {
    const recordId = `REC-${Math.floor(1000 + Math.random() * 9000)}`;
    const idempotencyKey = `idem-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    const { riskLevel, riskReasons } = assessClinicalRisk(draftRecord);
    const confirmedAt = new Date().toISOString();

    const newRecord: PortalPatientRecord = {
      id: recordId,
      idempotencyKey,
      receiptId: null,
      patientName: draftRecord.patientName?.trim() || "Unnamed Patient",
      age: draftRecord.age,
      village: draftRecord.village?.trim() || "Unspecified Village",
      gestationalWeeks: draftRecord.gestationalWeeks,
      bloodPressure: draftRecord.bloodPressure,
      hemoglobin: draftRecord.hemoglobin,
      followUpPlan: draftRecord.followUpPlan?.trim() || "Routine PHC follow-up",
      languageName: currentLanguage.name,
      riskLevel,
      riskReasons,
      confirmedAt,
      syncedAt: null,
      syncStatus: "queued_offline",
      sourceTranscript: normalization?.normalizedText || utterance,
    };

    const queueEntry: SyncQueueItem = {
      idempotencyKey,
      recordId,
      patientName: newRecord.patientName,
      village: newRecord.village,
      attempts: 0,
      status: "queued",
      lastAttemptAt: null,
      receiptId: null,
      message: "Stored locally on device. Waiting for connectivity.",
      payload: newRecord,
    };

    if (airplaneMode) {
      // Offline-first: store locally and queue for sync
      setPortalRecords((prev) => [newRecord, ...prev]);
      setSyncQueue((prev) => [queueEntry, ...prev]);
      setSyncBanner(
        `Saved locally for ${newRecord.patientName} (${idempotencyKey}). Turn off Airplane Mode to flush to SwasthyaSetu.`
      );
      setActiveTab("queue");
      return;
    }

    try {
      const committed = await commitQueueItemToServer(queueEntry);
      setPortalRecords((prev) => [committed.payload, ...prev]);
      setSyncQueue((prev) => [committed, ...prev]);
      setSyncBanner(
        `Synced ${newRecord.patientName} to SwasthyaSetu PHC Portal (Receipt ${committed.receiptId}).`
      );
      setActiveTab("portal");
    } catch {
      setPortalRecords((prev) => [newRecord, ...prev]);
      setSyncQueue((prev) => [queueEntry, ...prev]);
      setSyncBanner(
        `Network unavailable; saved ${newRecord.patientName} to Offline Sync Queue.`
      );
      setActiveTab("queue");
    }
  };

  const handleFlushQueue = async () => {
    if (airplaneMode) return;
    setIsSyncingQueue(true);

    const updatedQueue: SyncQueueItem[] = [];
    const committedPayloads = new Map<string, PortalPatientRecord>();

    for (const item of syncQueue) {
      if (item.status === "queued" || item.status === "failed") {
        try {
          const synced = await commitQueueItemToServer(item);
          updatedQueue.push(synced);
          committedPayloads.set(synced.recordId, synced.payload);
        } catch {
          updatedQueue.push({
            ...item,
            attempts: item.attempts + 1,
            status: "failed",
            lastAttemptAt: new Date().toISOString(),
            message: "Sync retry failed; kept in local queue.",
          });
        }
      } else {
        updatedQueue.push(item);
      }
    }

    setSyncQueue(updatedQueue);
    if (committedPayloads.size > 0) {
      setPortalRecords((prev) =>
        prev.map((rec) => committedPayloads.get(rec.id) ?? rec)
      );
    }
    setIsSyncingQueue(false);
  };

  const handleRetryIdempotencyTest = async (item: SyncQueueItem) => {
    if (airplaneMode) return;
    try {
      const retried = await commitQueueItemToServer(item);
      setSyncQueue((prev) =>
        prev.map((q) => (q.idempotencyKey === item.idempotencyKey ? retried : q))
      );
      setPortalRecords((prev) =>
        prev.map((rec) => (rec.id === retried.recordId ? retried.payload : rec))
      );
    } catch {
      // ignore
    }
  };

  const handleToggleTelehealth = (recordId: string) => {
    setPortalRecords((prev) =>
      prev.map((r) =>
        r.id === recordId ? { ...r, telehealthRequested: !r.telehealthRequested } : r
      )
    );
  };

  const queuedCount = syncQueue.filter((q) => q.status === "queued" || q.status === "failed").length;
  const syncedCount = portalRecords.filter((r) => r.syncStatus === "synced").length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#pipeline"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab("pipeline");
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            SwasthyaScribe
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setActiveTab("pipeline")}
              className={`py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === "pipeline"
                  ? "text-teal-700 border-b-2 border-teal-700"
                  : "hover:text-slate-900"
              }`}
            >
              Pipeline
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("portal")}
              className={`py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === "portal"
                  ? "text-teal-700 border-b-2 border-teal-700"
                  : "hover:text-slate-900"
              }`}
            >
              Portal ({portalRecords.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("queue")}
              className={`py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === "queue"
                  ? "text-teal-700 border-b-2 border-teal-700"
                  : "hover:text-slate-900"
              }`}
            >
              Sync Queue ({queuedCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("architecture")}
              className={`py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === "architecture"
                  ? "text-teal-700 border-b-2 border-teal-700"
                  : "hover:text-slate-900"
              }`}
            >
              Architecture
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleStartNewVisit}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Visit
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Nav Strip */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium">
        {(
          [
            ["pipeline", "Pipeline"],
            ["portal", `Portal (${portalRecords.length})`],
            ["queue", `Queue (${queuedCount})`],
            ["architecture", "Architecture"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`whitespace-nowrap shrink-0 py-1 ${
              activeTab === id ? "text-teal-700 font-semibold" : "text-slate-600"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Simulation Controls Toolbar */}
        <section
          aria-label="Simulation configuration"
          className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="lang-select" className="text-xs font-medium text-slate-500">
                Language
              </label>
              <select
                id="lang-select"
                value={languageCode}
                onChange={(e) => setLanguageCode(e.target.value as SupportedLanguageCode)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.name} ({lang.nativeName})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="asr-select" className="text-xs font-medium text-slate-500">
                ASR Engine
              </label>
              <select
                id="asr-select"
                value={asrBackend}
                onChange={(e) => setAsrBackend(e.target.value as AsrBackendId)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                {ASR_BACKENDS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="llm-select" className="text-xs font-medium text-slate-500">
                Scribe Model
              </label>
              <select
                id="llm-select"
                value={airplaneMode ? "gemma-cactus-edge" : llmBackend}
                disabled={airplaneMode}
                onChange={(e) => setLlmBackend(e.target.value as LlmBackendId)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900 disabled:opacity-60 focus:border-teal-600 focus:outline-none"
              >
                <option value="gemini-cloud">Gemini 4 Hydrogen (Cloud)</option>
                <option value="gemma-cactus-edge">Gemma 4 E2B (Cactus Edge)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSimulateHallucination((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                simulateHallucination
                  ? "bg-amber-50 border-amber-300 text-amber-900"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              {simulateHallucination ? "Hallucination Test: ON" : "Hallucination Test: OFF"}
            </button>

            <button
              type="button"
              onClick={() => setAirplaneMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                airplaneMode
                  ? "bg-slate-900 border-slate-900 text-white"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {airplaneMode ? (
                <>
                  <WifiOff className="w-3.5 h-3.5" />
                  Airplane Mode: ON
                </>
              ) : (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-600" />
                  Connectivity: Online
                </>
              )}
            </button>
          </div>
        </section>

        {syncBanner && (
          <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900 flex items-center justify-between gap-4">
            <span>{syncBanner}</span>
            <button
              type="button"
              onClick={() => setSyncBanner(null)}
              className="text-xs font-semibold text-teal-800 hover:underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === "pipeline" && (
          <div className="space-y-5">
            <PipelineStepper
              activeStage={activeStage}
              maxReachedStage={maxReachedStage}
              crisisTriggered={crisisMatch.triggered}
              onSelectStage={(stage) => setActiveStage(stage)}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8">
                <StageWorkbench
                  activeStage={activeStage}
                  language={currentLanguage}
                  asrBackend={asrBackend}
                  llmBackend={llmBackend}
                  airplaneMode={airplaneMode}
                  simulateHallucination={simulateHallucination}
                  utterance={utterance}
                  selectedPresetId={selectedPresetId}
                  crisisMatch={crisisMatch}
                  normalization={normalization}
                  extraction={extraction}
                  grounding={grounding}
                  followUpPrompts={followUpPrompts}
                  draftRecord={draftRecord}
                  isExtracting={isExtracting}
                  extractionError={extractionError}
                  onUtteranceChange={handleUtteranceChange}
                  onSelectPreset={handleSelectPreset}
                  onRunStage2={handleRunStage2}
                  onRunStage3={handleRunStage3}
                  onRunStage4={handleRunStage4}
                  onRunStage5={handleRunStage5}
                  onRunFullPipeline={handleRunFullPipeline}
                  onUpdateDraftField={handleUpdateDraftField}
                  onApplyCorrectionCommand={handleApplyCorrectionCommand}
                  onConfirmAndSync={handleConfirmAndSync}
                  onResetEncounter={() => handleSelectPreset(VISIT_PRESETS[0].id)}
                />
              </div>

              <div className="lg:col-span-4">
                <PipelineInspector
                  activeStage={activeStage}
                  airplaneMode={airplaneMode}
                  crisisMatch={crisisMatch}
                  normalization={normalization}
                  grounding={grounding}
                  draftRecord={draftRecord}
                  queuedCount={queuedCount}
                  syncedCount={syncedCount}
                  onOpenSyncQueue={() => setActiveTab("queue")}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === "portal" && (
          <SwasthyaSetuPortal
            records={portalRecords}
            onToggleTelehealth={handleToggleTelehealth}
            onStartNewVisit={() => setActiveTab("pipeline")}
          />
        )}

        {activeTab === "queue" && (
          <SyncQueueView
            queue={syncQueue}
            airplaneMode={airplaneMode}
            isSyncingQueue={isSyncingQueue}
            onSyncPending={handleFlushQueue}
            onRetryIdempotencyTest={handleRetryIdempotencyTest}
          />
        )}

        {activeTab === "architecture" && <ArchitectureView />}
      </main>
    </div>
  );
}
