import { CheckCircle2, AlertTriangle, ShieldAlert, WifiOff, Wifi } from "lucide-react";
import {
  CrisisMatch,
  ExtractedFields,
  GroundingResult,
  NormalizationResult,
} from "../pipeline/types";
import { PipelineStageNumber } from "./PipelineStepper";

interface PipelineInspectorProps {
  activeStage: PipelineStageNumber;
  airplaneMode: boolean;
  crisisMatch: CrisisMatch;
  normalization: NormalizationResult | null;
  grounding: GroundingResult | null;
  draftRecord: ExtractedFields;
  queuedCount: number;
  syncedCount: number;
  onOpenSyncQueue: () => void;
}

export function PipelineInspector({
  activeStage,
  airplaneMode,
  crisisMatch,
  normalization,
  grounding,
  draftRecord,
  queuedCount,
  syncedCount,
  onOpenSyncQueue,
}: PipelineInspectorProps) {
  const fields: Array<{ key: keyof ExtractedFields; label: string }> = [
    { key: "patientName", label: "Patient Name" },
    { key: "age", label: "Age" },
    { key: "village", label: "Village" },
    { key: "gestationalWeeks", label: "Gestation" },
    { key: "bloodPressure", label: "Blood Pressure" },
    { key: "hemoglobin", label: "Hemoglobin" },
    { key: "followUpPlan", label: "Follow-Up" },
  ];

  return (
    <aside className="space-y-4">
      {/* Live Evolving Record Snapshot */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Live Record Snapshot</h3>
            <p className="text-xs text-slate-500">Stage {activeStage} of 5 active</p>
          </div>
          {crisisMatch.triggered ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
              <ShieldAlert className="w-4 h-4" />
              Crisis Bypass
            </span>
          ) : grounding ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
              Grounded
            </span>
          ) : (
            <span className="text-xs text-slate-500">Pending extraction</span>
          )}
        </div>

        <dl className="divide-y divide-slate-100 text-xs">
          {fields.map(({ key, label }) => {
            const val = draftRecord[key];
            const audit = grounding?.audits.find((a) => a.field === key);

            return (
              <div key={key} className="py-2 flex items-start justify-between gap-3">
                <dt className="text-slate-500 shrink-0">{label}</dt>
                <dd className="text-right font-medium text-slate-900 tabular-nums">
                  {val !== null && String(val).trim() !== "" ? (
                    <span>
                      {key === "age"
                        ? `${val} yrs`
                        : key === "gestationalWeeks"
                        ? `${val} wks`
                        : String(val)}
                    </span>
                  ) : audit?.status === "dropped_hallucination" ? (
                    <span className="text-red-700 font-semibold">Dropped (Hallucination)</span>
                  ) : audit?.status === "flagged_range" ? (
                    <span className="text-amber-700 font-semibold">Flagged (Range)</span>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
      </div>

      {/* Safety & Guardrail Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">Safety & Edge Invariants</h3>
        <ul className="space-y-2.5 text-xs text-slate-700">
          <li className="flex items-start gap-2">
            {crisisMatch.triggered ? (
              <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            )}
            <span>
              <strong className="text-slate-900">Red-Flag Screen:</strong>{" "}
              {crisisMatch.triggered
                ? `Triggered on "${crisisMatch.matchedKeywords.join(", ")}"`
                : "No crisis keywords detected"}
            </span>
          </li>

          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong className="text-slate-900">Deterministic Normalization:</strong>{" "}
              {normalization
                ? `${normalization.diffs.length} spoken numeral/BP tokens standardized`
                : "Waiting for Stage 2"}
            </span>
          </li>

          <li className="flex items-start gap-2">
            {grounding && (grounding.droppedCount > 0 || grounding.flaggedCount > 0) ? (
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            )}
            <span>
              <strong className="text-slate-900">Grounding Audit:</strong>{" "}
              {grounding
                ? `${grounding.droppedCount} dropped, ${grounding.flaggedCount} range alerts`
                : "Waiting for Stage 4"}
            </span>
          </li>

          <li className="flex items-start gap-2">
            {airplaneMode ? (
              <WifiOff className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            ) : (
              <Wifi className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
            )}
            <span>
              <strong className="text-slate-900">Connectivity:</strong>{" "}
              {airplaneMode
                ? "Airplane Mode — On-device Gemma 4 E2B & local queue"
                : "Online — Cloud Scribe + instant PHC portal sync"}
            </span>
          </li>
        </ul>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
          <span className="text-slate-600 tabular-nums">
            {syncedCount} synced · {queuedCount} queued offline
          </span>
          <button
            type="button"
            onClick={onOpenSyncQueue}
            className="font-medium text-teal-700 hover:text-teal-800 hover:underline cursor-pointer"
          >
            Inspect Queue
          </button>
        </div>
      </div>
    </aside>
  );
}
