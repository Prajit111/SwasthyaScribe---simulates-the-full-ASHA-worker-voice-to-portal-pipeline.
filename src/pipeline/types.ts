export type SupportedLanguageCode =
  | "mr-IN"
  | "hi-IN"
  | "kn-IN"
  | "ta-IN"
  | "te-IN"
  | "bn-IN"
  | "gu-IN"
  | "or-IN"
  | "ml-IN"
  | "pa-IN"
  | "as-IN"
  | "ur-IN"
  | "en-IN";

export interface LanguageOption {
  code: SupportedLanguageCode;
  name: string;
  nativeName: string;
  asrSupport: string;
  typicalWerRange: string;
}

export type AsrBackendId = "indic-conformer" | "whisper-indic" | "vosk-offline";
export type LlmBackendId = "gemini-cloud" | "gemma-cactus-edge";

export interface CrisisMatch {
  triggered: boolean;
  severity: "critical" | "none";
  matchedKeywords: string[];
  category: string | null;
  protocolTitle: string | null;
  immediateAction: string | null;
}

export interface NormalizationTokenDiff {
  original: string;
  normalized: string;
  category: "bp" | "number" | "decimal" | "unit" | "date";
}

export interface NormalizationResult {
  rawTranscript: string;
  normalizedText: string;
  diffs: NormalizationTokenDiff[];
  asrModel: string;
  werNote: string;
}

export interface ExtractedFields {
  patientName: string | null;
  age: number | null;
  village: string | null;
  gestationalWeeks: number | null;
  bloodPressure: string | null;
  hemoglobin: string | null;
  followUpPlan: string | null;
}

export interface ExtractionEvidenceQuotes {
  patientName: string | null;
  age: string | null;
  village: string | null;
  gestationalWeeks: string | null;
  bloodPressure: string | null;
  hemoglobin: string | null;
  followUpPlan: string | null;
}

export interface ScribeExtractionResult {
  modelUsed: string;
  mode: "cloud" | "edge-offline";
  extracted: ExtractedFields & { evidenceQuotes: ExtractionEvidenceQuotes };
  injectedHallucination: { field: string; reason: string } | null;
  extractedAt: string;
}

export type FieldValidationStatus =
  | "grounded"
  | "flagged_range"
  | "dropped_hallucination"
  | "missing";

export interface GroundedFieldAudit {
  field: keyof ExtractedFields;
  label: string;
  rawValue: string | number | null;
  verifiedValue: string | number | null;
  evidenceQuote: string | null;
  status: FieldValidationStatus;
  reason: string;
}

export interface GroundingResult {
  audits: GroundedFieldAudit[];
  sanitizedRecord: ExtractedFields;
  droppedCount: number;
  flaggedCount: number;
  missingFields: (keyof ExtractedFields)[];
}

export interface FollowUpPrompt {
  field: keyof ExtractedFields;
  englishPrompt: string;
  localizedPrompt: string;
}

export type RiskLevel = "high" | "moderate" | "routine";

export interface PortalPatientRecord {
  id: string;
  idempotencyKey: string;
  receiptId: string | null;
  patientName: string;
  age: number | null;
  village: string;
  gestationalWeeks: number | null;
  bloodPressure: string | null;
  hemoglobin: string | null;
  followUpPlan: string;
  languageName: string;
  riskLevel: RiskLevel;
  riskReasons: string[];
  confirmedAt: string;
  syncedAt: string | null;
  syncStatus: "synced" | "queued_offline" | "retrying" | "failed";
  telehealthRequested?: boolean;
  sourceTranscript: string;
}

export interface SyncQueueItem {
  idempotencyKey: string;
  recordId: string;
  patientName: string;
  village: string;
  attempts: number;
  status: "queued" | "syncing" | "committed" | "duplicate_ignored" | "failed";
  lastAttemptAt: string | null;
  receiptId: string | null;
  message: string;
  payload: PortalPatientRecord;
}

export interface VisitPreset {
  id: string;
  title: string;
  languageCode: SupportedLanguageCode;
  subtitle: string;
  rawUtterance: string;
  defaultHallucinationTest?: boolean;
  tag: string;
}
